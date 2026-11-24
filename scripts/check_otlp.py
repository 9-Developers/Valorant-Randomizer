#!/usr/bin/env python3
"""Exercise the built server using a local OTLP receiver; no cloud credentials."""

from contextlib import closing
import http.client
import http.server
import json
import os
from pathlib import Path
import signal
import socket
import subprocess
import tempfile
import threading
import time

BINARY = Path(__file__).resolve().parents[1] / "target/debug/valorant-randomizer"
RECEIVED = []


class Receiver(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers["Content-Length"]))
        RECEIVED.append((self.path, dict(self.headers), body))
        self.send_response(200)
        self.send_header("Content-Type", "application/x-protobuf")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, *_):
        pass


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def fetch(port, path="/health", method="GET", body=None):
    connection = http.client.HTTPConnection("127.0.0.1", port, timeout=1)
    with closing(connection):
        connection.request(
            method,
            path,
            body,
            {
                "Authorization": "Bearer private-input",
                "Cookie": "private-input",
                "Content-Type": "application/x-www-form-urlencoded",
            },
        )
        with connection.getresponse() as response:
            return response.status


def exercise(settings, invalid=False):
    # Do not inherit any telemetry settings or load the real checkout's .env.
    env = {
        k: v
        for k, v in os.environ.items()
        if not k.startswith(
            ("OTEL_", "RUST_LOG", "DEPLOYMENT_ENVIRONMENT", "HOST", "PORT")
        )
    }
    port = free_port()
    env.update(
        HOST="127.0.0.1",
        PORT=str(port),
        RUST_LOG="info",
        NO_PROXY="127.0.0.1",
        no_proxy="127.0.0.1",
        OTEL_METRIC_EXPORT_INTERVAL="60000",
        OTEL_BLRP_SCHEDULE_DELAY="60000",
    )
    env.update(settings)
    with tempfile.TemporaryDirectory() as cwd:
        process = subprocess.Popen(
            [str(BINARY)],
            cwd=cwd,
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        try:
            if invalid:
                out, err = process.communicate(timeout=10)
                assert process.returncode != 0
                assert "server configuration failed" in err
            else:
                for _ in range(100):
                    assert process.poll() is None, "server exited before readiness"
                    try:
                        if fetch(port) == 200:
                            break
                    except OSError:
                        pass
                    time.sleep(0.05)
                else:
                    raise AssertionError("server never became ready")
                traffic = [
                    (
                        "GET",
                        "/agent?private-input=private-input",
                        None,
                        "/agent",
                        "GET",
                        200,
                    ),
                    ("POST", "/weapon", "money=private-input", "/weapon", "POST", 422),
                    ("PUT", "/agent", None, "/agent", "PUT", 405),
                    ("GET", "/fonts/mulish-latin.woff2", None, "static", "GET", 200),
                    (
                        "GET",
                        "/fonts/private-input.woff2",
                        None,
                        "unmatched",
                        "GET",
                        404,
                    ),
                    ("GET", "/static/private-input", None, "static", "GET", 404),
                    ("GET", "/robots.txt", None, "static", "GET", 404),
                    ("GET", "/private-input", None, "unmatched", "GET", 404),
                    (
                        "PRIVATE-METHOD",
                        "/private-input",
                        None,
                        "unmatched",
                        "OTHER",
                        404,
                    ),
                ]
                for method, path, body, _, _, status in traffic:
                    assert fetch(port, path, method, body) == status, (method, path)
                # No interval wait: both signals must flush on graceful shutdown.
                process.send_signal(signal.SIGTERM)
                out, err = process.communicate(timeout=20)
                assert process.returncode == 0, err
                logs = [json.loads(line) for line in out.splitlines()]
                requests = [
                    log
                    for log in logs
                    if log["fields"].get("message") == "HTTP request completed"
                ]
                expected = sorted(
                    (route, method, status)
                    for _, _, _, route, method, status in traffic
                )
                observed = []
                for log in requests:
                    fields = log["fields"]
                    observed.append(
                        (fields["route"], fields["method"], fields["status"])
                    )
                    assert log["target"] == "nine_dev_site::http"
                    assert log["level"] == (
                        "WARN" if fields["status"] >= 400 else "INFO"
                    )
                    assert fields["duration_seconds"] >= 0
                assert sorted(observed) == expected, requests
            assert "private-input" not in out + err
            assert "PRIVATE-METHOD" not in out + err
            assert "dummy-credential" not in out + err
            assert "secret-marker" not in out + err
        finally:
            if process.poll() is None:
                process.kill()
                process.communicate()


if __name__ == "__main__":
    receiver = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Receiver)
    worker = threading.Thread(target=receiver.serve_forever, daemon=True)
    worker.start()
    try:
        exercise({})
        assert not RECEIVED, "export should be disabled by default"
        exercise(
            {
                "OTEL_EXPORTER_OTLP_ENDPOINT": f"http://127.0.0.1:{receiver.server_port}/otlp",
                "OTEL_EXPORTER_OTLP_HEADERS": "Authorization=Basic dummy-credential",
                "DEPLOYMENT_ENVIRONMENT": "staging",
            }
        )
        assert {path for path, _, _ in RECEIVED} == {
            "/otlp/v1/logs",
            "/otlp/v1/metrics",
        }
        for _, headers, body in RECEIVED:
            lowered = {key.lower(): value for key, value in headers.items()}
            assert lowered["authorization"] == "Basic dummy-credential"
            assert lowered["content-type"] == "application/x-protobuf"
            assert body and body[0] == 10, "expected an OTLP protobuf resource envelope"
            assert b"valorant-randomizer" in body and b"staging" in body
            assert b"private-input" not in body and b"dummy-credential" not in body
            assert b"PRIVATE-METHOD" not in body and b"/health" not in body
        metrics = b"".join(
            body for path, _, body in RECEIVED if path.endswith("/metrics")
        )
        logs = b"".join(body for path, _, body in RECEIVED if path.endswith("/logs"))
        assert b"http.server.requests" in metrics
        assert b"http.server.request.duration" in metrics
        for label in (b"/agent", b"/weapon", b"static", b"unmatched", b"OTHER"):
            assert label in metrics and label in logs
        assert b"HTTP request completed" in logs
        assert b"listening" in logs, "expected application lifecycle log in OTLP"
        assert b"observability initialized" not in logs, (
            "library startup event is local only"
        )
        exercise(
            {
                "OTEL_EXPORTER_OTLP_ENDPOINT": "https://secret-marker:password@example.com"
            },
            invalid=True,
        )
        exercise(
            {"OTEL_EXPORTER_OTLP_ENDPOINT": f"http://127.0.0.1:{free_port()}/otlp"}
        )
        print(
            "OTLP smoke checks passed: disabled, logs/metrics wire export, auth, privacy, shutdown, invalid config, receiver outage"
        )
    finally:
        receiver.shutdown()
        receiver.server_close()
