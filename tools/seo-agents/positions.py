#!/usr/bin/env python3
"""Read weekly search reports into a local, private JSON snapshot."""

import argparse
from base64 import urlsafe_b64encode
from contextlib import contextmanager
from datetime import date, datetime, time as wall_time, timedelta, timezone
import hashlib
from http.client import HTTPException
import json
import math
import os
from pathlib import Path
import re
import secrets
import stat
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


SCHEMA_VERSION = 1
MOSCOW = ZoneInfo("Europe/Moscow")
PACIFIC = ZoneInfo("America/Los_Angeles")
COUNTRY = "Russia"
YANDEX_REGION = 225
GSC_COUNTRY = "RUS"
GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
GOOGLE_TOKEN_URI = "https://oauth2.googleapis.com/token"
GOOGLE_JWT_GRANT = "urn:ietf:params:oauth:grant-type:jwt-bearer"
GSC_METRICS = ("clicks", "impressions", "ctr", "position")
YWM_FIELDS = {"CLICKS", "IMPRESSIONS", "CTR", "POSITION", "DEMAND"}
METRIKA_FILTER = "ym:s:trafficSource=='organic' AND ym:s:regionCountry IN('225')"
GSC_PAGE_SIZE = 1000
YWM_PAGE_SIZE = 500
MAX_PAGES = 4
MAX_REQUESTS = 100
MAX_RESPONSE_BYTES = 16 * 1024 * 1024
MAX_SNAPSHOT_BYTES = 64 * 1024 * 1024
MAX_ENV_BYTES = 64 * 1024
READ_FLAGS = os.O_RDONLY | os.O_NOFOLLOW
WEBMASTER = "yandex_webmaster"
GOOGLE = "google_search_console"
METRIKA = "yandex_metrika"
YWM_HOST = "api.webmaster.yandex.net"
GSC_HOST = "www.googleapis.com"
OAUTH_HOST = "oauth2.googleapis.com"
METRIKA_HOST = "api-metrika.yandex.net"

ROUTES = {
    (YWM_HOST, "GET"): r"/v4/user(?:/[1-9][0-9]*/hosts/[a-zA-Z0-9.:%-]+)?",
    (YWM_HOST, "POST"): r"/v4/user/[1-9][0-9]*/hosts/[a-zA-Z0-9.:%-]+/query-analytics/list",
    (OAUTH_HOST, "POST"): r"/token",
    (GSC_HOST, "POST"): r"/webmasters/v3/sites/[a-zA-Z0-9._~%!-]+/searchAnalytics/query",
    (METRIKA_HOST, "GET"): r"/(?:management/v1/counter/[1-9][0-9]*(?:/goals)?|stat/v1/data)",
}


class LocalError(Exception):
    """Only raise fixed codes suitable for stderr."""


class SourceError(Exception):
    def __init__(self, state, reason):
        super().__init__(reason)
        self.state = state
        self.reason = reason


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class ApiClient:
    def __init__(self, opener=None, clock=time.monotonic, delay=time.sleep):
        self.opener = opener or build_opener(ProxyHandler({}), NoRedirect())
        self.clock = clock
        self.delay = delay
        self.requests = {}
        self.last_request = None

    def request(self, source, method, host, path, *, token=None, body=None, query=None, form=None):
        route = ROUTES.get((host, method))
        if not route or not re.fullmatch(route, path):
            raise SourceError("error", "blocked_endpoint")
        headers = {"Accept": "application/json"}
        if token:
            if not isinstance(token, str) or not re.fullmatch(r"[!-~]{1,8192}", token):
                raise SourceError("needs_credentials", "invalid_token_format")
            scheme = "Bearer" if host == GSC_HOST else "OAuth"
            headers["Authorization"] = f"{scheme} {token}"
        payload = None
        if body is not None:
            payload = json.dumps(body, separators=(",", ":"), allow_nan=False).encode("utf-8")
            headers["Content-Type"] = "application/json; charset=UTF-8"
        if form is not None:
            payload = urlencode(form).encode("ascii")
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        url = f"https://{host}{path}"
        if query is not None:
            url += "?" + urlencode(query)
        request = Request(url, data=payload, headers=headers, method=method)
        for attempt in range(3):
            count = self.requests.get(source, 0)
            if count >= MAX_REQUESTS:
                raise SourceError("incomplete", "request_limit")
            if self.last_request is not None:
                pause = 1 - (self.clock() - self.last_request)
                if pause > 0:
                    self.delay(pause)
            self.last_request = self.clock()
            self.requests[source] = count + 1
            try:
                with self.opener.open(request, timeout=30) as response:
                    response_body = response.read(MAX_RESPONSE_BYTES + 1)
            except HTTPError as error:
                status = error.code
                retry_after = error.headers.get("Retry-After", "") if error.headers else ""
                error.close()
                if status in (401, 403) or (host == OAUTH_HOST and status == 400):
                    raise SourceError("needs_credentials", f"http_{status}") from None
                if status == 404:
                    raise SourceError("unavailable", "http_404") from None
                retryable = status == 429 or 500 <= status <= 599
                if not retryable or attempt == 2:
                    raise SourceError("error", f"http_{status}") from None
                seconds = int(retry_after) if re.fullmatch(r"[0-9]{1,6}", retry_after) else 0
                self.delay(min(15, max(seconds, 2 ** (attempt + 1))))
                continue
            except (OSError, URLError, HTTPException, ValueError):
                raise SourceError("error", "transport_error") from None
            if len(response_body) > MAX_RESPONSE_BYTES:
                raise SourceError("incomplete", "response_size_limit")
            try:
                result = json.loads(response_body)
            except (ValueError, RecursionError):
                raise SourceError("error", "invalid_json") from None
            if not isinstance(result, dict):
                raise SourceError("error", "unexpected_response")
            return result
        raise AssertionError("request attempts exhausted")


@contextmanager
def private_directory(path):
    descriptor = os.open(path, READ_FLAGS | os.O_DIRECTORY)
    try:
        info = os.fstat(descriptor)
        if info.st_uid != os.geteuid() or stat.S_IMODE(info.st_mode) != 0o700:
            raise LocalError("directory_permissions")
        yield descriptor
    finally:
        os.close(descriptor)


def check_private_file(info):
    if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.geteuid()
            or stat.S_IMODE(info.st_mode) != 0o600 or info.st_nlink != 1):
        raise LocalError("file_permissions")


def read_private(path, limit):
    with private_directory(path.parent) as directory:
        fd = os.open(path.name, READ_FLAGS | os.O_NONBLOCK, dir_fd=directory)
        with os.fdopen(fd, "rb") as stream:
            info = os.fstat(stream.fileno())
            check_private_file(info)
            data = stream.read(limit + 1)
            if len(data) > limit:
                raise LocalError("input_size_limit")
    return data.decode("utf-8"), (info.st_dev, info.st_ino)


def validate_output(directory, name, input_files):
    try:
        info = os.stat(name, dir_fd=directory, follow_symlinks=False)
    except FileNotFoundError:
        return
    check_private_file(info)
    if (info.st_dev, info.st_ino) in input_files:
        raise LocalError("output_matches_input")


def write_snapshot(directory, name, snapshot, input_files):
    temp_name = ".positions-" + secrets.token_hex(16)
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW
    descriptor = os.open(temp_name, flags, 0o600, dir_fd=directory)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as stream:
            os.fchmod(stream.fileno(), 0o600)
            json.dump(snapshot, stream, ensure_ascii=False, allow_nan=False, sort_keys=True, indent=2)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        validate_output(directory, name, input_files)
        os.replace(temp_name, name, src_dir_fd=directory, dst_dir_fd=directory)
    finally:
        try:
            os.unlink(temp_name, dir_fd=directory)
        except FileNotFoundError:
            pass


def parse_env(text):
    values = {}
    for raw_line in text.split("\n"):
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        key, separator, raw_value = line.partition("=")
        key = key.strip()
        if not separator or not re.fullmatch(r"[A-Z][A-Z0-9_]*", key) or key in values:
            raise LocalError("invalid_env_assignment")
        try:
            value = json.loads(raw_value)
        except (ValueError, RecursionError):
            raise LocalError("env_value_must_be_json_string_or_boolean") from None
        if type(value) not in (str, bool):
            raise LocalError("env_value_must_be_json_string_or_boolean")
        values[key] = value
    return values


def env_text(env, key, default=""):
    value = env.get(key, default)
    if not isinstance(value, str) or any(ord(char) < 32 or ord(char) > 126 for char in value):
        raise LocalError("invalid_env_value")
    return value


def env_flag(env, key):
    value = env.get(key, False)
    if value is True or value == "true":
        return True
    if value is False or value == "false":
        return False
    raise LocalError("invalid_confirmation_flag")


def settings(env):
    host = env_text(env, "YWM_HOST_ID", "https:sanremomachines.ru:443")
    property_id = env_text(env, "GSC_PROPERTY", "sc-domain:sanremomachines.ru")
    counter = env_text(env, "METRIKA_COUNTER_ID", "114184245")
    domain = r"[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+"
    if not re.fullmatch(rf"https?:{domain}:[1-9][0-9]{{0,4}}", host):
        raise LocalError("invalid_webmaster_host")
    if not re.fullmatch(rf"(?:sc-domain:{domain}|https?://{domain}(?::[0-9]{{1,5}})?/[^?#]*)", property_id):
        raise LocalError("invalid_google_property")
    if not re.fullmatch(r"[1-9][0-9]{0,18}", counter):
        raise LocalError("invalid_metrika_counter")
    return {
        "host": host, "property": property_id, "counter": counter,
        "webmaster_free": env_flag(env, "YWM_FREE_ACCESS_CONFIRMED"),
        "webmaster_storage": env_flag(env, "YWM_STORAGE_ALLOWED"),
        "webmaster_token": env_text(env, "YANDEX_WEBMASTER_TOKEN"),
        "webmaster_access_denied": env_flag(env, "YWM_ACCESS_DENIED"),
        "metrika_token": env_text(env, "YANDEX_METRIKA_TOKEN"),
        "google_service_account_json": env_text(env, "GSC_SERVICE_ACCOUNT_JSON"),
        "google_oauth": {
            "client_id": env_text(env, "GSC_CLIENT_ID"),
            "client_secret": env_text(env, "GSC_CLIENT_SECRET"),
            "refresh_token": env_text(env, "GSC_REFRESH_TOKEN"),
        },
    }


def parse_date(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        raise ValueError("invalid_date")
    return date.fromisoformat(value)


def completed_week(as_of):
    end = as_of - timedelta(days=as_of.weekday() + 1)
    return end - timedelta(days=6), end


def week_dates(week):
    return [(week[0] + timedelta(days=index)).isoformat() for index in range(7)]


def week_record(week):
    return {"start": week[0].isoformat(), "end": week[1].isoformat()}


def number(value):
    return type(value) in (float, int) and 0 <= value <= 1e15 and math.isfinite(value)


def row_list(response, key, default=None):
    rows = response.get(key, default)
    if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
        raise SourceError("error", "unexpected_response")
    return rows


def positive_id(value):
    return type(value) is int and 0 < value <= 2 ** 63 - 1


def google_rows(response, dimensions):
    result = []
    for row in row_list(response, "rows", default=[]):
        keys = row.get("keys", [])
        if (not isinstance(keys, list) or len(keys) != len(dimensions)
                or not all(isinstance(key, str) and key for key in keys)
                or not all(number(row.get(field)) for field in GSC_METRICS)):
            raise SourceError("error", "unexpected_search_analytics_row")
        result.append({"keys": keys, **{field: row[field] for field in GSC_METRICS}})
    return result


def jwt_segment(value):
    return urlsafe_b64encode(value).rstrip(b"=")


def service_account_form(raw_account, now):
    try:
        account = json.loads(raw_account)
    except (ValueError, RecursionError):
        raise SourceError("needs_credentials", "google_service_account_invalid") from None
    if not isinstance(account, dict) or account.get("type") != "service_account":
        raise SourceError("needs_credentials", "google_service_account_invalid")
    email = account.get("client_email")
    email_pattern = r"[a-z0-9][a-z0-9._-]{0,62}@[a-z0-9][a-z0-9-]{0,62}\.iam\.gserviceaccount\.com"
    if (account.get("token_uri") != GOOGLE_TOKEN_URI or not isinstance(email, str)
            or not re.fullmatch(email_pattern, email)):
        raise SourceError("needs_credentials", "google_service_account_identity_invalid")
    key = account.get("private_key")
    pem_pattern = r"-----BEGIN (PRIVATE KEY|RSA PRIVATE KEY)-----\n[A-Za-z0-9+/=\n]+-----END \1-----\n?"
    if not isinstance(key, str) or len(key) > 8192 or not re.fullmatch(pem_pattern, key):
        raise SourceError("needs_credentials", "google_service_account_key_invalid")

    issued_at = int(now.timestamp())
    header = {"alg": "RS256", "typ": "JWT"}
    claims = {
        "iss": email, "scope": GSC_SCOPE, "aud": GOOGLE_TOKEN_URI,
        "iat": issued_at, "exp": issued_at + 3600,
    }
    unsigned = b".".join(jwt_segment(json.dumps(part, separators=(",", ":")).encode("ascii"))
                         for part in (header, claims))

    try:
        digest_fd, writer = os.pipe()
        try:
            with os.fdopen(writer, "wb") as digest_pipe:
                digest_pipe.write(hashlib.sha256(unsigned).digest())
            # fd 0 is a pipe supplied by subprocess. Neither input appears in argv or on disk.
            signature_result = subprocess.run(
                ["openssl", "pkeyutl", "-sign", "-inkey", "/dev/fd/0",
                 "-pkeyopt", "rsa_padding_mode:pkcs1", "-pkeyopt", "digest:sha256",
                 "-in", f"/dev/fd/{digest_fd}"],
                input=key.encode("ascii"), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                pass_fds=(digest_fd,), env={"PATH": os.defpath}, timeout=10,
            )
        finally:
            os.close(digest_fd)
    except (OSError, subprocess.SubprocessError):
        raise SourceError("error", "google_service_account_signer_unavailable") from None
    if signature_result.returncode or len(signature_result.stdout) < 256:
        raise SourceError("needs_credentials", "google_service_account_rsa_key_invalid")
    assertion = b".".join((unsigned, jwt_segment(signature_result.stdout))).decode("ascii")
    return {"grant_type": GOOGLE_JWT_GRANT, "assertion": assertion}


def collect_google(client, config, week, now, result):
    if config.get("google_disabled_by_owner"):
        raise SourceError("not_enabled", "owner_declined_google_cloud")
    if config["google_service_account_json"]:
        form = service_account_form(config["google_service_account_json"], now)
    elif all(config["google_oauth"].values()):
        form = {**config["google_oauth"], "grant_type": "refresh_token"}
    else:
        raise SourceError("needs_credentials", "google_oauth_missing")
    response = client.request(GOOGLE, "POST", OAUTH_HOST, "/token", form=form)
    token = response.get("access_token")
    token_type = response.get("token_type")
    if not (isinstance(token, str) and token and isinstance(token_type, str)
            and token_type.lower() == "bearer"):
        raise SourceError("needs_credentials", "google_oauth_token_missing")
    # OAuth may omit scope when it is unchanged. The refresh token must be issued for readonly only.
    scope = response.get("scope", GSC_SCOPE)
    if not isinstance(scope, str) or set(scope.split()) != {GSC_SCOPE}:
        raise SourceError("needs_credentials", "google_oauth_readonly_scope_required")

    path = "/webmasters/v3/sites/" + quote(config["property"], safe="") + "/searchAnalytics/query"
    base = {
        "startDate": week[0].isoformat(), "endDate": week[1].isoformat(),
        "type": "web", "dataState": "final",
    }

    def search(dimensions, *, limit, offset=0, filtered=True):
        body = {**base, "dimensions": dimensions, "rowLimit": limit, "startRow": offset}
        if filtered:
            body["dimensionFilterGroups"] = [{"groupType": "and", "filters": [
                {"dimension": "country", "operator": "equals", "expression": GSC_COUNTRY},
            ]}]
        body["aggregationType"] = "auto" if "page" in dimensions else "byProperty"
        response = client.request(GOOGLE, "POST", GSC_HOST, path, token=token, body=body)
        rows = google_rows(response, dimensions)
        if len(rows) > limit:
            raise SourceError("error", "unexpected_search_analytics_row_count")
        return rows

    coverage = search(["date"], limit=7, filtered=False)
    dates = week_dates(week)
    covered = {row["keys"][0] for row in coverage}
    if not covered.issubset(dates) or len(covered) != len(coverage):
        raise SourceError("error", "unexpected_search_analytics_dates")
    total = search([], limit=1)
    data = {
        "coverage": {"final_property_days": sorted(covered), "missing_property_days": sorted(set(dates) - covered)},
        "site_total": {key: value for key, value in total[0].items() if key != "keys"} if total else None,
        "groups": {},
    }
    result["data"] = data
    for dimension in ("query", "page"):
        rows = []
        for page in range(MAX_PAGES):
            next_rows = search([dimension], limit=GSC_PAGE_SIZE, offset=page * GSC_PAGE_SIZE)
            rows.extend(next_rows)
            if len(next_rows) < GSC_PAGE_SIZE:
                break
        else:
            next_rows = search([dimension], limit=1, offset=MAX_PAGES * GSC_PAGE_SIZE)
        truncated = len(rows) == MAX_PAGES * GSC_PAGE_SIZE and bool(next_rows)
        if len({tuple(row["keys"]) for row in rows}) != len(rows):
            raise SourceError("incomplete", "google_unstable_pagination")
        data["groups"][dimension] = {
            "rows": sorted(rows, key=lambda row: row["keys"]), "truncated_by_collector": truncated,
            "service_returns_top_rows_only": True,
        }
    if covered != set(dates) or not total:
        raise SourceError("incomplete", "google_final_coverage_missing")
    if any(group["truncated_by_collector"] for group in data["groups"].values()):
        raise SourceError("incomplete", "google_row_limit_reached")


def yandex_row(row, indicator, dates):
    text = row.get("text_indicator")
    stats = row.get("statistics")
    if (not isinstance(text, dict) or text.get("type") != indicator
            or not isinstance(text.get("value"), str) or not text["value"]
            or not isinstance(stats, list)):
        raise SourceError("error", "unexpected_webmaster_row")
    complementary = row.get("popular_complementary_indicator")
    other_type = "URL" if indicator == "QUERY" else "QUERY"
    other_value = None
    if (isinstance(complementary, dict) and complementary.get("type") == other_type
            and isinstance(complementary.get("value"), str)):
        other_value = complementary["value"]
    daily = {}
    for item in stats:
        if not isinstance(item, dict):
            raise SourceError("error", "unexpected_webmaster_statistic")
        day, field, value = item.get("date"), item.get("field"), item.get("value")
        if not isinstance(day, str) or not isinstance(field, str):
            raise SourceError("error", "unexpected_webmaster_statistic")
        if day not in dates or field not in YWM_FIELDS or value is None:
            continue
        if not number(value) or field in daily.setdefault(day, {}):
            raise SourceError("error", "unexpected_webmaster_statistic")
        daily[day][field] = value
    return {"key": text["value"], "popular_complement": other_value, "daily": daily}


def collect_webmaster(client, config, week, now, result):
    if config.get("webmaster_access_denied"):
        raise SourceError("unavailable", "webmaster_current_read_access_forbidden")
    if not config["webmaster_free"] or not config["webmaster_storage"]:
        raise SourceError("not_enabled", "webmaster_free_and_storage_confirmation_required")
    token = config["webmaster_token"]
    if not token:
        raise SourceError("needs_credentials", "webmaster_token_missing")
    # The monitoring endpoint only returns its own rolling two-week window.
    if week[0] < now.astimezone(MOSCOW).date() - timedelta(days=14):
        raise SourceError("unavailable", "webmaster_week_outside_rolling_window")
    user = client.request(WEBMASTER, "GET", YWM_HOST, "/v4/user", token=token)
    user_id = user.get("user_id")
    if not positive_id(user_id):
        raise SourceError("error", "unexpected_webmaster_user")
    path = f"/v4/user/{user_id}/hosts/" + quote(config["host"], safe="")
    host = client.request(WEBMASTER, "GET", YWM_HOST, path, token=token)
    if host.get("host_id") != config["host"]:
        raise SourceError("error", "unexpected_webmaster_host")
    if host.get("verified") is not True:
        raise SourceError("needs_credentials", "webmaster_host_unverified")
    if host.get("host_data_status") != "OK":
        raise SourceError("unavailable", "webmaster_host_data_unavailable")

    dates = set(week_dates(week))
    data = {"site_total": None, "groups": {},
            "coverage_method": "observed_dates_only", "provider_finalization_reported": False}
    result["data"] = data
    for indicator, group_name in (("QUERY", "query"), ("URL", "page")):
        offset = 0
        count = None
        rows = []
        keys = set()
        observed = set()
        for _ in range(MAX_PAGES):
            body = {
                "offset": offset, "limit": YWM_PAGE_SIZE, "device_type_indicator": "ALL",
                "search_location": "WEB_LOCATION", "text_indicator": indicator,
                "region_ids": [YANDEX_REGION],
            }
            response = client.request(
                WEBMASTER, "POST", YWM_HOST, path + "/query-analytics/list", token=token, body=body,
            )
            next_count = response.get("count")
            batch = row_list(response, "text_indicator_to_statistics")
            if (type(next_count) is not int or next_count < offset + len(batch)
                    or len(batch) > YWM_PAGE_SIZE or (not batch and next_count > offset)):
                raise SourceError("error", "unexpected_webmaster_page")
            if count is not None and count != next_count:
                raise SourceError("incomplete", "webmaster_unstable_pagination")
            count = next_count
            for raw_row in batch:
                row = yandex_row(raw_row, indicator, dates)
                if row["key"] in keys:
                    raise SourceError("incomplete", "webmaster_unstable_pagination")
                keys.add(row["key"])
                if row["daily"]:
                    observed.update(row["daily"])
                    rows.append(row)
            offset += len(batch)
            if offset == count:
                break
        data["groups"][group_name] = {
            "rows": sorted(rows, key=lambda row: row["key"]),
            "service_reported_row_count_rolling_window": count,
            "truncated_by_collector": offset < count,
            "missing_observed_days": sorted(dates - observed),
        }
    if any(group["truncated_by_collector"] for group in data["groups"].values()):
        raise SourceError("incomplete", "webmaster_row_limit_reached")
    if any(group["missing_observed_days"] for group in data["groups"].values()):
        raise SourceError("incomplete", "webmaster_week_coverage_missing")


def collect_metrika(client, config, week, now, result):
    token = config["metrika_token"]
    if not token:
        raise SourceError("needs_credentials", "metrika_token_missing")
    path = "/management/v1/counter/" + config["counter"]
    response = client.request(METRIKA, "GET", METRIKA_HOST, path, token=token)
    counter = response.get("counter")
    if not isinstance(counter, dict) or counter.get("id") != int(config["counter"]):
        raise SourceError("error", "unexpected_metrika_counter")
    counter_timezone = counter.get("time_zone_name")
    if not isinstance(counter_timezone, str):
        raise SourceError("incomplete", "metrika_counter_timezone_missing")
    try:
        ZoneInfo(counter_timezone)
    except (ValueError, ZoneInfoNotFoundError):
        raise SourceError("incomplete", "metrika_counter_timezone_unknown") from None
    result["config"]["counter_timezone"] = counter_timezone
    result["config"]["timezone_mismatch"] = counter_timezone != MOSCOW.key

    response = client.request(
        METRIKA, "GET", METRIKA_HOST, path + "/goals", token=token, query={"useDeleted": "false"},
    )
    goals = []
    for row in row_list(response, "goals"):
        goal_id = row.get("id")
        if not positive_id(goal_id):
            raise SourceError("error", "unexpected_metrika_goal")
        if row.get("status", "Active") == "Active":
            goals.append(goal_id)
    if len(set(goals)) != len(goals):
        raise SourceError("error", "duplicate_metrika_goals")
    goals.sort()
    result["config"]["goal_ids"] = goals
    metrics = ["ym:s:visits", *(f"ym:s:goal{goal}reaches" for goal in goals)]
    if len(metrics) > 20 * (MAX_REQUESTS - 2):
        raise SourceError("incomplete", "metrika_goal_limit")
    data = {
        "organic_visits": None, "goals": [], "goal_catalog_empty": not goals,
        "goal_measurement": "reported_aggregate_reaches",
        "data_lag_seconds": [], "sample_shares": [],
    }
    result["data"] = data
    values = {}
    week_end = datetime.combine(week[1] + timedelta(days=1), wall_time(), tzinfo=MOSCOW)
    for start in range(0, len(metrics), 20):
        batch = metrics[start:start + 20]
        response = client.request(
            METRIKA, "GET", METRIKA_HOST, "/stat/v1/data", token=token,
            query={
                "ids": config["counter"], "date1": week[0].isoformat(), "date2": week[1].isoformat(),
                "metrics": ",".join(batch), "filters": METRIKA_FILTER,
                "accuracy": "full", "timezone": "+03:00", "limit": 1,
            },
        )
        share = response.get("sample_share")
        sampled = response.get("sampled")
        if number(share) and share <= 1:
            data["sample_shares"].append(share)
        if sampled is True or (number(share) and 0 < share < 1):
            raise SourceError("sampled", "metrika_sampled_report")
        # A reported 0% alone doesn't establish that an aggregate is complete.
        if sampled is not False or not number(share) or not 0 <= share <= 1:
            raise SourceError("incomplete", "metrika_sample_state_missing")
        lag = response.get("data_lag")
        if type(lag) is not int or not 0 <= lag <= 365 * 86400:
            raise SourceError("incomplete", "metrika_data_lag_missing")
        data["data_lag_seconds"].append(lag)
        if now - timedelta(seconds=lag) < week_end:
            raise SourceError("incomplete", "metrika_week_not_processed")
        if response.get("contains_sensitive_data") is True:
            raise SourceError("incomplete", "metrika_data_may_be_withheld")
        totals = response.get("totals")
        if not isinstance(totals, list) or len(totals) != len(batch) or not all(number(value) for value in totals):
            raise SourceError("incomplete", "metrika_totals_missing")
        if share == 0:
            raise SourceError("incomplete", "metrika_coverage_missing")
        values.update(zip(batch, totals))
    data["organic_visits"] = values["ym:s:visits"]
    data["goals"] = [{"id": goal, "reaches": values[f"ym:s:goal{goal}reaches"]} for goal in goals]


def source_configs(config):
    return {
        WEBMASTER: {
            "host_id": config["host"], "country": COUNTRY, "region_id": YANDEX_REGION,
            "position_definition": "Средняя позиция кабинета Яндекс Вебмастера, не съём выдачи.",
            "device": "ALL", "search_location": "WEB_LOCATION", "dimensions": ["QUERY", "URL"],
            "timezone": "provider_defined_undocumented", "page_size": YWM_PAGE_SIZE, "max_pages": MAX_PAGES,
        },
        GOOGLE: {
            "property": config["property"], "country": COUNTRY, "country_code": GSC_COUNTRY,
            "search_type": "web", "data_state": "final", "timezone": PACIFIC.key,
            "dimensions": [[], ["date"], ["query"], ["page"]],
            "date_coverage_filter": "none", "page_size": GSC_PAGE_SIZE, "max_pages": MAX_PAGES,
        },
        METRIKA: {
            "counter_id": config["counter"], "country": COUNTRY, "region_id": YANDEX_REGION,
            "traffic": "organic", "filter": METRIKA_FILTER, "timezone": MOSCOW.key,
            "requested_utc_offset": "+03:00", "dimensions": [], "accuracy": "full",
        },
    }


def signature(config):
    payload = json.dumps(config, sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    return hashlib.sha256(payload.encode("ascii")).hexdigest()


def metric_changes(current, prior, fields):
    return {
        field: round(current[field] - prior[field], 12)
        for field in fields if number(current.get(field)) and number(prior.get(field))
    }


def gsc_comparison(current, previous):
    groups = {}
    for key in ("query", "page"):
        old = {tuple(row["keys"]): row for row in previous["groups"][key]["rows"]}
        groups[key] = [
            {"keys": row["keys"], "change": metric_changes(row, old[tuple(row["keys"])], GSC_METRICS)}
            for row in current["groups"][key]["rows"] if tuple(row["keys"]) in old
        ]
    return {
        "site_total_change": metric_changes(current["site_total"], previous["site_total"], GSC_METRICS),
        "groups_matched_only": groups,
    }


def webmaster_comparison(current, previous, week, last_week):
    groups = {}
    day_pairs = list(zip(week_dates(week), week_dates(last_week)))
    for key in ("query", "page"):
        old = {row["key"]: row["daily"] for row in previous["groups"][key]["rows"]}
        rows = []
        for row in current["groups"][key]["rows"]:
            if row["key"] not in old:
                continue
            changes = {}
            for day, old_day in day_pairs:
                change = metric_changes(row["daily"].get(day, {}), old[row["key"]].get(old_day, {}), YWM_FIELDS)
                if change:
                    changes[day] = change
            if changes:
                rows.append({"key": row["key"], "daily_change": changes})
        groups[key] = rows
    return {"groups_matched_by_weekday_only": groups}


def metrika_comparison(current, previous):
    old_reaches = {row["id"]: row["reaches"] for row in previous["goals"]}
    return {
        "organic_visits_change": round(current["organic_visits"] - previous["organic_visits"], 12),
        "goals": [
            {"id": goal["id"], "reaches_change": round(goal["reaches"] - old_reaches[goal["id"]], 12)}
            for goal in current["goals"]
        ],
    }


def compare(name, current, previous, week):
    if previous is None:
        return {"state": "no_previous_snapshot"}
    if not isinstance(previous, dict) or previous.get("schema_version") != SCHEMA_VERSION:
        return {"state": "previous_snapshot_incompatible"}
    last_week = tuple(day - timedelta(days=7) for day in week)
    if previous.get("week") != week_record(last_week):
        return {"state": "previous_week_mismatch"}
    prior_sources = previous.get("sources")
    prior = prior_sources.get(name) if isinstance(prior_sources, dict) else None
    if not isinstance(prior, dict):
        return {"state": "previous_source_missing"}
    if current["state"] != "ok" or prior.get("state") != "ok":
        return {"state": "source_incomplete"}
    if prior.get("config_signature") != current["config_signature"] or prior.get("config") != current["config"]:
        return {"state": "source_config_mismatch"}
    try:
        if name == GOOGLE:
            changes = gsc_comparison(current["data"], prior["data"])
        elif name == WEBMASTER:
            changes = webmaster_comparison(current["data"], prior["data"], week, last_week)
        else:
            changes = metrika_comparison(current["data"], prior["data"])
    except (AttributeError, KeyError, TypeError, ValueError, OverflowError):
        return {"state": "previous_snapshot_incompatible"}
    return {"state": "compared", "previous_week": week_record(last_week), "changes": changes}


def build_snapshot(config, as_of, previous, client, now):
    week = completed_week(as_of)
    sources = {}
    configs = source_configs(config)
    for name, collector in ((WEBMASTER, collect_webmaster), (GOOGLE, collect_google), (METRIKA, collect_metrika)):
        source_config = configs[name]
        result = {"state": "ok", "reason": None, "config": source_config, "data": None}
        try:
            collector(client, config, week, now, result)
        except SourceError as error:
            result["state"] = error.state
            result["reason"] = error.reason
        result["requests"] = client.requests.get(name, 0)
        result["config_signature"] = signature(source_config)
        result["comparison"] = compare(name, result, previous, week)
        sources[name] = result
    return {"schema_version": SCHEMA_VERSION, "as_of": as_of.isoformat(), "week": week_record(week),
            "sources": sources}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--env", type=Path, required=True, help="0600 JSON-quoted env file in a 0700 directory")
    parser.add_argument("--output", type=Path, required=True, help="private snapshot path in a 0700 directory")
    parser.add_argument("--as-of", help="calendar cutoff YYYY-MM-DD, excluding the cutoff day")
    parser.add_argument("--previous", type=Path, help="optional previous private snapshot")
    parser.add_argument("--disable-google", action="store_true", help="owner excluded Google API setup")
    args = parser.parse_args()
    try:
        text, env_file = read_private(args.env, MAX_ENV_BYTES)
        config = settings(parse_env(text))
        config["google_disabled_by_owner"] = args.disable_google
        input_files = {env_file}
        previous = None
        if args.previous is not None:
            text, previous_file = read_private(args.previous, MAX_SNAPSHOT_BYTES)
            input_files.add(previous_file)
            previous = json.loads(text)
            if not isinstance(previous, dict):
                raise LocalError("invalid_previous_snapshot")
        now = datetime.now(timezone.utc)
        common_today = min(now.astimezone(MOSCOW).date(), now.astimezone(PACIFIC).date())
        as_of = parse_date(args.as_of) if args.as_of is not None else common_today
        if as_of > common_today:
            raise LocalError("as_of_is_in_the_future")
        with private_directory(args.output.parent) as directory:
            validate_output(directory, args.output.name, input_files)
            snapshot = build_snapshot(config, as_of, previous, ApiClient(), now)
            write_snapshot(directory, args.output.name, snapshot, input_files)
    except LocalError as error:
        print(f"positions {error}", file=sys.stderr)
        return 2
    except (OSError, ValueError, OverflowError, RecursionError):
        print("positions invalid_input_or_local_io", file=sys.stderr)
        return 2
    for name, source in snapshot["sources"].items():
        print(f"{name} {source['state']} {source['requests']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
