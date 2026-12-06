"""Offline tests for the weekly analytics snapshot."""

from base64 import urlsafe_b64decode
from collections import Counter
from datetime import date, datetime, timezone
from email.message import Message
from io import BytesIO
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError

import positions as p


NOW = datetime(2026, 12, 5, 12, tzinfo=timezone.utc)
AS_OF = NOW.date()
WEEK = p.completed_week(AS_OF)
VALID_GOOGLE = {"GSC_CLIENT_ID": "fake-id", "GSC_CLIENT_SECRET": "fake-secret", "GSC_REFRESH_TOKEN": "fake-refresh"}


def google_row(*keys, clicks=2):
    return {"keys": list(keys), "clicks": clicks, "impressions": 20, "ctr": clicks / 20, "position": 3.5}


class FakeClient:
    def __init__(self, handler):
        self.handler = handler
        self.requests = Counter()
        self.calls = []

    def request(self, source, method, host, path, **kwargs):
        self.requests[source] += 1
        self.calls.append((source, method, host, path, kwargs))
        return self.handler(source, method, host, path, kwargs)


class CalendarAndEnvTests(unittest.TestCase):
    def test_owner_disabled_google_and_denied_webmaster_make_no_requests(self):
        client = FakeClient(lambda *args: self.fail("disabled source made an HTTP request"))
        config = p.settings({**VALID_GOOGLE, "YANDEX_WEBMASTER_TOKEN": "synthetic-token",
                             "YWM_ACCESS_DENIED": True, "YWM_FREE_ACCESS_CONFIRMED": True,
                             "YWM_STORAGE_ALLOWED": True})
        config["google_disabled_by_owner"] = True
        snapshot = p.build_snapshot(config, AS_OF, None, client, NOW)
        self.assertEqual(client.calls, [])
        self.assertEqual(snapshot["sources"][p.GOOGLE]["state"], "not_enabled")
        self.assertEqual(snapshot["sources"][p.WEBMASTER]["state"], "unavailable")

    def test_sunday_is_incomplete_and_monday_uses_newly_completed_week(self):
        for as_of in (date(2026, 11, 30), date(2026, 12, 5), date(2026, 12, 6)):
            self.assertEqual(p.completed_week(as_of), (date(2026, 11, 23), date(2026, 11, 29)))
        self.assertEqual(p.completed_week(date(2026, 12, 7)), (date(2026, 11, 30), date(2026, 12, 6)))

    def test_literal_env_uses_no_shell_expansion(self):
        with tempfile.TemporaryDirectory() as work:
            marker = Path(work) / "must-not-exist"
            expression = f"$(touch {marker})"
            values = p.parse_env(f'# comment\nTOKEN={json.dumps(expression)}\nENABLED=true\n')
            self.assertEqual(values, {"TOKEN": expression, "ENABLED": True})
            self.assertFalse(marker.exists())
        for text in ("TOKEN=unsafe", 'A="a"\nA="b"', "TOKEN=null", "export TOKEN=\"value\""):
            with self.subTest(text=text), self.assertRaises(p.LocalError):
                p.parse_env(text)

    def test_unconfirmed_webmaster_has_no_calls_even_when_env_contains_token(self):
        for free, storage in ((False, False), (True, False), (False, True)):
            client = FakeClient(lambda *args: self.fail("credentials were used unexpectedly"))
            snapshot = p.build_snapshot(p.settings({
                "YANDEX_WEBMASTER_TOKEN": "synthetic-token",
                "YWM_FREE_ACCESS_CONFIRMED": free, "YWM_STORAGE_ALLOWED": storage,
            }), AS_OF, None, client, NOW)
            self.assertEqual(client.calls, [])
            self.assertEqual(snapshot["sources"][p.WEBMASTER]["state"], "not_enabled")
            self.assertEqual(snapshot["sources"][p.GOOGLE]["state"], "needs_credentials")
            self.assertEqual(snapshot["sources"][p.METRIKA]["state"], "needs_credentials")

    def test_cli_writes_private_snapshot_and_only_source_statuses(self):
        with tempfile.TemporaryDirectory() as work:
            env = Path(work) / "secrets.env"
            env.write_text("# Empty test configuration\n", encoding="utf-8")
            env.chmod(0o600)
            output = Path(work) / "snapshot.json"
            cmd = [sys.executable, str(Path(p.__file__)), "--env", str(env), "--output", str(output)]
            run = subprocess.run(cmd, check=True, capture_output=True, text=True)
            self.assertEqual(run.stdout.splitlines(), [
                "yandex_webmaster not_enabled 0", "google_search_console needs_credentials 0",
                "yandex_metrika needs_credentials 0",
            ])
            self.assertEqual(run.stderr, "")
            self.assertEqual(stat.S_IMODE(output.stat().st_mode), 0o600)
            self.assertEqual(json.loads(output.read_text())["schema_version"], 1)
            open_path = Path(work) / "open"
            open_path.mkdir(mode=0o755)
            open_path.chmod(0o755)  # Explicitly unsafe even under the deploy user's umask 077.
            failed = subprocess.run(cmd + ["--output", str(open_path / "snapshot.json")],
                                    capture_output=True, text=True)
            self.assertEqual(failed.returncode, 2)
            self.assertFalse((open_path / "snapshot.json").exists())
            env.chmod(0o644)
            failed = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(failed.returncode, 2)
            self.assertEqual(failed.stdout, "")

    def test_output_may_not_alias_env_or_replace_symlink(self):
        with tempfile.TemporaryDirectory() as work:
            original = Path(work) / "env"
            original.touch(mode=0o600)
            symlink = Path(work) / "out"
            symlink.symlink_to(original)
            _, identity = p.read_private(original, 100)
            with p.private_directory(Path(work)) as directory:
                with self.assertRaisesRegex(p.LocalError, "output_matches_input"):
                    p.validate_output(directory, "env", {identity})
                with self.assertRaisesRegex(p.LocalError, "file_permissions"):
                    p.validate_output(directory, "out", {identity})
            with self.assertRaises(OSError):
                p.read_private(symlink, 100)


class GoogleTests(unittest.TestCase):
    def google_handler(self, missing_day=False, extra_page_row=False, clicks=2):
        def answer(source, method, host, path, args):
            self.assertEqual(source, p.GOOGLE)
            self.assertEqual(method, "POST")
            if host == p.OAUTH_HOST:
                self.assertEqual(args["form"]["grant_type"], "refresh_token")
                return {"access_token": "fake-access", "token_type": "Bearer", "scope": p.GSC_SCOPE}
            self.assertEqual(host, p.GSC_HOST)
            self.assertEqual(path, "/webmasters/v3/sites/sc-domain%3Asanremomachines.ru/searchAnalytics/query")
            body = args["body"]
            self.assertEqual(args["token"], "fake-access")
            self.assertEqual(body["dataState"], "final")
            self.assertEqual(body["type"], "web")
            dimensions = body["dimensions"]
            if dimensions == ["date"]:
                self.assertNotIn("dimensionFilterGroups", body)
                start = p.parse_date(body["startDate"])
                end = p.parse_date(body["endDate"])
                days = p.week_dates((start, end))
                return {"rows": [google_row(day) for day in days[:6 if missing_day else 7]]}
            self.assertEqual(body["dimensionFilterGroups"][0]["filters"], [
                {"dimension": "country", "operator": "equals", "expression": "RUS"},
            ])
            if not dimensions:
                return {"rows": [google_row(clicks=clicks)]}
            offset = body["startRow"]
            if dimensions == ["query"]:
                self.assertEqual(body["aggregationType"], "byProperty")
                return {"rows": [google_row("coffee machine", clicks=clicks + 1)]}
            self.assertEqual(body["aggregationType"], "auto")
            if offset < 4:
                return {"rows": [google_row(f"https://example.test/{i}") for i in range(offset, offset + 2)]}
            self.assertEqual(body["rowLimit"], 1)
            return {"rows": [google_row("https://example.test/4")] if extra_page_row else []}
        return answer

    def snapshot(self, previous=None, as_of=AS_OF, **kwargs):
        client = FakeClient(self.google_handler(**kwargs))
        with patch.object(p, "GSC_PAGE_SIZE", 2), patch.object(p, "MAX_PAGES", 2):
            snapshot = p.build_snapshot(p.settings(VALID_GOOGLE), as_of, previous, client, NOW)
        return snapshot

    def test_exact_pagination_limit_is_not_truncation_and_total_is_service_native(self):
        source = self.snapshot()["sources"][p.GOOGLE]
        self.assertEqual(source["state"], "ok")
        self.assertEqual(source["requests"], 7)
        self.assertIs(source["data"]["groups"]["page"]["truncated_by_collector"], False)
        self.assertIs(source["data"]["groups"]["page"]["service_returns_top_rows_only"], True)
        self.assertEqual(source["data"]["site_total"]["clicks"], 2)
        self.assertEqual(source["comparison"]["state"], "no_previous_snapshot")

    def test_actual_truncation_and_missing_final_day_stay_incomplete(self):
        truncated = self.snapshot(extra_page_row=True)["sources"][p.GOOGLE]
        self.assertTrue(truncated["data"]["groups"]["page"]["truncated_by_collector"])
        self.assertEqual(truncated["state"], "incomplete")
        missing = self.snapshot(missing_day=True)["sources"][p.GOOGLE]
        self.assertEqual(missing["state"], "incomplete")
        self.assertEqual(missing["data"]["coverage"]["missing_property_days"], ["2026-11-29"])

    def test_previous_week_matches_signature_and_incomplete_is_not_a_comparison(self):
        previous = self.snapshot(as_of=date(2026, 11, 28))
        comparable = self.snapshot(previous=previous, clicks=7)["sources"][p.GOOGLE]["comparison"]
        self.assertEqual(comparable["state"], "compared")
        self.assertEqual(comparable["changes"]["site_total_change"]["clicks"], 5)
        self.assertEqual(comparable["changes"]["groups_matched_only"]["query"][0]["change"]["clicks"], 5)
        incomplete = self.snapshot(previous=previous, missing_day=True)["sources"][p.GOOGLE]["comparison"]
        self.assertEqual(incomplete["state"], "source_incomplete")
        previous["sources"][p.GOOGLE]["config"]["timezone"] = "Europe/Moscow"
        mismatch = self.snapshot(previous=previous)["sources"][p.GOOGLE]["comparison"]
        self.assertEqual(mismatch["state"], "source_config_mismatch")

    def test_oauth_unexpected_scope_does_not_send_search_request(self):
        client = FakeClient(lambda *args: {
            "access_token": "fake-access", "token_type": "Bearer",
            "scope": "https://www.googleapis.com/auth/webmasters",
        })
        result = p.build_snapshot(p.settings(VALID_GOOGLE), AS_OF, None, client, NOW)["sources"][p.GOOGLE]
        self.assertEqual(result["requests"], 1)
        self.assertEqual(result["state"], "needs_credentials")
        self.assertNotIn("fake-access", json.dumps(result))


class GoogleServiceAccountTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rsa_key = subprocess.run(
            ["openssl", "genpkey", "-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:2048"],
            check=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=20,
        ).stdout

    def account_env(self, **overrides):
        config = {
            "type": "service_account",
            "client_email": "seo-reader@synthetic-project.iam.gserviceaccount.com",
            "token_uri": p.GOOGLE_TOKEN_URI,
            "private_key": self.rsa_key.decode("ascii"),
            **overrides,
        }
        account = json.dumps(config, separators=(",", ":"))
        return p.parse_env(f"GSC_SERVICE_ACCOUNT_JSON={json.dumps(account)}\n")

    def test_scoped_jwt_is_valid_and_service_credentials_are_not_in_snapshot(self):
        env = self.account_env(sub="unexpected@example.test")
        assertions = []

        def answer(source, method, host, path, args):
            self.assertEqual(source, p.GOOGLE)
            self.assertEqual(method, "POST")
            if host == p.OAUTH_HOST:
                self.assertEqual(path, "/token")
                self.assertEqual(args["form"]["grant_type"], p.GOOGLE_JWT_GRANT)
                self.assertEqual(set(args["form"]), {"grant_type", "assertion"})
                assertions.append(args["form"]["assertion"])
                return {"access_token": "fake-access", "token_type": "Bearer"}
            body = args["body"]
            if body["dimensions"] == ["date"]:
                return {"rows": [google_row(day) for day in p.week_dates(WEEK)]}
            if body["dimensions"]:
                return {"rows": []}
            return {"rows": [google_row()]}

        client = FakeClient(answer)
        snapshot = p.build_snapshot(p.settings({**VALID_GOOGLE, **env}), AS_OF, None, client, NOW)
        self.assertEqual(snapshot["sources"][p.GOOGLE]["state"], "ok")
        self.assertEqual(len(assertions), 1)
        header, claims, signature = assertions[0].split(".")
        self.assertEqual(json.loads(urlsafe_b64decode(header + "===")), {"alg": "RS256", "typ": "JWT"})
        issued = int(NOW.timestamp())
        self.assertEqual(json.loads(urlsafe_b64decode(claims + "===")), {
            "iss": "seo-reader@synthetic-project.iam.gserviceaccount.com",
            "scope": p.GSC_SCOPE, "aud": p.GOOGLE_TOKEN_URI,
            "iat": issued, "exp": issued + 3600,
        })
        self.verify_signature((header + "." + claims).encode("ascii"), urlsafe_b64decode(signature + "==="))
        content = json.dumps(snapshot)
        for value in (assertions[0], "BEGIN PRIVATE KEY", "fake-access", "gserviceaccount.com"):
            self.assertNotIn(value, content)

    def verify_signature(self, unsigned, signature):
        public_key = subprocess.run(
            ["openssl", "pkey", "-pubout"], input=self.rsa_key, check=True, stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, timeout=10,
        ).stdout
        public_fd, public_writer = os.pipe()
        signature_fd, signature_writer = os.pipe()
        try:
            with os.fdopen(public_writer, "wb") as stream:
                stream.write(public_key)
            with os.fdopen(signature_writer, "wb") as stream:
                stream.write(signature)
            verification = subprocess.run(
                ["openssl", "dgst", "-sha256", "-verify", f"/dev/fd/{public_fd}",
                 "-signature", f"/dev/fd/{signature_fd}"],
                input=unsigned, pass_fds=(public_fd, signature_fd), capture_output=True, timeout=10,
            )
        finally:
            os.close(public_fd)
            os.close(signature_fd)
        self.assertEqual(verification.returncode, 0)

    def test_rejects_untrusted_identity_and_non_rsa_key_before_http(self):
        ec_key = subprocess.run(
            ["openssl", "genpkey", "-algorithm", "EC", "-pkeyopt", "ec_paramgen_curve:prime256v1"],
            check=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=10,
        ).stdout.decode("ascii")
        cases = [
            {"type": "authorized_user"},
            {"token_uri": "https://oauth2.googleapis.com.attacker.test/token"},
            {"client_email": "account@untrusted.test"},
            {"private_key": ec_key},
        ]
        for overrides in cases:
            with self.subTest(field=next(iter(overrides))):
                client = FakeClient(lambda *args: self.fail("unexpected token exchange"))
                config = p.settings({**VALID_GOOGLE, **self.account_env(**overrides)})
                snapshot = p.build_snapshot(config, AS_OF, None, client, NOW)
                self.assertEqual(snapshot["sources"][p.GOOGLE]["state"], "needs_credentials")
                self.assertEqual(snapshot["sources"][p.GOOGLE]["requests"], 0)


class WebmasterTests(unittest.TestCase):
    env = {"YANDEX_WEBMASTER_TOKEN": "fake", "YWM_FREE_ACCESS_CONFIRMED": True, "YWM_STORAGE_ALLOWED": True}

    def test_documented_response_pagination_and_week_filter(self):
        def answer(source, method, host, path, args):
            self.assertEqual(source, p.WEBMASTER)
            self.assertEqual(host, p.YWM_HOST)
            if path == "/v4/user":
                return {"user_id": 88}
            if method == "GET":
                self.assertEqual(path, "/v4/user/88/hosts/https%3Asanremomachines.ru%3A443")
                return {"host_id": "https:sanremomachines.ru:443", "verified": True, "host_data_status": "OK"}
            body = args["body"]
            self.assertEqual(body["region_ids"], [225])
            self.assertEqual(body["search_location"], "WEB_LOCATION")
            indicator = body["text_indicator"]
            complement = "URL" if indicator == "QUERY" else "QUERY"
            statistics = [{"date": day, "field": "POSITION", "value": 4.25} for day in p.week_dates(WEEK)]
            statistics.append({"date": "2026-12-01", "field": "POSITION", "value": 8})
            return {
                "count": 2, "text_indicator_to_statistics": [{
                    "text_indicator": {"type": indicator, "value": f"key-{body['offset']}"},
                    "popular_complementary_indicator": {"type": complement, "value": "complement"},
                    "statistics": statistics,
                }],
            }

        client = FakeClient(answer)
        with patch.object(p, "YWM_PAGE_SIZE", 1):
            result = p.build_snapshot(p.settings(self.env), AS_OF, None, client, NOW)["sources"][p.WEBMASTER]
        self.assertEqual(result["state"], "ok")
        self.assertEqual(result["requests"], 6)
        self.assertIsNone(result["data"]["site_total"])
        self.assertNotIn("2026-12-01", json.dumps(result["data"]))
        self.assertTrue(all(row["popular_complement"] == "complement"
                            for row in result["data"]["groups"]["query"]["rows"]))

    def test_old_window_never_calls_webmaster(self):
        client = FakeClient(lambda *args: self.fail("old window caused a request"))
        result = p.build_snapshot(p.settings(self.env), date(2026, 11, 23), None, client, NOW)["sources"][p.WEBMASTER]
        self.assertEqual(result["state"], "unavailable")
        self.assertEqual(result["requests"], 0)


class MetrikaTests(unittest.TestCase):
    def snapshot(self, overrides=None, goals=(), counter_timezone="Europe/Moscow"):
        def answer(source, method, host, path, args):
            self.assertEqual(source, p.METRIKA)
            self.assertEqual(host, p.METRIKA_HOST)
            self.assertEqual(method, "GET")
            if path.endswith("/goals"):
                self.assertEqual(args["query"], {"useDeleted": "false"})
                return {"goals": list(goals)}
            if path.startswith("/management"):
                return {"counter": {"id": 114184245, "time_zone_name": counter_timezone}}
            self.assertEqual(path, "/stat/v1/data")
            query = args["query"]
            self.assertNotIn("dimensions", query)
            self.assertEqual(query["timezone"], "+03:00")
            self.assertEqual(query["accuracy"], "full")
            self.assertIn("ym:s:regionCountry IN('225')", query["filters"])
            self.assertIn("ym:s:trafficSource=='organic'", query["filters"])
            metrics = query["metrics"].split(",")
            self.assertTrue(all(metric == "ym:s:visits" or metric.endswith("reaches") for metric in metrics))
            return {
                "sampled": False, "sample_share": 1, "data_lag": 45,
                "totals": [8 if metric == "ym:s:visits" else 0 for metric in metrics],
                **(overrides or {}),
            }
        client = FakeClient(answer)
        result = p.build_snapshot(p.settings({"YANDEX_METRIKA_TOKEN": "fake"}), AS_OF, None, client, NOW)
        return result["sources"][p.METRIKA], client

    def test_service_aggregate_unsampled_zero_goal_and_counter_timezone_mismatch(self):
        goals = [
            {"id": 23, "status": "Active", "name": "Private test name"},
            {"id": 24, "status": "Deleted"},
        ]
        result, calls = self.snapshot(goals=goals, counter_timezone="Asia/Yekaterinburg")
        self.assertEqual(result["state"], "ok")
        self.assertIs(result["config"]["timezone_mismatch"], True)
        self.assertEqual(result["data"]["organic_visits"], 8)
        self.assertEqual(result["data"]["goals"], [{"id": 23, "reaches": 0}])
        self.assertEqual(calls.calls[-1][-1]["query"]["metrics"], "ym:s:visits,ym:s:goal23reaches")
        self.assertNotIn("Private test name", json.dumps(result))

    def test_sampled_missing_and_delayed_data_are_not_zero(self):
        cases = [
            ({"sampled": True, "sample_share": 0.1}, "sampled"),
            ({"totals": None}, "incomplete"),
            ({"data_lag": 7 * 86400}, "incomplete"),
            ({"contains_sensitive_data": True}, "incomplete"),
        ]
        for overrides, state in cases:
            with self.subTest(overrides=overrides):
                result, _ = self.snapshot(overrides=overrides)
                self.assertEqual(result["state"], state)
                self.assertIsNone(result["data"]["organic_visits"])


class TransportTests(unittest.TestCase):
    class FixedResponses:
        def __init__(self, statuses):
            self.responses = iter(statuses)
            self.calls = []

        def open(self, request, timeout):
            self.calls.append((request, timeout))
            status = next(self.responses)
            if status == 200:
                return BytesIO(b'{"ok": true}')
            if status == 0:
                raise URLError("synthetic transport error")
            headers = Message()
            headers["Retry-After"] = "99999"
            headers["Location"] = "https://not-allowed.test/credential"
            raise HTTPError(request.full_url, status, "private response", headers, BytesIO(b"private body"))

    def transport(self, statuses):
        state = {"now": 0, "delays": []}

        def delay(seconds):
            state["now"] += seconds
            state["delays"].append(seconds)

        opener = self.FixedResponses(statuses)
        return p.ApiClient(opener, clock=lambda: state["now"], delay=delay), opener, state

    def test_retries_only_429_and_server_errors_with_bounded_delays(self):
        client, opener, state = self.transport((429, 503, 200))
        result = client.request(p.WEBMASTER, "GET", p.YWM_HOST, "/v4/user", token="fake")
        self.assertEqual(result, {"ok": True})
        self.assertEqual(client.requests[p.WEBMASTER], 3)
        self.assertEqual(state["delays"], [15, 15])
        self.assertTrue(all(timeout == 30 for _, timeout in opener.calls))

    def test_errors_are_sanitized_and_non_retryable(self):
        for status, expected_state in ((401, "needs_credentials"), (403, "needs_credentials"),
                                       (307, "error"), (0, "error")):
            with self.subTest(status=status):
                client, opener, _ = self.transport((status,))
                with self.assertRaises(p.SourceError) as raised:
                    client.request(p.WEBMASTER, "GET", p.YWM_HOST, "/v4/user", token="fake")
                self.assertEqual(raised.exception.state, expected_state)
                self.assertNotIn("private", str(raised.exception))
                self.assertEqual(len(opener.calls), 1)
        self.assertIsNone(p.NoRedirect().redirect_request(None, None, 307, "message", {}, "https://else.test"))

    def test_sequential_requests_rate_limit_and_endpoint_allowlist(self):
        client, opener, state = self.transport((200, 200))
        for _ in range(2):
            client.request(p.WEBMASTER, "GET", p.YWM_HOST, "/v4/user", token="fake")
        self.assertEqual(state["delays"], [1])
        for method, host, path in (
            ("GET", "untrusted.test", "/v4/user"),
            ("PATCH", p.METRIKA_HOST, "/management/v1/counter/123/goals"),
            ("POST", p.GSC_HOST, "/webmasters/v3/sites/a/urlInspection/index:inspect"),
        ):
            with self.subTest(path=path), self.assertRaisesRegex(p.SourceError, "blocked_endpoint"):
                client.request(p.WEBMASTER, method, host, path, token="fake")
        self.assertEqual(len(opener.calls), 2)
        client.requests[p.WEBMASTER] = p.MAX_REQUESTS
        with self.assertRaisesRegex(p.SourceError, "request_limit"):
            client.request(p.WEBMASTER, "GET", p.YWM_HOST, "/v4/user", token="fake")
        self.assertEqual(len(opener.calls), 2)


if __name__ == "__main__":
    unittest.main()
