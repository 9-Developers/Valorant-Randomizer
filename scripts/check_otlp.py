#!/usr/bin/env python3
"""Check the randomizer's HTTP telemetry and application log contract on loopback."""

import argparse
from contextlib import closing
import http.client
import http.server
import json
import os
from pathlib import Path
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time

from opentelemetry.proto.collector.logs.v1.logs_service_pb2 import (
    ExportLogsServiceRequest,
)

BINARY = Path(__file__).resolve().parents[1] / "target/debug/valorant-randomizer"
# scripts/check_otlp.py from nine_dev_site_lib-v0.12.0.
CHECKER_BLOB = "da577f8b48f426a5c1d45854448b0afa058e3f2d"
LIBRARY_URL = "https://git.9dev.tech/9-Developers/9dev-site-lib.git"


def check_requests(site_lib):
    cases = [
        ("--get", "/agent?private-input=private-input", "/agent", "200"),
        ("--request", "POST", "/weapon", "money=private-input", "/weapon", "422"),
        ("--request", "PUT", "/agent", "", "/agent", "405"),
        ("--get", "/fonts/mulish-latin.woff2", "static", "200"),
        ("--get", "/fonts/private-input.woff2", "unmatched", "404"),
        ("--get", "/static/private-input", "static", "404"),
        ("--get", "/robots.txt", "static", "404"),
        ("--get", "/private-input", "unmatched", "404"),
        ("--request", "PRIVATE-METHOD", "/private-input", "", "unmatched", "404"),
    ]
    with tempfile.TemporaryDirectory() as temp:
        git = ["git", "-C", site_lib or temp]
        if site_lib is None:
            subprocess.run([*git, "init", "--quiet"], check=True)
            subprocess.run(
                [
                    *git,
                    "fetch",
                    "--quiet",
                    "--no-tags",
                    "--depth=1",
                    LIBRARY_URL,
                    CHECKER_BLOB,
                ],
                check=True,
            )
        checker = Path(temp) / "shared_otlp.py"
        with checker.open("wb") as out:
            subprocess.run(
                [*git, "cat-file", "blob", CHECKER_BLOB], stdout=out, check=True
            )
        subprocess.run(
            [
                sys.executable,
                checker,
                "--server",
                BINARY,
                "--service",
                "valorant-randomizer",
                *(arg for case in cases for arg in case),
            ],
            check=True,
        )


# The shared check covers request dimensions and metrics, but not the local
# JSON log format or which application lifecycle events reach the exporter.
class LogReceiver(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers["Content-Length"]))
        if self.path == "/v1/logs":
            self.server.log_batches.append(body)
        self.send_response(200)
        self.send_header("Content-Type", "application/x-protobuf")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, *_):
        pass


def get(port, path):
    with closing(http.client.HTTPConnection("127.0.0.1", port, timeout=1)) as conn:
        conn.request("GET", path)
        with conn.getresponse() as response:
            return response.status


def check_app_logs(receiver_port, cwd):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env = {
        k: v
        for k, v in os.environ.items()
        if not k.startswith(
            ("OTEL_", "RUST_LOG", "DEPLOYMENT_ENVIRONMENT", "HOST", "PORT")
        )
    }
    env.update(
        HOST="127.0.0.1",
        PORT=str(port),
        RUST_LOG="info",
        NO_PROXY="127.0.0.1",
        no_proxy="127.0.0.1",
        OTEL_EXPORTER_OTLP_ENDPOINT=f"http://127.0.0.1:{receiver_port}",
    )
    with subprocess.Popen(
        [BINARY],
        cwd=cwd,
        env=env,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    ) as process:
        try:
            deadline = time.monotonic() + 15
            while time.monotonic() < deadline:
                if process.poll() is not None:
                    raise AssertionError(
                        f"server exited before readiness: {process.stderr.read()}"
                    )
                try:
                    if get(port, "/health") == 200:
                        break
                except OSError:
                    pass
                time.sleep(0.05)
            else:
                raise AssertionError("server never became ready")
            assert get(port, "/agent") == 200
            assert get(port, "/missing") == 404
            process.send_signal(signal.SIGTERM)
            stdout, stderr = process.communicate(timeout=20)
            assert process.returncode == 0, stderr
        finally:
            if process.poll() is None:
                process.kill()
                process.communicate()

    logs = [json.loads(line) for line in stdout.splitlines()]
    assert any(
        row["fields"].get("message") == "observability initialized" for row in logs
    )
    requests = [
        row for row in logs if row["fields"].get("message") == "HTTP request completed"
    ]
    assert [(r["fields"]["status"], r["level"]) for r in requests] == [
        (200, "INFO"),
        (404, "WARN"),
    ]
    assert all(
        r["target"] == "nine_dev_site::http" and r["fields"]["duration_seconds"] >= 0
        for r in requests
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--site-lib",
        type=Path,
        help="read the pinned checker from a local 9dev-site-lib checkout",
    )
    check_requests(parser.parse_args().site_lib)
    with http.server.HTTPServer(("127.0.0.1", 0), LogReceiver) as receiver:
        receiver.log_batches = []
        worker = threading.Thread(target=receiver.serve_forever, daemon=True)
        worker.start()
        try:
            with tempfile.TemporaryDirectory() as cwd:
                check_app_logs(receiver.server_port, cwd)
        finally:
            receiver.shutdown()
            worker.join()
    messages = {
        record.body.string_value
        for body in receiver.log_batches
        for group in ExportLogsServiceRequest.FromString(body).resource_logs
        for scope in group.scope_logs
        for record in scope.log_records
    }
    assert "listening" in messages, "application lifecycle event missing from OTLP"
    assert "observability initialized" not in messages, (
        "library startup event must stay local"
    )
    print(
        "Application log checks passed: request severity, target, duration, and lifecycle filtering"
    )
