#!/usr/bin/env python3
"""Exercise the built server using a local OTLP receiver; no cloud credentials."""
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
import urllib.error
import urllib.request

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


def fetch(port, path="/health"):
    request = urllib.request.Request(
        f"http://127.0.0.1:{port}{path}",
        headers={"Authorization": "Bearer private-input", "Cookie": "private-input"},
    )
    try:
        with urllib.request.urlopen(request, timeout=1) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code


def exercise(settings, invalid=False):
    # Do not inherit any telemetry settings or load the real checkout's .env.
    env = {k: v for k, v in os.environ.items() if not k.startswith(("OTEL_", "RUST_LOG", "DEPLOYMENT_ENVIRONMENT", "HOST", "PORT"))}
    port = free_port()
    env.update(HOST="127.0.0.1", PORT=str(port), RUST_LOG="info")
    env.update(settings)
    with tempfile.TemporaryDirectory() as cwd:
        process = subprocess.Popen([str(BINARY)], cwd=cwd, env=env,
                                   stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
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
                    except (OSError, urllib.error.URLError):
                        pass
                    time.sleep(0.05)
                else:
                    raise AssertionError("server never became ready")
                assert fetch(port, "/agent?private-input=private-input") == 200
                assert fetch(port, "/private-input") == 404
                # No interval wait: both signals must flush on graceful shutdown.
                process.send_signal(signal.SIGTERM)
                out, err = process.communicate(timeout=20)
                assert process.returncode == 0, err
                logs = [json.loads(line) for line in out.splitlines()]
                requests = [log["fields"] for log in logs if log["fields"].get("message") == "HTTP request completed"]
                assert sorted(row["status"] for row in requests) == [200, 404], requests
                assert {row["route"] for row in requests} == {"/agent", "unmatched"}
            assert "private-input" not in out + err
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
        exercise({"OTEL_EXPORTER_OTLP_ENDPOINT": f"http://127.0.0.1:{receiver.server_port}/otlp",
                  "OTEL_EXPORTER_OTLP_HEADERS": "Authorization=Basic dummy-credential",
                  "DEPLOYMENT_ENVIRONMENT": "staging"})
        assert {path for path, _, _ in RECEIVED} == {"/otlp/v1/logs", "/otlp/v1/metrics"}
        for path, headers, body in RECEIVED:
            lowered = {key.lower(): value for key, value in headers.items()}
            assert lowered["authorization"] == "Basic dummy-credential"
            assert lowered["content-type"] == "application/x-protobuf"
            assert body and body[0] == 10, "expected an OTLP protobuf resource envelope"
            assert b"valorant-randomizer" in body and b"staging" in body
            assert b"private-input" not in body and b"dummy-credential" not in body
            if path.endswith("/metrics"):
                assert b"http.server.requests" in body
                assert b"http.server.request.duration" in body
                assert b"/health" not in body
            else:
                assert b"HTTP request completed" in body
        exercise({"OTEL_EXPORTER_OTLP_ENDPOINT": "https://secret-marker:password@example.com"}, invalid=True)
        exercise({"OTEL_EXPORTER_OTLP_ENDPOINT": f"http://127.0.0.1:{free_port()}/otlp"})
        print("OTLP smoke checks passed: disabled, logs/metrics wire export, auth, privacy, shutdown, invalid config, receiver outage")
    finally:
        receiver.shutdown()
        receiver.server_close()
