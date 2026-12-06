"""Offline regression tests using only synthetic site content and HTTP responses."""
from io import BytesIO
import http.client
import json
from pathlib import Path
import socket
import stat
import tempfile
import unittest
from unittest.mock import Mock, patch

from tech_audit import (
    AGENT, Auditor, Document, FetchError, HTTP, PublicTransport, Robots, Scope,
    compare_findings, load_baseline, noindex_agents, write_report,
)


BASE = "https://example.test"
HOME = BASE + "/"


def html(path, title, *, links="", extra_head="", h1=None, canonical=None):
    canonical = path if canonical is None else canonical
    return (
        f'<!doctype html><html><head><title>{title}</title>'
        f'<meta name="description" content="Description for {title}">'
        f'<link rel="canonical" href="{BASE}{canonical}">{extra_head}</head>'
        f'<body><h1>{h1 if h1 is not None else title}</h1>{links}</body></html>'
    )


def xml(entries, kind="urlset"):
    entry = "url" if kind == "urlset" else "sitemap"
    locs = "".join(f"<{entry}><loc>{url}</loc></{entry}>" for url in entries)
    return f'<{kind} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{locs}</{kind}>'


def response(status=200, body="", content_type="text/html", **headers):
    return status, {"content-type": content_type, **headers}, body.encode(), False


class FakeTransport:
    def __init__(self, routes):
        self.routes = routes
        self.requested = []
        self.body_policies = []

    def request(self, method, url, timeout, body_limit, read_body, *, html_only=False):
        self.requested.append((method, url))
        self.body_policies.append((method, url, read_body, html_only))
        if method not in {"GET", "HEAD"}:
            raise AssertionError("unexpected method")
        return self.routes.get((method, url), self.routes.get(url, response(404)))


def fake_audit(routes, *, max_pages=30, baseline=None):
    defaults = {
        BASE + "/robots.txt": response(200, f"User-agent: *\nSitemap: {BASE}/index.xml", "text/plain"),
        BASE + "/index.xml": response(200, xml([BASE + "/pages.xml"], "sitemapindex"), "application/xml"),
        BASE + "/pages.xml": response(200, xml([HOME]), "application/xml"),
        "https://www.example.test/": response(301, location=HOME),
        "http://www.example.test/": response(301, location=HOME),
        "http://example.test/": response(301, location=HOME),
        HOME: response(200, html("/", "Home")),
    }
    transport = FakeTransport({**defaults, **routes})
    report = Auditor(Scope(BASE), max_pages, 0, baseline, transport).audit()
    return report, transport


class URLScopeTest(unittest.TestCase):
    def setUp(self):
        self.scope = Scope(BASE)

    def test_strips_trackers_and_fragments_but_keeps_significant_query(self):
        normalized = self.scope.normalize("/equipment/%7e/?utm_source=x&group=one#description", HOME)
        self.assertEqual(normalized, BASE + "/equipment/~/?group=one")
        self.assertFalse(self.scope.eligible(normalized))
        self.assertEqual(self.scope.normalize("/model/?gclid=x#selected", HOME), BASE + "/model/")
        self.assertEqual(self.scope.normalize(BASE + "/a/%2e%2e/b/"), BASE + "/b/")

    def test_trusts_only_expected_http_https_hosts_and_ports(self):
        for url in (
            "//example.test.evil.test/", "http://127.0.0.1/", "http://169.254.169.254/",
            "https://example.test:444/", "https://alice:secret@example.test/",
            "file:///etc/hosts", "\\example.test", "https://example.test\n.evil.test/",
        ):
            with self.subTest(url=url):
                self.assertIsNone(self.scope.normalize(url, HOME))
        self.assertEqual(self.scope.normalize("http://www.example.test:80/"), "http://www.example.test/")
        for url in (BASE + "/cart/", BASE + "/checkout.php", BASE + "/%2566orms/submit",
                    BASE + "/catalog/filter/active/", BASE + "/products.pdf"):
            self.assertFalse(self.scope.eligible(url))
        self.assertTrue(self.scope.eligible(BASE + "/knowledge/compare/zoe-and-d8/"))

    def test_blocks_private_dns_even_if_public_record_is_present(self):
        records = [
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("8.8.8.8", 443)),
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 443)),
        ]
        with patch("tech_audit.socket.getaddrinfo", return_value=records):
            with self.assertRaisesRegex(FetchError, "nonpublic_dns_address"):
                PublicTransport().resolve("example.test", 443, 1)


class PublicTransportTest(unittest.TestCase):
    def test_reads_real_http_response_parser_with_mock_socket(self):
        for raw, limit, expected in (
            (b"HTTP/1.1 200 OK\r\nContent-Length: 3\r\n\r\nabc", 100, (b"abc", False)),
            (b"HTTP/1.1 200 OK\r\nContent-Length: 3\r\n\r\nabc", 2, (b"ab", True)),
            (b"HTTP/1.1 200 OK\r\nConnection: close\r\n\r\nabc", 3, (b"abc", False)),
            (b"HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n3\r\nabc\r\n0\r\n\r\n",
             100, (b"abc", False)),
        ):
            with self.subTest(raw=raw):
                connection = Mock()
                connection.makefile.return_value = BytesIO(raw)
                client = http.client.HTTPConnection("example.test")
                client.sock = connection
                with (
                    patch("tech_audit.http.client.HTTPConnection", return_value=client),
                    patch.object(client, "connect"),
                    patch.object(PublicTransport, "resolve", return_value=()),
                ):
                    status, _, body, capped = PublicTransport().request(
                        "GET", "http://example.test/", 1, limit, True
                    )
                self.assertEqual(status, 200)
                self.assertEqual((body, capped), expected)
                self.assertIn(b"Host: example.test", connection.sendall.call_args.args[0])

    def test_asset_fallback_and_mislabeled_page_do_not_read_pdf_body(self):
        for read_body, html_only in ((False, False), (True, True)):
            with self.subTest(read_body=read_body, html_only=html_only):
                header = b"HTTP/1.1 200 OK\r\nContent-Type: application/pdf\r\nContent-Length: 42\r\n\r\n"
                stream = BytesIO(header + b"%PDF-1.6")
                connection = Mock()
                connection.makefile.return_value = stream
                client = http.client.HTTPConnection("example.test")
                client.sock = connection
                with (
                    patch("tech_audit.http.client.HTTPConnection", return_value=client),
                    patch.object(client, "connect"),
                    patch.object(PublicTransport, "resolve", return_value=()),
                    patch.object(stream, "read1", side_effect=AssertionError("body was read")),
                ):
                    status, headers, body, capped = PublicTransport().request(
                        "GET", "http://example.test/document", 1, 100, read_body, html_only=html_only
                    )
                self.assertEqual((status, headers["content-type"], body, capped),
                                 (200, "application/pdf", b"", False))


class MarkupTest(unittest.TestCase):
    def test_parses_public_markup_without_execution(self):
        document = Document()
        document.feed(
            '<head><title> Machine &amp; Grinder </title><meta name="description" content="">'
            '<link rel="alternate canonical" href="/product/"><meta property="OG:title" content="Card">'
            '<meta name="robots" content="nofollow"><meta name="Yandex" content="none">'
            '<script type="application/ld+json">{"@graph":[]}</script>'
            '<script type="application/ld+json">{"value":NaN}</script>'
            '<script type="application/ld+json">0</script></head>'
            '<h1>Model <span>One</span></h1><a href="/product/?utm_source=x">One</a>'
        )
        document.close()
        self.assertEqual(document.values["title"], ["Machine & Grinder"])
        self.assertEqual(document.values["description"], [""])
        self.assertEqual(document.values["h1"], ["Model One"])
        self.assertEqual(document.values["canonical"], ["/product/"])
        self.assertEqual(document.values["og:title"], ["Card"])
        self.assertEqual(document.ld_errors, [2, 3])
        self.assertEqual(document.links, ["/product/?utm_source=x"])
        self.assertEqual(noindex_agents(document.values, "googlebot: noindex"), ["googlebot", "yandex"])

    def test_robots_agent_precedence_rules_and_clean_param(self):
        policy = Robots.parse(
            "User-agent: *\nDisallow: /hidden*\nAllow: /hidden/public$\n"
            "User-agent: Googlebot\nDisallow: /search-only/\n"
            "Clean-param: utm_source&yclid /catalog/\nClean-param: q&&x\n"
        )
        self.assertFalse(policy.allows(BASE + "/hidden/subpage", AGENT))
        self.assertTrue(policy.allows(BASE + "/hidden/public", AGENT))
        self.assertFalse(policy.allows(BASE + "/hidden/public/more", AGENT))
        self.assertTrue(policy.allows(BASE + "/hidden/subpage", "Googlebot"))
        self.assertFalse(policy.allows(BASE + "/search-only/item", "Googlebot"))
        self.assertEqual(policy.clean_params, [{"line": 6, "parameter_count": 2}])
        self.assertEqual(policy.malformed_clean_params, [7])

    def test_robots_detects_malformed_directives_and_normalizes_escapes(self):
        policy = Robots.parse(
            "Disallow: /before-group/\nSitemap invalid\nUser-agent: *\n"
            "Disallow: should-start-with-a-slash\nDisallow: /caf%C3%A9/\nUser-agent: Googlebot"
        )
        self.assertEqual(policy.malformed_directives, [1, 2, 4])
        self.assertFalse(policy.allows(BASE + "/caf%C3%A9/", AGENT))
        self.assertTrue(policy.allows(BASE + "/caf%C3%A9/", "Googlebot"))


class AuditTest(unittest.TestCase):
    def test_recursive_sitemap_broken_links_inbound_and_orphan_evidence(self):
        embedded = (
            '<a href="/model/?utm_source=nav#details">Model</a><a href="/model/">Also Model</a>'
            '<a href="/">Self</a><a href="/broken/">Broken</a><a href="/blocked/">Blocked</a>'
            '<a href="/cart/">Cart</a><form action="/submit/">Send</form>'
            '<a href="https://elsewhere.test/">External</a>'
        )
        entries = [HOME, BASE + "/model/", BASE + "/orphan/", BASE + "/blocked/"]
        report, transport = fake_audit({
            BASE + "/pages.xml": response(200, xml(entries), "application/xml"),
            BASE + "/robots.txt": response(
                200, f"User-agent: *\nDisallow: /blocked/\nSitemap: {BASE}/index.xml", "text/plain"
            ),
            HOME: response(200, html("/", "Home", links=embedded)),
            BASE + "/model/": response(200, html("/model/", "Model", links='<a href="#self">Self</a>')),
            BASE + "/orphan/": response(200, html("/orphan/", "Orphan")),
        })
        page_data = {page["url"]: page for page in report["pages"]}
        findings = {finding["code"]: finding for finding in report["findings"]}
        self.assertEqual(report["coverage"]["status"], "exhaustive")
        self.assertEqual(report["coverage"]["sitemap_url_count"], 4)
        self.assertEqual(page_data[BASE + "/model/"]["inbound_page_count"], 1)
        self.assertEqual(page_data[HOME]["inbound_page_count"], 0)
        self.assertEqual(findings["orphan_candidate"]["urls"], [BASE + "/orphan/"])
        self.assertEqual(findings["sitemap_robots_disallowed"]["urls"], [BASE + "/blocked/"])
        self.assertEqual(findings["internal_link_failure"]["details"]["edges"],
                         [{"source": HOME, "target": BASE + "/broken/"}])
        requested_urls = set(url for method, url in transport.requested)
        for url in (BASE + "/blocked/", BASE + "/cart/", BASE + "/submit/", "https://elsewhere.test/"):
            self.assertNotIn(url, requested_urls)

    def test_distinguishes_redirect_loop_and_refuses_outside_or_action_targets(self):
        report, transport = fake_audit({
            HOME: response(200, html("/", "Home", links=(
                '<a href="/one/">One</a><a href="/outside/">Outside</a>'
                '<a href="/action/">Action</a><a href="/chain-one/">Chain</a>'
            ))),
            BASE + "/one/": response(302, location="/two/"),
            BASE + "/two/": response(302, location="/one/"),
            BASE + "/outside/": response(302, location="https://third-party.test/"),
            BASE + "/action/": response(302, location="/checkout/"),
            BASE + "/chain-one/": response(301, location="/chain-two/"),
            BASE + "/chain-two/": response(301, location="/final/"),
            BASE + "/final/": response(200, html("/final/", "Final")),
        })
        findings = report["findings"]
        loop = next(item for item in findings if item["code"] == "redirect_loop")
        self.assertEqual([hop["status"] for hop in loop["details"]["chain"]], [302, 302])
        self.assertTrue(any(item["code"] == "redirect_chain" for item in findings))
        refused = [item["urls"][0] for item in findings if item["details"].get("error") == "redirect_target_outside_scope"]
        self.assertIn(BASE + "/outside/", refused)
        self.assertIn(BASE + "/action/", refused)
        self.assertNotIn(("GET", "https://third-party.test/"), transport.requested)
        self.assertNotIn(("GET", BASE + "/checkout/"), transport.requested)
        self.assertEqual(report["coverage"]["status"], "partial")

    def test_never_follows_redirect_to_robots_blocked_url(self):
        report, transport = fake_audit({
            BASE + "/robots.txt": response(
                200, f"User-agent: *\nDisallow: /closed/\nSitemap: {BASE}/index.xml", "text/plain"
            ),
            HOME: response(200, html("/", "Home", links='<a href="/open/">Link</a>')),
            BASE + "/open/": response(301, location="/closed/"),
        })
        self.assertNotIn(("GET", BASE + "/closed/"), transport.requested)
        page = next(item for item in report["pages"] if item["url"].endswith("/open/"))
        self.assertEqual(page["error"], "robots_disallowed")

    def test_reports_sitemap_noindex_canonical_and_tag_defects(self):
        moved = BASE + "/moved/"
        report, _ = fake_audit({
            BASE + "/pages.xml": response(200, xml([HOME, BASE + "/hidden/", moved, BASE + "/missing/"]),
                                          "application/xml"),
            BASE + "/hidden/": response(
                200, html("/hidden/", "Hidden", extra_head='<script type="application/ld+json">{bad}</script>'),
                **{"x-robots-tag": "noindex"},
            ),
            moved: response(200, html("/moved/", "Moved", canonical="/", h1="",
                                      extra_head='<title></title><meta property="og:title" content="">')),
        })
        codes = {item["code"] for item in report["findings"]}
        for code in ("unexpected_noindex", "sitemap_url_noindex", "sitemap_canonical_not_self",
                     "sitemap_url_not_html_200_self", "canonical_mismatch", "multiple_tags", "empty_tag",
                     "invalid_json_ld"):
            self.assertIn(code, codes)
        self.assertFalse(any(item["code"] == "invalid_clean_param" for item in report["findings"]))

    def test_uses_legacy_canonical_when_baseline_destination_is_unspecified(self):
        old = BASE + "/old/"
        current = BASE + "/resolvable/"
        draft = html("/old/", "Old", canonical="/resolvable/", extra_head=(
            '<meta name="robots" content="noindex,follow">'
            '<meta http-equiv="refresh" content="0; URL=/resolvable/">'
        ))
        report, transport = fake_audit({
            old: response(200, draft),
            current: response(200, html("/resolvable/", "New")),
        }, baseline={"legacy": {"/old/": None}})
        self.assertEqual(report["legacy_targets"][old], current)
        old_page = next(page for page in report["pages"] if page["url"] == old)
        self.assertEqual(old_page["meta_refresh_targets"], [current])
        self.assertEqual(old_page["noindex_agents"], ["robots"])
        self.assertIn(("GET", current), transport.requested)
        self.assertFalse(any(item["code"].startswith("legacy_") for item in report["findings"]))

    def test_legacy_requires_noindex_for_both_engines_and_correct_target(self):
        report, _ = fake_audit({
            BASE + "/old/": response(200, html("/old/", "Old", canonical="/other/", extra_head=(
                '<meta name="googlebot" content="noindex">'
                '<meta http-equiv="refresh" content="0;url=/bad/">'
            ))),
            BASE + "/current/": response(200, html("/current/", "New")),
        }, baseline={"legacy": {"/old/": "/current/"}})
        findings = {item["code"] for item in report["findings"]}
        self.assertTrue({"legacy_noindex_missing", "legacy_target_mismatch", "legacy_refresh_missing_or_mismatch"}
                        .issubset(findings))

    def test_duplicate_metadata_across_distinct_pages_and_partial_limits(self):
        routes = {
            BASE + "/pages.xml": response(200, xml([HOME, BASE + "/two/"]), "application/xml"),
            BASE + "/two/": response(200, html("/two/", " home ")),
        }
        report, _ = fake_audit(routes)
        tags = {item["details"]["tag"] for item in report["findings"]
                if item["code"] == "duplicate_tag_across_pages"}
        self.assertEqual(tags, {"title", "description", "h1"})
        limited, _ = fake_audit(routes, max_pages=1)
        self.assertEqual(limited["coverage"]["status"], "partial")
        self.assertIn("page_limit", limited["coverage"]["partial_reasons"])
        self.assertEqual(limited["coverage"]["eligible_urls_not_crawled"], 1)

    def test_budget_and_invalid_xml_are_reported(self):
        transport = FakeTransport({HOME: response(200, html("/", "Home"))})
        client = HTTP(Scope(BASE), 0, 1, transport)
        self.assertEqual(client.fetch(HOME, "page").status, 200)
        self.assertEqual(client.fetch(HOME, "page").error, "request_budget_exhausted")
        report, transport = fake_audit({
            BASE + "/index.xml": response(
                200, '<!DOCTYPE xml SYSTEM "https://elsewhere.test/a"><urlset/>', "application/xml"
            ),
        })
        self.assertTrue(any(item["details"].get("error") == "xml_doctype_disallowed"
                            for item in report["findings"]))
        self.assertNotIn(("GET", "https://elsewhere.test/a"), transport.requested)

    def test_host_checks_are_head_only_and_timings_are_labeled(self):
        report, transport = fake_audit({
            ("HEAD", "https://www.example.test/"): response(405),
            ("GET", "https://www.example.test/"): response(301, location=HOME),
        })
        variants = {item["start"]: item for item in report["host_checks"]}
        self.assertEqual(variants["https://www.example.test/"]["method"], "GET")
        self.assertIn(("HEAD", "http://example.test/"), transport.requested)
        self.assertIn("Lighthouse", report["timings"]["exclusions"])
        self.assertEqual(report["performance"]["status"], "not measured: dependencies unavailable")

    def test_checks_comparison_page_and_broken_pdf_with_inbound_evidence(self):
        article = BASE + "/knowledge/compare/zoe-and-d8/"
        pdf = BASE + "/docs/installation.pdf"
        report, transport = fake_audit({
            HOME: response(200, html("/", "Home", links=(
                '<a href="/knowledge/compare/zoe-and-d8/">Compare</a>'
                '<a href="/docs/installation.pdf?utm_source=nav#guide">Installation PDF</a>'
            ))),
            article: response(200, html("/knowledge/compare/zoe-and-d8/", "Compare",
                                        links='<a href="/docs/installation.pdf">Installation PDF</a>')),
            ("HEAD", pdf): response(404, content_type="application/pdf"),
        })
        self.assertIn(("GET", article), transport.requested)
        self.assertEqual(transport.requested.count(("HEAD", pdf)), 1)
        self.assertNotIn(("GET", pdf), transport.requested)
        self.assertIn(("HEAD", pdf, False, False), transport.body_policies)
        self.assertEqual(report["coverage"]["assets"]["status"], "exhaustive")
        self.assertEqual(report["coverage"]["link_observations"]["internal_assets"], 2)
        expected_edges = [{"source": HOME, "target": pdf}, {"source": article, "target": pdf}]
        failure = next(item for item in report["findings"] if item["code"] == "internal_link_failure")
        self.assertEqual(failure["details"]["edges"], expected_edges)
        self.assertEqual(failure["details"]["resource_type"], "asset")
        self.assertEqual(report["assets"][0]["edges"], expected_edges)

    def test_asset_robots_redirect_filters_and_get_fallback_are_safe(self):
        external = "https://elsewhere.test/redirected.pdf"
        redirected = BASE + "/docs/redirected.pdf"
        blocked = BASE + "/docs/closed.pdf"
        fallback = BASE + "/docs/manual"
        report, transport = fake_audit({
            HOME: response(200, html("/", "Home", links=(
                '<a href="/docs/closed.pdf">Blocked PDF</a>'
                '<a href="/docs/redirected.pdf">Redirected PDF</a>'
                '<a href="/docs/manual" download>Download file</a>'
                '<a href="/docs/dynamic.pdf?key=private-value">Query</a>'
                '<a href="/cart/manual.pdf">Action</a>'
                '<a href="https://elsewhere.test/outside.pdf">External</a>'
                '<a href="https://www.example.test/other.pdf">Other site origin</a>'
                '<a href="mailto:test@example.test">Contact</a>'
            ))),
            BASE + "/robots.txt": response(200, (
                f"User-agent: *\nDisallow: /docs/closed.pdf\nSitemap: {BASE}/index.xml"
            ), "text/plain"),
            ("HEAD", redirected): response(302, location=external),
            ("HEAD", fallback): response(405),
            ("GET", fallback): response(200, "synthetic PDF body", content_type="application/pdf"),
        })
        assets = {asset["url"]: asset for asset in report["assets"]}
        self.assertEqual(assets[blocked]["error"], "robots_disallowed")
        self.assertEqual(assets[redirected]["error"], "redirect_target_outside_scope")
        self.assertEqual(assets[fallback]["status"], 200)
        self.assertEqual(assets[fallback]["method"], "GET")
        self.assertIn(("GET", fallback, False, False), transport.body_policies)
        for request_method, requested in transport.requested:
            self.assertNotIn(requested, {external, blocked, BASE + "/cart/manual.pdf",
                                         "https://elsewhere.test/outside.pdf", "https://www.example.test/other.pdf"})
            self.assertNotIn("private-value", requested)
        self.assertNotIn("synthetic PDF body", json.dumps(report))
        self.assertNotIn("private-value", json.dumps(report))
        self.assertEqual(report["coverage"]["assets"]["status"], "partial")
        self.assertEqual(report["coverage"]["assets"]["robots_exclusions"], 1)
        self.assertEqual(report["coverage"]["assets"]["body_reads"], 0)
        counts = report["coverage"]["link_observations"]
        for kind in ("excluded_action", "excluded_query", "external_http", "excluded_other_origin_assets",
                     "ignored_non_http"):
            self.assertEqual(counts[kind], 1)

    def test_asset_target_limit_is_independent_of_page_coverage(self):
        report, transport = fake_audit({
            HOME: response(200, html("/", "Home", links=(
                '<a href="/a.pdf">First</a><a href="/b.pdf">Second</a>'
            ))),
        }, max_pages=1)
        coverage = report["coverage"]["assets"]
        self.assertEqual(coverage["partial_reasons"], ["asset_limit"])
        self.assertEqual(coverage["targets_discovered"], 2)
        self.assertEqual(coverage["targets_unattempted"], 1)
        self.assertEqual(coverage["request_budget"], 2)
        self.assertNotIn(("HEAD", BASE + "/b.pdf"), transport.requested)


class ReportTest(unittest.TestCase):
    def test_output_is_atomic_private_json_and_baseline_is_validated(self):
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary) / "report.json"
            output.write_text("before")
            output.chmod(0o644)
            write_report(output, {"metadata": {"status": "готово"}, "findings": []})
            self.assertEqual(stat.S_IMODE(output.stat().st_mode), 0o600)
            self.assertEqual(load_baseline(output)["metadata"]["status"], "готово")
            self.assertEqual([entry.name for entry in output.parent.iterdir()], ["report.json"])
            output.write_text(json.dumps({"legacy": []}))
            with self.assertRaisesRegex(ValueError, "must be an object"):
                load_baseline(output)

    def test_comparison_identifies_findings_without_inferring_fixes(self):
        def finding(code):
            return {"severity": "medium", "code": code, "urls": [HOME], "details": {}}
        comparison = compare_findings([finding("old"), finding("same")], [finding("new"), finding("same")],
                                      "exhaustive", "partial")
        self.assertEqual(comparison["current_coverage"], "partial")
        self.assertEqual(comparison["previous_findings_not_reobserved"], [finding("old")])
        self.assertEqual(comparison["new_or_changed_findings"], [finding("new")])
        self.assertEqual(comparison["unchanged_finding_count"], 1)


if __name__ == "__main__":
    unittest.main()
