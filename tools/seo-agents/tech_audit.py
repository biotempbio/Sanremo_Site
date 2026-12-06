#!/usr/bin/env python3
"""Read-only, same-site audit of HTTP responses and SEO markup."""
import argparse
from collections import Counter, defaultdict, deque
from dataclasses import dataclass, field
from datetime import datetime, timezone
import gzip
from html.parser import HTMLParser
import http.client
from io import BytesIO
import ipaddress
import json
import math
import os
from pathlib import Path
import re
import socket
import ssl
import tempfile
import threading
import time
import zlib
from urllib.parse import parse_qsl, quote, unquote, urlencode, urljoin, urlsplit, urlunsplit
import xml.etree.ElementTree as ET


VERSION = "1.1.0"
DEFAULT_BASE = "https://sanremomachines.ru"
AGENT = "SanremoTechnicalAudit"
SEARCH_AGENTS = ("Googlebot", "Yandex")
LEGACY = {
    "/products/zoe-competition/": "/products/zoe/zoe-competition/",
    "/about/world/raspakovka-d8-v-mire/": None,
}
TRACKERS = {
    "_ga", "_gl", "dclid", "fbclid", "gclid", "gbraid", "mc_cid", "mc_eid",
    "msclkid", "srsltid", "wbraid", "yclid", "ymclid",
}
ACTION_SEGMENTS = {
    "add-to-cart", "admin", "api", "basket", "buy", "cart", "checkout",
    "favorites", "filter", "filters", "form", "forms", "login", "logout", "order",
    "register", "search", "submit", "wishlist", "wp-admin", "wp-json",
}
NON_HTML_EXTENSIONS = re.compile(
    r"\.(?:7z|aac|avif|avi|bmp|css|csv|docx?|epub|flac|gif|gz|heic|ico|jpe?g|js|json|"
    r"m4[av]|map|mkv|mov|mp[34]|od[pts]|ogg|otf|pdf|png|pptx?|rar|rss|rtf|svg|tar|"
    r"tiff?|tsv|ttf|txt|wav|webm|webp|woff2?|xlsx?|xml|zip)/?$", re.I
)
HTML_CONTENT_TYPES = {"text/html", "application/xhtml+xml"}
REDIRECT_STATUSES = {301, 302, 303, 307, 308}
RETRY_STATUSES = {502, 503, 504}
MAX_REDIRECTS = 8
MAX_BODY = 4 * 1024 * 1024
MAX_SITEMAPS = 50
MAX_LINKS = 2000
MAX_ASSETS = 250
LINK_OBSERVATION_TYPES = (
    "internal_pages", "internal_assets", "external_http", "excluded_action", "excluded_query",
    "excluded_other_origin_assets", "ignored_non_http", "ignored_invalid", "ignored_self",
)
TIMEOUT = 8.0
RETRIES = 1


def now():
    return datetime.now(timezone.utc).isoformat()


def origin(url):
    parsed = urlsplit(url)
    return urlunsplit((parsed.scheme, parsed.netloc, "", "", ""))


def report_url(url):
    parsed = urlsplit(url)
    query_marker = "?[query omitted]" if parsed.query else ""
    return urlunsplit((parsed.scheme, parsed.netloc, parsed.path, "", "")) + query_marker


class Scope:
    def __init__(self, base_url):
        parsed = urlsplit(base_url)
        host = parsed.hostname or ""
        if not re.fullmatch(r"[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?", host):
            raise ValueError("base URL must have a valid public DNS hostname")
        self.apex = host[4:] if host.startswith("www.") else host
        self.hosts = {self.apex, f"www.{self.apex}"}
        self.base = self.normalize(base_url)
        if not self.base or urlsplit(self.base).path != "/" or urlsplit(self.base).query:
            raise ValueError("base URL must be an HTTP(S) site origin")
        if "." not in self.apex or ".." in self.apex or self.apex.endswith((".local", ".localhost")):
            raise ValueError("base URL must have a valid public DNS hostname")
        try:
            ipaddress.ip_address(self.apex)
        except ValueError:
            pass
        else:
            raise ValueError("base URL must use a public DNS hostname")
        self.base_origin = origin(self.base)

    def normalize(self, reference, relative_to=None):
        value = reference.strip()
        if not value or len(value) > 8192 or "\\" in value or any(ord(char) < 32 or ord(char) == 127 for char in value):
            return None
        try:
            parsed = urlsplit(urljoin(relative_to or "", value))
            if parsed.scheme not in {"http", "https"} or parsed.hostname not in self.hosts:
                return None
            if parsed.username is not None or parsed.password is not None:
                return None
            if parsed.port not in {None, 443 if parsed.scheme == "https" else 80}:
                return None
            params = parse_qsl(parsed.query, keep_blank_values=True, max_num_fields=100)
        except (ValueError, UnicodeError):
            return None
        query = urlencode([
            (key, value) for key, value in params
            if key.lower() not in TRACKERS and not key.lower().startswith(("utm_", "mc_"))
        ])
        path = quote(parsed.path or "/", safe="/%:@!$&'()*+,;=-._~")
        path = re.sub(r"%([0-9a-f]{2})", normalize_escape, path, flags=re.I)
        # Standard dot segments can otherwise cause duplicate or misleading paths.
        pieces = []
        for piece in path.split("/"):
            if piece == "..":
                if len(pieces) > 1:
                    pieces.pop()
            elif piece != ".":
                pieces.append(piece)
        canonical_path = "/".join(pieces) or "/"
        if path.endswith(("/.", "/..")) and not canonical_path.endswith("/"):
            canonical_path += "/"
        return urlunsplit((parsed.scheme, parsed.hostname, canonical_path, query, ""))

    def eligible(self, url, *, asset=False):
        reason = self.exclusion_reason(url)
        return reason is None or (asset and reason == "asset")

    def exclusion_reason(self, url):
        parsed = urlsplit(url)
        path = parsed.path
        for _ in range(3):
            path = unquote(path)
        path = path.lower()
        if path.startswith("//") or "\\" in path:
            return "invalid"
        if any(ord(char) < 32 or ord(char) == 127 for char in path):
            return "invalid"
        segments = re.split("[/;=]", path)
        if any(segment.split(".", 1)[0] in ACTION_SEGMENTS for segment in segments):
            return "action"
        if parsed.query:
            return "query"
        if NON_HTML_EXTENSIONS.search(path):
            return "asset"
        return None


def normalize_escape(match):
    char = chr(int(match.group(1), 16))
    if re.fullmatch(r"[a-zA-Z0-9~._-]", char):
        return char
    return "%" + match.group(1).upper()


class FetchError(Exception):
    """Carries a stable code safe for the report."""


class PublicTransport:
    """Resolve and pin public addresses while TLS still validates the DNS name."""

    def __init__(self):
        self.addresses = {}
        self.tls = ssl.create_default_context()

    def resolve(self, host, port, timeout):
        key = (host, port)
        if key in self.addresses:
            return self.addresses[key]
        finished = threading.Event()
        records = []

        def lookup():
            try:
                records.extend(socket.getaddrinfo(host, port, type=socket.SOCK_STREAM))
            except OSError:
                pass
            finally:
                finished.set()

        threading.Thread(target=lookup, daemon=True).start()
        if not finished.wait(timeout):
            self.addresses[key] = ()
            raise FetchError("dns_timeout")
        if not records:
            self.addresses[key] = ()
            raise FetchError("dns_unavailable")
        for record in records:
            address = ipaddress.ip_address(record[4][0])
            if isinstance(address, ipaddress.IPv6Address) and (
                address.ipv4_mapped or address.sixtofour or address.teredo
            ):
                self.addresses[key] = ()
                raise FetchError("nonpublic_dns_address")
            if not address.is_global or address.is_multicast or address.is_reserved:
                self.addresses[key] = ()
                raise FetchError("nonpublic_dns_address")
        self.addresses[key] = tuple(dict.fromkeys(records))
        return self.addresses[key]

    def request(self, method, url, timeout, body_limit, read_body, *, html_only=False):
        parsed = urlsplit(url)
        deadline = time.monotonic() + timeout
        port = 443 if parsed.scheme == "https" else 80
        endpoints = self.resolve(parsed.hostname, port, remaining(deadline))

        def connect(_address, _timeout, _source_address):
            for family, kind, protocol, _, address in endpoints:
                connection = socket.socket(family, kind, protocol)
                try:
                    connection.settimeout(remaining(deadline))
                    connection.connect(address)
                except (OSError, FetchError):
                    connection.close()
                else:
                    return connection
            raise FetchError("connect_failed")

        if parsed.scheme == "https":
            client = http.client.HTTPSConnection(parsed.hostname, port, timeout=timeout, context=self.tls)
        else:
            client = http.client.HTTPConnection(parsed.hostname, port, timeout=timeout)
        client._create_connection = connect
        response = None
        timer = None
        timed_out = threading.Event()
        try:
            client.connect()
            connection = client.sock

            def interrupt_on_deadline():
                timed_out.set()
                try:
                    connection.shutdown(socket.SHUT_RDWR)
                except OSError:
                    pass

            # A peer can drip-feed headers without tripping a socket inactivity timeout.
            timer = threading.Timer(remaining(deadline), interrupt_on_deadline)
            timer.daemon = True
            timer.start()
            connection.settimeout(remaining(deadline))
            client.request(method, parsed.path, headers={
                "User-Agent": f"{AGENT}/{VERSION}",
                "Accept": "text/html, application/xml, text/plain, */*;q=0.1",
                "Accept-Encoding": "identity",
                "Connection": "close",
            })
            response = client.getresponse()
            headers = {}
            for key, value in response.getheaders():
                key = key.lower()
                headers[key] = f"{headers[key]}, {value}" if key in headers else value
            body = bytearray()
            body_allowed = read_body and (not html_only or media_type(headers) in HTML_CONTENT_TYPES)
            if method == "GET" and body_allowed and response.status == 200:
                while len(body) <= body_limit and not response.isclosed():
                    connection.settimeout(remaining(deadline))
                    block = response.read1(min(65536, body_limit + 1 - len(body)))
                    if not block:
                        break
                    body.extend(block)
                if len(body) <= body_limit and response.length not in {0, None}:
                    raise FetchError("incomplete_http_body")
                encoding = headers.get("content-encoding", "").lower()
                if len(body) <= body_limit and encoding in {"gzip", "x-gzip"}:
                    with gzip.GzipFile(fileobj=BytesIO(body)) as stream:
                        body = stream.read(body_limit + 1)
                elif encoding not in {"", "identity"}:
                    raise FetchError("unsupported_content_encoding")
            if timed_out.is_set():
                raise FetchError("http_timeout")
            return response.status, headers, bytes(body[:body_limit]), len(body) > body_limit
        except ssl.SSLCertVerificationError as error:
            raise FetchError("tls_verification_failed") from error
        except (socket.timeout, TimeoutError) as error:
            raise FetchError("http_timeout") from error
        except (OSError, EOFError, zlib.error, http.client.HTTPException) as error:
            code = "http_timeout" if timed_out.is_set() else "http_failure"
            raise FetchError(code) from error
        finally:
            if timer:
                timer.cancel()
            if response:
                response.close()
            client.close()


def remaining(deadline):
    seconds = deadline - time.monotonic()
    if seconds <= 0:
        raise FetchError("http_timeout")
    return seconds


@dataclass
class Response:
    url: str
    status: int = 0
    headers: dict = field(default_factory=dict)
    body: bytes = b""
    truncated: bool = False
    chain: list = field(default_factory=list)
    error: str = ""


class HTTP:
    def __init__(self, scope, delay, request_budget, transport, asset_request_budget=0):
        self.scope = scope
        self.delay = delay
        self.budget = request_budget
        self.transport = transport
        self.last_request = 0.0
        self.timings = []
        self.used = 0
        self.used_by_kind = Counter()
        self.asset_budget = asset_request_budget

    def request(self, method, url, read_body, kind):
        for attempt in range(RETRIES + 1):
            if self.used >= self.budget:
                return Response(url, error="request_budget_exhausted")
            if kind == "asset" and self.used_by_kind[kind] >= self.asset_budget:
                return Response(url, error="asset_request_budget_exhausted")
            if self.used:
                time.sleep(max(0, self.delay - (time.monotonic() - self.last_request)))
            start = time.monotonic()
            self.last_request = start
            self.used += 1
            self.used_by_kind[kind] += 1
            if attempt:
                time.sleep(max(0.5, self.delay))
                self.last_request = time.monotonic()
                start = self.last_request
            try:
                status, headers, body, truncated = self.transport.request(
                    method, url, TIMEOUT, MAX_BODY, read_body, html_only=kind == "page"
                )
                response = Response(url, status, headers, body, truncated)
            except FetchError as error:
                response = Response(url, error=str(error))
            self.timings.append({
                "url": report_url(url), "method": method, "kind": kind, "attempt": attempt + 1,
                "status": response.status or None, "error": response.error or None,
                "duration_ms": round((time.monotonic() - start) * 1000, 1),
            })
            if response.status not in RETRY_STATUSES and response.error not in {
                "dns_timeout", "connect_failed", "http_timeout", "http_failure"
            }:
                break
        return response

    def fetch(self, url, kind, *, method="GET", read_body=True, allow=None):
        chain = []
        seen = set()
        for _ in range(MAX_REDIRECTS + 1):
            if url in seen:
                return Response(url, chain=chain, error="redirect_loop")
            if allow and not allow(url):
                return Response(url, chain=chain, error="robots_disallowed")
            seen.add(url)
            response = self.request(method, url, read_body, kind)
            chain.append({
                "url": report_url(url), "status": response.status or None,
                "noindex_agents": noindex_agents({}, response.headers.get("x-robots-tag", "")),
            })
            response.chain = chain
            if response.status not in REDIRECT_STATUSES:
                return response
            target = self.scope.normalize(response.headers.get("location", ""), url)
            if not target or not self.scope.eligible(target, asset=kind in {"robots", "sitemap", "asset"}):
                response.error = "redirect_target_outside_scope"
                return response
            url = target
        return Response(url, chain=chain, error="redirect_limit")


@dataclass
class Robots:
    groups: list = field(default_factory=list)
    sitemaps: list = field(default_factory=list)
    clean_params: list = field(default_factory=list)
    malformed_clean_params: list = field(default_factory=list)
    malformed_directives: list = field(default_factory=list)
    available: bool = True

    @classmethod
    def parse(cls, body):
        result = cls()
        agents = []
        rules = []
        has_rules = False
        for line_number, raw in enumerate(body.splitlines(), 1):
            directive = raw.split("#", 1)[0].strip()
            key, separator, value = directive.partition(":")
            if not separator:
                if directive and directive.lower().split()[0] in {
                    "user-agent", "allow", "disallow", "sitemap", "clean-param"
                }:
                    result.malformed_directives.append(line_number)
                continue
            key, value = key.strip().lower(), value.strip()
            if key == "user-agent":
                if not re.fullmatch(r"[A-Za-z0-9_*-]+", value):
                    result.malformed_directives.append(line_number)
                    continue
                if has_rules:
                    result.groups.append((agents, rules))
                    agents, rules, has_rules = [], [], False
                agents.append(value.lower())
            elif key in {"allow", "disallow"}:
                if not agents or value and not value.startswith("/"):
                    result.malformed_directives.append(line_number)
                    continue
                has_rules = True
                if value:
                    rule = quote(value, safe="/%:@!$&'()*+,;=?-._~")
                    rule = re.sub(r"%([0-9a-f]{2})", normalize_escape, rule, flags=re.I)
                    rules.append((key == "allow", rule))
            elif key == "sitemap":
                result.sitemaps.append((line_number, value))
            elif key == "clean-param":
                fields = value.split()
                if (
                    len(value) <= 500 and len(fields) in {1, 2}
                    and all(re.fullmatch(r"[A-Za-z0-9_.-]+", name) for name in fields[0].split("&"))
                    and (len(fields) == 1 or fields[1].startswith("/"))
                ):
                    result.clean_params.append({"line": line_number, "parameter_count": len(fields[0].split("&"))})
                else:
                    result.malformed_clean_params.append(line_number)
        if agents:
            result.groups.append((agents, rules))
        return result

    def allows(self, url, agent):
        if not self.available:
            return False
        path = urlsplit(url).path
        query = urlsplit(url).query
        if query:
            path += "?" + query
        agent = agent.lower()
        selected_agent_length = -1
        exact_rules = []
        for names, rules in self.groups:
            lengths = [len(name) for name in names if name != "*" and agent.startswith(name)]
            if "*" in names:
                lengths.append(0)
            specificity = max(lengths, default=-1)
            if specificity > selected_agent_length:
                selected_agent_length = specificity
                exact_rules = []
            if specificity >= 0 and specificity == selected_agent_length:
                exact_rules.extend(rules)
        matches = [(len(rule.rstrip("$").replace("*", "")), allow)
                   for allow, rule in exact_rules if robot_rule_matches(path, rule)]
        return max(matches, default=(0, True))[1]


def robot_rule_matches(path, rule):
    pattern = rule.rstrip("$")
    anchored_end = rule.endswith("$")
    pieces = pattern.split("*")
    start = pieces.pop(0)
    if not path.startswith(start):
        return False
    position = len(start)
    if not pieces:
        return not anchored_end or position == len(path)
    end = pieces.pop() if anchored_end else ""
    boundary = len(path) - len(end)
    if end and not path.endswith(end):
        return False
    for piece in pieces:
        found = path.find(piece, position, boundary)
        if found < 0:
            return False
        position = found + len(piece)
    return position <= boundary


class Document(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.values = defaultdict(list)
        self.links = []
        self.downloads = set()
        self.link_limit_reached = False
        self.base = None
        self.ld_errors = []
        self.ld_count = 0
        self.active = None
        self.fragments = []

    def handle_starttag(self, name, attributes):
        attrs = {key: value or "" for key, value in attributes}
        if name in {"title", "h1"}:
            self.finish_capture()
            self.active = name
        elif name == "script" and attrs.get("type", "").split(";", 1)[0].strip().lower() == "application/ld+json":
            self.finish_capture()
            self.active = "script"
        elif name == "meta":
            key = attrs.get("name", "").strip().lower()
            prop = attrs.get("property", "").strip().lower() or key
            if key in {"description", "robots", "googlebot", "yandex"}:
                self.values[key].append(attrs.get("content", "").strip())
            if prop.startswith("og:"):
                self.values[prop].append(attrs.get("content", "").strip())
            if attrs.get("http-equiv", "").strip().lower() == "refresh":
                self.values["refresh"].append(attrs.get("content", "").strip())
        elif name == "link" and "canonical" in attrs.get("rel", "").lower().split():
            self.values["canonical"].append(attrs.get("href", "").strip())
        elif name == "base" and self.base is None and "href" in attrs:
            self.base = attrs["href"].strip()
        elif name == "a" and attrs.get("href"):
            if len(self.links) < MAX_LINKS:
                self.links.append(attrs["href"])
                if "download" in attrs:
                    self.downloads.add(attrs["href"])
            else:
                self.link_limit_reached = True
        elif name == "br" and self.active in {"title", "h1"}:
            self.fragments.append(" ")

    def handle_endtag(self, name):
        if name == self.active:
            self.finish_capture()

    def handle_data(self, data):
        if self.active:
            self.fragments.append(data)

    def finish_capture(self):
        if not self.active:
            return
        value = "".join(self.fragments).strip()
        if self.active == "script":
            self.ld_count += 1
            try:
                payload = json.loads(value, parse_constant=reject_json_constant)
                if not isinstance(payload, (dict, list)):
                    self.ld_errors.append(self.ld_count)
            except (ValueError, RecursionError):
                self.ld_errors.append(self.ld_count)
        else:
            self.values[self.active].append(" ".join(value.split()))
        self.active = None
        self.fragments = []

    def close(self):
        super().close()
        self.finish_capture()


def reject_json_constant(value):
    raise ValueError("invalid JSON constant")


def noindex_agents(values, header):
    agents = set()
    for agent in ("robots", "googlebot", "yandex"):
        for value in values.get(agent, ()):
            if {"noindex", "none"} & set(re.split(r"[,\s]+", value.lower())):
                agents.add(agent)
    agent = "robots"
    for part in header.lower().split(","):
        part = part.strip()
        name, separator, value = part.partition(":")
        if separator:
            if name.strip() not in {"max-snippet", "max-video-preview", "max-image-preview", "unavailable_after"}:
                agent = name.strip()
            part = value
        if agent in {"robots", "googlebot", "yandex"} and {"noindex", "none"} & set(part.split()):
            agents.add(agent)
    return sorted(agents)


def legacy_noindex_applies(agents):
    return "robots" in agents or {"googlebot", "yandex"}.issubset(agents)


def decode(body, content_type=""):
    match = re.search(r"charset\s*=\s*['\"]?([\w-]+)", content_type, re.I)
    try:
        return body.decode(match.group(1) if match else "utf-8-sig", errors="replace")
    except LookupError:
        return body.decode("utf-8-sig", errors="replace")


def read_xml(body):
    if body.startswith(b"\x1f\x8b"):
        with gzip.GzipFile(fileobj=BytesIO(body)) as stream:
            body = stream.read(MAX_BODY + 1)
    if len(body) > MAX_BODY:
        raise FetchError("body_limit")
    if b"<!DOCTYPE" in body.replace(b"\x00", b"").upper():
        raise FetchError("xml_doctype_disallowed")
    return ET.fromstring(body)


def local_tag(element):
    return element.tag.rsplit("}", 1)[-1]


def absolute_address(value):
    try:
        return urlsplit(value).scheme in {"http", "https"}
    except ValueError:
        return False


def refresh_target(value):
    match = re.fullmatch(r"\s*\d+(?:\.\d+)?\s*;\s*url\s*=\s*(.*?)\s*", value, re.I)
    return match.group(1).strip("\"'") if match else ""


def media_type(headers):
    return headers.get("content-type", "").partition(";")[0].strip().lower()


def has_html(response):
    content_type = media_type(response.headers)
    if content_type:
        return content_type in HTML_CONTENT_TYPES
    start = response.body[:512].lstrip(b"\xef\xbb\xbf \r\n\t").lower()
    return start.startswith((b"<!doctype html", b"<html", b"<head", b"<title"))


class Auditor:
    def __init__(self, scope, max_pages, delay, baseline=None, transport=None):
        self.scope = scope
        self.max_pages = max_pages
        self.max_assets = min(max_pages, MAX_ASSETS)
        asset_request_budget = self.max_assets * 2
        self.http = HTTP(
            scope, delay, max(100, max_pages * 4 + 30) + asset_request_budget,
            transport or PublicTransport(), asset_request_budget=asset_request_budget,
        )
        self.findings = []
        self.robots = {}
        self.sitemaps = []
        self.sitemap_pages = set()
        self.sitemap_limit = max(2000, max_pages * 10)
        self.pages = {}
        self.inbound = defaultdict(set)
        self.asset_inbound = defaultdict(set)
        self.assets = {}
        self.asset_partial = set()
        self.asset_discovery_limit = max(2000, self.max_assets * 10)
        self.link_observations = Counter({kind: 0 for kind in LINK_OBSERVATION_TYPES})
        self.metadata_values = defaultdict(lambda: defaultdict(set))
        self.legacy = {}
        self.partial = set()
        self.baseline = baseline
        configuration = baseline or {}
        self.expected = {scope.base}
        for item in configuration.get("expected_indexable", []):
            url = self.configuration_url(item)
            if not url:
                raise ValueError("expected_indexable contains a URL outside crawl scope")
            self.expected.add(url)
        # Product and article legacy checks apply to Sanremo or to explicitly supplied synthetic baselines.
        configured_legacy = dict(LEGACY) if scope.apex == "sanremomachines.ru" else {}
        configured_legacy.update(configuration.get("legacy_targets", {}))
        configured_legacy.update(configuration.get("legacy", {}))
        for source, target in configured_legacy.items():
            source_url = self.configuration_url(source)
            target_url = self.configuration_url(target) if target else None
            if not source_url or (target and not target_url):
                raise ValueError("legacy manifest contains a URL outside crawl scope")
            self.legacy[source_url] = target_url

    def configuration_url(self, value):
        url = self.scope.normalize(value, self.scope.base)
        return url if url and self.scope.eligible(url) else None

    def finding(self, severity, code, urls, **details):
        self.findings.append({
            "severity": severity, "code": code,
            "urls": list(dict.fromkeys(report_url(url) for url in urls)), "details": details,
        })

    def robots_for(self, url):
        key = origin(url)
        if key in self.robots:
            return self.robots[key][0]
        address = key + "/robots.txt"
        response = self.http.fetch(address, "robots")
        if response.status == 200 and not response.error and not response.truncated and not has_html(response):
            policy = Robots.parse(decode(response.body, response.headers.get("content-type", "")))
        elif response.status in {404, 410} and not response.error:
            policy = Robots()
        else:
            policy = Robots(available=False)
            self.partial.add("robots_unavailable")
            self.finding("high", "robots_unavailable", [address], status=response.status or None,
                         error=response.error or ("body_limit" if response.truncated else "unexpected_response"))
        self.robots[key] = (policy, response.status)
        if policy.malformed_directives:
            self.finding("medium", "invalid_robots_directive", [address], lines=policy.malformed_directives)
        if policy.malformed_clean_params:
            self.finding("medium", "invalid_clean_param", [address], lines=policy.malformed_clean_params)
        return policy

    def allows(self, url):
        return self.robots_for(url).allows(url, AGENT)

    def discover_sitemaps(self):
        policy = self.robots_for(self.scope.base)
        pending = deque()
        for line, declared in policy.sitemaps:
            url = self.scope.normalize(declared)
            if not url or not self.scope.eligible(url, asset=True):
                self.partial.add("invalid_sitemap_declaration")
                self.finding("medium", "invalid_sitemap_declaration",
                             [self.scope.base_origin + "/robots.txt"], line=line)
            else:
                pending.append((url, False))
        if not pending:
            pending.append((self.scope.base_origin + "/sitemap.xml", True))

        visited = set()
        final_locations = set()
        while pending and len(visited) < MAX_SITEMAPS:
            url, fallback = pending.popleft()
            if url in visited:
                continue
            visited.add(url)
            response = self.http.fetch(url, "sitemap")
            item = {"url": report_url(url), "status": response.status or None, "loc_count": 0}
            self.sitemaps.append(item)
            error = response.error
            if response.status != 200 or response.truncated or error:
                error = error or ("body_limit" if response.truncated else "unexpected_status")
            else:
                try:
                    root = read_xml(response.body)
                    kind = local_tag(root)
                    if kind not in {"sitemapindex", "urlset"}:
                        raise FetchError("unexpected_xml_root")
                except FetchError as exception:
                    error = str(exception)
                except (ValueError, OSError, EOFError, zlib.error, ET.ParseError):
                    error = "invalid_xml"
            if error:
                self.partial.add("sitemap_unverified")
                self.finding("medium", "sitemap_fetch_or_parse_failed", [url], status=response.status or None,
                             fallback=fallback, error=error)
                continue
            item["kind"] = kind
            if response.url in final_locations:
                continue
            final_locations.add(response.url)
            entry_kind = "sitemap" if kind == "sitemapindex" else "url"
            for entry in root:
                if local_tag(entry) != entry_kind:
                    continue
                item["loc_count"] += 1
                locations = [child.text.strip() for child in entry if local_tag(child) == "loc" and child.text]
                address = self.scope.normalize(locations[0]) if len(locations) == 1 else None
                if not address or not self.scope.eligible(address, asset=kind == "sitemapindex"):
                    self.partial.add("invalid_sitemap_entry")
                    self.finding("high", "invalid_sitemap_entry", [url], entry=item["loc_count"],
                                 url=report_url(address) if address else None)
                    continue
                if kind == "sitemapindex":
                    if len(pending) >= MAX_SITEMAPS * 2:
                        self.partial.add("sitemap_limit")
                        break
                    pending.append((address, False))
                else:
                    if len(self.sitemap_pages) >= self.sitemap_limit:
                        self.partial.add("sitemap_url_limit")
                        break
                    self.sitemap_pages.add(address)
        if pending:
            self.partial.add("sitemap_limit")
        if not self.sitemap_pages:
            self.partial.add("no_sitemap_urls")
            self.finding("medium", "no_sitemap_urls_discovered", [self.scope.base])

    def audit_host_variants(self):
        results = []
        for host in sorted(self.scope.hosts):
            for scheme in ("https", "http"):
                start = f"{scheme}://{host}/"
                if start == self.scope.base:
                    continue
                method = "HEAD"
                response = self.http.fetch(start, "host_variant", method=method, read_body=False)
                if response.status in {405, 501}:
                    method = "GET"
                    response = self.http.fetch(start, "host_variant", method=method, read_body=False)
                results.append({
                    "start": start, "method": method, "final": report_url(response.url),
                    "status": response.status or None, "error": response.error or None, "chain": response.chain,
                })
                if response.error or response.status != 200 or response.url != self.scope.base:
                    self.finding("medium", "host_variant_not_consolidated", [start, response.url],
                                 error=response.error or None, status=response.status or None,
                                 expected=self.scope.base)
        return results

    def document_base(self, page, document):
        if document.base:
            # Under a cross-origin base, only explicit same-site references qualify.
            return self.scope.normalize(document.base, page)
        return page

    def internal_links(self, page, document, base):
        pages = set()
        assets = set()
        if base is None:
            try:
                # Resolve against a cross-origin base for classification without requesting it.
                base = urljoin(page, document.base)
            except ValueError:
                base = None
        for href in document.links:
            if len(href) > 8192:
                self.link_observations["ignored_invalid"] += 1
                continue
            target = self.scope.normalize(href, base)
            if not target:
                self.link_observations[self.unfollowed_link_kind(href, base)] += 1
                continue
            reason = self.scope.exclusion_reason(target)
            if reason == "action":
                self.link_observations["excluded_action"] += 1
            elif reason == "query":
                self.link_observations["excluded_query"] += 1
            elif reason == "invalid":
                self.link_observations["ignored_invalid"] += 1
            elif target == page:
                self.link_observations["ignored_self"] += 1
            elif reason == "asset" or href in document.downloads:
                if origin(target) == origin(page):
                    self.link_observations["internal_assets"] += 1
                    assets.add(target)
                else:
                    self.link_observations["excluded_other_origin_assets"] += 1
            else:
                self.link_observations["internal_pages"] += 1
                pages.add(target)
        return pages, assets

    def unfollowed_link_kind(self, href, base):
        try:
            parsed = urlsplit(urljoin(base or "", href))
            if parsed.scheme and parsed.scheme not in {"http", "https"}:
                return "ignored_non_http"
            if parsed.hostname and parsed.hostname not in self.scope.hosts:
                return "external_http"
        except ValueError:
            pass
        return "ignored_invalid"

    def inspect_document(self, response, document, indexable, canonical):
        page = response.url
        required = {"title", "description", "h1", "canonical"}
        checked = required | {
            key for key in document.values
            if key.startswith("og:") or key in {"robots", "googlebot", "yandex"}
        }
        for tag in sorted(checked):
            values = document.values[tag]
            if not values and tag in required and indexable:
                self.finding("high" if tag == "canonical" else "medium", "missing_tag", [page], tag=tag)
            if values and any(not value for value in values):
                self.finding("high" if tag == "canonical" else "medium", "empty_tag", [page], tag=tag)
            if len(values) > 1:
                if tag in {"og:image", "og:video", "og:audio"} and len(set(values)) == len(values):
                    continue
                self.finding("high" if tag == "canonical" else "medium", "multiple_tags", [page],
                             tag=tag, count=len(values))
        if document.ld_errors:
            self.finding("medium", "invalid_json_ld", [page], script_indexes=document.ld_errors)
        if indexable:
            for tag in ("title", "description", "h1"):
                values = document.values[tag]
                if len(values) == 1 and values[0]:
                    key = " ".join(values[0].casefold().split())
                    self.metadata_values[tag][key].add(page)
            if len(document.values["canonical"]) == 1 and document.values["canonical"][0] and canonical != page:
                self.finding("high", "canonical_mismatch", [page] + ([canonical] if canonical else []),
                             target_within_scope=bool(canonical))

    def check_legacy(self, requested, response, document, canonical, noindex, refreshes):
        expected = self.legacy[requested]
        if response.url != requested:
            original = response.chain[0] if response.chain else {}
            if not legacy_noindex_applies(original.get("noindex_agents", ())):
                self.finding("high", "legacy_noindex_missing", [requested])
            if expected and response.url != expected:
                self.finding("high", "legacy_target_mismatch", [requested, response.url, expected])
            if response.status == 200 and not response.error and not expected:
                self.legacy[requested] = response.url
            return
        if not document:
            self.finding("high", "legacy_unverified", [requested], status=response.status or None,
                         error=response.error or None)
            return
        if not legacy_noindex_applies(noindex):
            self.finding("high", "legacy_noindex_missing", [requested], agents=noindex)
        if not canonical or canonical == requested or not self.scope.eligible(canonical):
            self.finding("high", "legacy_canonical_missing_or_invalid", [requested])
            return
        if expected and canonical != expected:
            self.finding("high", "legacy_target_mismatch", [requested, canonical, expected])
        if not expected:
            self.legacy[requested] = canonical
        if canonical not in refreshes:
            self.finding("medium", "legacy_refresh_missing_or_mismatch", [requested, canonical])

    def crawl(self):
        initial = [self.scope.base, *sorted(self.legacy), *sorted(self.expected), *sorted(self.sitemap_pages)]
        pending = deque(dict.fromkeys(initial))
        scheduled = set(pending)
        discovered_limit = max(self.max_pages * 10, 2000)
        while pending and len(self.pages) < self.max_pages:
            requested = pending.popleft()
            if self.http.used >= self.http.budget:
                self.partial.add("request_budget")
                break
            response = self.http.fetch(requested, "page", allow=self.allows)
            if response.error in {"robots_unavailable", "robots_disallowed"} and not response.chain:
                policy = self.robots_for(requested)
                if policy.available and requested in self.expected:
                    self.finding("high", "expected_page_robots_disallowed", [requested])
            elif response.error or response.status >= 500 or response.truncated:
                self.partial.add(response.error or ("body_limit" if response.truncated else "page_http_error"))
            if response.error == "redirect_loop":
                self.finding("high", "redirect_loop", [requested], chain=response.chain)
            elif len(response.chain) > 2:
                self.finding("medium", "redirect_chain", [requested, response.url], chain=response.chain)
            if response.error and response.error != "robots_disallowed":
                self.finding("high", "page_fetch_failed", [requested], error=response.error, chain=response.chain)
            if response.truncated:
                self.finding("medium", "page_body_limit", [requested], limit_bytes=MAX_BODY)

            document = None
            noindex = noindex_agents({}, response.headers.get("x-robots-tag", ""))
            canonicals = []
            refreshes = []
            document_base = None
            if response.status == 200 and not response.error and has_html(response):
                document = Document()
                try:
                    document.feed(decode(response.body, response.headers.get("content-type", "")))
                    document.close()
                except (ValueError, RecursionError):
                    self.partial.add("html_parse_failed")
                    self.finding("medium", "html_parse_failed", [response.url])
                    document = None
            if document:
                document_base = self.document_base(response.url, document)
                canonicals = [self.scope.normalize(value, document_base) for value in document.values["canonical"]]
                refreshes = [self.scope.normalize(refresh_target(value), document_base)
                             for value in document.values["refresh"]]
                noindex = noindex_agents(document.values, response.headers.get("x-robots-tag", ""))
            canonical = canonicals[0] if len(canonicals) == 1 else None
            expected = requested in self.expected or requested in self.sitemap_pages
            if expected and requested not in self.legacy and noindex:
                self.finding("high", "unexpected_noindex", [requested, response.url], agents=noindex)
            if requested in self.expected and not document and not response.error:
                self.finding("high", "expected_page_not_html_200", [requested, response.url],
                             status=response.status or None)
            if requested in self.expected and response.url != requested and not response.error:
                self.finding("high", "expected_page_redirects", [requested, response.url], chain=response.chain)
            if document:
                self.inspect_document(response, document, requested not in self.legacy and not noindex, canonical)
                if document.link_limit_reached:
                    self.partial.add("per_page_link_limit")
            if requested in self.legacy:
                self.check_legacy(requested, response, document, canonical, noindex, refreshes)
            targets, assets = self.internal_links(response.url, document, document_base) if document else (set(), set())
            for target in sorted(assets):
                if target in self.asset_inbound or len(self.asset_inbound) < self.asset_discovery_limit:
                    self.asset_inbound[target].add(response.url)
                else:
                    self.asset_partial.add("discovery_url_limit")
            for target in sorted(targets):
                self.inbound[target].add(response.url)
                if target not in scheduled:
                    if len(scheduled) < discovered_limit:
                        pending.append(target)
                        scheduled.add(target)
                    else:
                        self.partial.add("discovery_url_limit")
            if requested in self.legacy:
                target = self.legacy[requested]
                if target and target not in scheduled:
                    pending.appendleft(target)
                    scheduled.add(target)
            self.pages[requested] = {
                "url": report_url(requested), "final_url": report_url(response.url),
                "status": response.status or None, "error": response.error or None,
                "chain": response.chain, "html": bool(document), "noindex_agents": noindex,
                "canonicals": [report_url(url) if url else None for url in canonicals],
                "canonical_count": len(canonicals), "canonical_url": report_url(canonical) if canonical else None,
                "meta_refresh_targets": [report_url(url) if url else None for url in refreshes],
                "tag_counts": {key: len(values) for key, values in sorted(document.values.items())} if document else {},
                "json_ld_count": document.ld_count if document else 0,
                "internal_link_target_count": len(targets),
                "asset_link_target_count": len(assets),
            }
        if pending:
            self.partial.add("page_limit" if len(self.pages) >= self.max_pages else "request_budget")
        return set(scheduled).difference(self.pages) | set(self.inbound).difference(self.pages)

    def audit_assets(self):
        if self.partial:
            self.asset_partial.add("page_discovery_partial")
        for requested, sources in sorted(self.asset_inbound.items()):
            if len(self.assets) >= self.max_assets:
                self.asset_partial.add("asset_limit")
                break
            if self.http.used >= self.http.budget or self.http.used_by_kind["asset"] >= self.http.asset_budget:
                self.asset_partial.add("asset_request_budget")
                break
            method = "HEAD"
            result = self.http.fetch(requested, "asset", method=method, read_body=False, allow=self.allows)
            if not result.error and result.status in {405, 501}:
                method = "GET"
                result = self.http.fetch(requested, "asset", method=method, read_body=False, allow=self.allows)
            source_urls = sorted(sources)
            edges = [{"source": report_url(source), "target": report_url(requested)} for source in source_urls]
            asset = {
                "url": report_url(requested), "final_url": report_url(result.url),
                "status": result.status or None, "error": result.error or None, "method": method,
                "chain": result.chain, "inbound_page_count": len(source_urls), "edges": edges,
            }
            self.assets[requested] = asset
            if result.error == "robots_disallowed":
                if not self.robots_for(result.url).available:
                    self.asset_partial.add("robots_unavailable")
                continue
            details = {"resource_type": "asset", "status": asset["status"], "error": asset["error"], "edges": edges}
            urls = [requested, *source_urls]
            if result.error and result.error != "redirect_loop":
                self.asset_partial.add("asset_fetch_unverified")
                self.finding("medium", "asset_link_unverified", urls, **details)
            elif result.error or not 200 <= result.status < 300:
                self.finding("high", "internal_link_failure", urls, **details)
                if result.status >= 500:
                    self.asset_partial.add("asset_http_error")

    def finish_findings(self):
        for url in sorted(self.sitemap_pages):
            policy = self.robots_for(url)
            blocked = [agent for agent in (*SEARCH_AGENTS, AGENT) if not policy.allows(url, agent)]
            if blocked and policy.available:
                self.finding("high", "sitemap_robots_disallowed", [url], agents=blocked)
            page = self.pages.get(url)
            if not page or not policy.available or page["error"] == "robots_disallowed":
                continue
            if page["error"] or page["status"] != 200 or page["final_url"] != report_url(url) or not page["html"]:
                self.finding("high", "sitemap_url_not_html_200_self", [url], status=page["status"],
                             final_url=page["final_url"], error=page["error"])
                continue
            if page["canonical_url"] != report_url(url):
                self.finding("high", "sitemap_canonical_not_self", [url], canonical=page["canonical_url"])
            if page["noindex_agents"]:
                self.finding("high", "sitemap_url_noindex", [url], agents=page["noindex_agents"])
            if url != self.scope.base and not self.inbound[url] and not page["noindex_agents"]:
                self.finding("info", "orphan_candidate", [url], inbound_pages=0,
                             complete_crawl=not self.partial)
        for tag, values in sorted(self.metadata_values.items()):
            for duplicates in values.values():
                if len(duplicates) > 1:
                    self.finding("medium", "duplicate_tag_across_pages", sorted(duplicates), tag=tag)
        for url, page in sorted(self.pages.items()):
            sources = sorted(self.inbound[url])
            page["inbound_page_count"] = len(sources)
            failed = page["error"] not in {None, "robots_disallowed"} or (
                page["status"] is not None and not 200 <= page["status"] < 300
            )
            if sources and failed:
                self.finding("high", "internal_link_failure", [url, *sources], status=page["status"],
                             error=page["error"], edges=[{"source": report_url(source), "target": report_url(url)}
                                                        for source in sources])
        for url, target in sorted(self.legacy.items()):
            if url not in self.pages:
                self.partial.add("legacy_unverified")
                self.finding("high", "legacy_unverified", [url], error="not_crawled")
                continue
            page = self.pages.get(target)
            if target and (not page or page["error"] or page["status"] != 200 or not page["html"]
                           or page["canonical_url"] != report_url(target) or page["noindex_agents"]):
                self.finding("high", "legacy_target_not_indexable", [url, target],
                             status=page["status"] if page else None)

    def audit(self):
        started = now()
        self.discover_sitemaps()
        not_crawled = self.crawl()
        host_checks = self.audit_host_variants()
        self.finish_findings()
        self.audit_assets()
        if self.asset_partial:
            self.partial.add("asset_checks_partial")
        self.findings.sort(key=lambda finding: (
            ("high", "medium", "info").index(finding["severity"]),
            finding["code"], finding["urls"], json.dumps(finding["details"], sort_keys=True),
        ))
        report = {
            "metadata": {
                "tool": "technical_seo_audit", "version": VERSION, "started_at": started, "finished_at": now(),
                "config": {
                    "base_url": self.scope.base, "max_pages": self.max_pages, "delay_seconds": self.http.delay,
                    "request_budget": self.http.budget, "max_body_bytes": MAX_BODY, "timeout_seconds": TIMEOUT,
                    "max_asset_targets": self.max_assets, "asset_request_budget": self.http.asset_budget,
                    "retries": RETRIES, "max_redirects": MAX_REDIRECTS,
                    "user_agent": f"{AGENT}/{VERSION}", "baseline_supplied": self.baseline is not None,
                },
            },
            "coverage": {
                "status": "partial" if self.partial else "exhaustive",
                "scope": "Discoverable eligible sitemap URLs, HTML links, and same-origin linked files.",
                "partial_reasons": sorted(self.partial),
                "page_attempts": len(self.pages),
                "page_http_requests": sum(item["kind"] == "page" for item in self.http.timings),
                "html_pages": sum(item["html"] for item in self.pages.values()),
                "robots_exclusions": sum(item["error"] == "robots_disallowed" for item in self.pages.values()),
                "sitemap_url_count": len(self.sitemap_pages),
                "sitemap_unchecked_count": len(self.sitemap_pages.difference(self.pages)),
                "request_count": self.http.used,
                "eligible_urls_not_crawled": len(not_crawled),
                "link_observations": dict(self.link_observations),
                "assets": {
                    "status": "partial" if self.asset_partial else "exhaustive",
                    "scope": "Same-origin links with file extensions or a download attribute.",
                    "partial_reasons": sorted(self.asset_partial),
                    "target_limit": self.max_assets,
                    "request_budget": self.http.asset_budget,
                    "requests": self.http.used_by_kind["asset"],
                    "targets_discovered": len(self.asset_inbound),
                    "targets_attempted": len(self.assets),
                    "targets_unattempted": len(self.asset_inbound) - len(self.assets),
                    "robots_exclusions": sum(item["error"] == "robots_disallowed" for item in self.assets.values()),
                    "body_reads": 0,
                },
                "finding_counts": dict(Counter(item["severity"] for item in self.findings)),
            },
            "findings": self.findings,
            "sitemaps": self.sitemaps,
            "robots": {
                key: {"status": status or None, "available": policy.available,
                      "sitemap_declaration_count": len(policy.sitemaps),
                      "clean_params": policy.clean_params, "invalid_clean_param_lines": policy.malformed_clean_params,
                      "invalid_directive_lines": policy.malformed_directives}
                for key, (policy, status) in sorted(self.robots.items())
            },
            "host_checks": host_checks,
            "legacy_targets": {report_url(url): report_url(target) if target else None
                               for url, target in sorted(self.legacy.items())},
            "pages": [self.pages[url] for url in sorted(self.pages)],
            "assets": [self.assets[url] for url in sorted(self.assets)],
            "timings": {
                "source": "HTTP request and response elapsed time",
                "exclusions": ["LCP", "Lighthouse", "real-user field data"],
                "requests": self.http.timings,
            },
            "performance": {"status": "not measured: dependencies unavailable"},
        }
        if self.baseline is not None and isinstance(self.baseline.get("findings"), list):
            report["comparison"] = compare_findings(
                self.baseline["findings"], self.findings, self.baseline.get("coverage", {}).get("status"),
                report["coverage"]["status"],
            )
        return report


def compare_findings(previous, current, previous_coverage, current_coverage):
    def key(item):
        return json.dumps([item.get("severity"), item.get("code"), item.get("urls"), item.get("details")],
                          sort_keys=True)
    old = {key(item): item for item in previous if isinstance(item, dict)}
    new = {key(item): item for item in current}
    return {
        "previous_coverage": previous_coverage,
        "current_coverage": current_coverage,
        "new_or_changed_findings": [new[signature] for signature in sorted(new.keys() - old.keys())],
        "previous_findings_not_reobserved": [old[signature] for signature in sorted(old.keys() - new.keys())],
        "unchanged_finding_count": len(old.keys() & new.keys()),
    }


def load_baseline(path):
    if path is None:
        return None
    with path.open("rb") as stream:
        raw = stream.read(16 * 1024 * 1024 + 1)
    if len(raw) > 16 * 1024 * 1024:
        raise ValueError("baseline exceeds 16 MiB")
    baseline = json.loads(raw)
    if not isinstance(baseline, dict):
        raise ValueError("baseline must be a JSON object")
    expected = baseline.get("expected_indexable", [])
    if not isinstance(expected, list) or not all(isinstance(item, str) for item in expected):
        raise ValueError("expected_indexable must be a list of URL strings")
    for field_name in ("legacy", "legacy_targets"):
        mappings = baseline.get(field_name, {})
        if not isinstance(mappings, dict) or not all(
            isinstance(value, str) or value is None for value in mappings.values()
        ):
            raise ValueError(f"{field_name} must be an object mapping old URLs to destination URLs or null")
    if not isinstance(baseline.get("coverage", {}), dict):
        raise ValueError("baseline coverage must be a JSON object")
    return baseline


def write_report(destination, report):
    destination.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(prefix=".tech-audit-", suffix=".json", dir=destination.parent)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as stream:
            json.dump(report, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, destination)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=DEFAULT_BASE)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--baseline", type=Path, help="Previous JSON report or expected_indexable/legacy manifest")
    parser.add_argument("--max-pages", type=int, default=500)
    parser.add_argument("--delay", type=float, default=0.3)
    args = parser.parse_args(argv)
    if not 1 <= args.max_pages <= 5000:
        parser.error("--max-pages must be between 1 and 5000")
    if not math.isfinite(args.delay) or not 0 <= args.delay <= 60:
        parser.error("--delay must be between 0 and 60 seconds")
    try:
        scope = Scope(args.base_url)
        if args.baseline and args.output.resolve() == args.baseline.resolve():
            raise ValueError("--output and --baseline must use separate files")
        baseline = load_baseline(args.baseline)
        report = Auditor(scope, args.max_pages, args.delay, baseline).audit()
        write_report(args.output, report)
    except (OSError, ValueError, RecursionError):
        parser.exit(2, "Could not read the audit inputs or write the report. Check the URL, baseline and output.\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
