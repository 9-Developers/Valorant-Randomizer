# Grafana Cloud observability

The application writes structured JSON logs to stdout and optionally exports
application logs and HTTP request metrics directly to an OTLP endpoint. There is
no public metrics route, extra collector, tracing exporter, database, or volume.

## Grafana Cloud setup

1. Use your existing **Grafana Cloud stack**; no new project is necessary. In the
   Cloud portal, choose **OpenTelemetry → Configure** for that stack.
2. Copy its OTLP base endpoint and generate a stack-scoped access policy token
   with **metrics:write** and **logs:write** only. Restrict its realm to that
   stack. Prefer a separate token for staging so it can be revoked independently.
   The generated `OTEL_EXPORTER_OTLP_HEADERS` value contains the secret, including
   the Basic authorization prefix and encoded instance ID/token. Copy that exact
   value; this is not a Grafana dashboard/service-account API key.
3. Store the secret in your password manager and the staging application's
   Railway service variables. Do not commit it, paste it in chat, put it in
   `public/`, or hardcode it in build configuration. Adding Railway variables may
   trigger deployment, so do this when the staging deployment is authorized.
4. Set the following on the staging service (or in an ignored local `.env`):

   ```dotenv
   OTEL_EXPORTER_OTLP_ENDPOINT=https://<your-stack-otlp-host>/otlp
   OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
   OTEL_EXPORTER_OTLP_HEADERS="Authorization=Basic <generated-encoded-credentials>"
   OTEL_SERVICE_NAME=valorant-randomizer
   DEPLOYMENT_ENVIRONMENT=staging
   ```

   Replace the entire placeholder values with those supplied by your stack.
   Do not append `/v1/metrics` or `/v1/logs`; the SDK appends these paths. In the
   Railway UI enter variable values without shell `export` or surrounding quotes.
   In `.env` or a shell, quote the entire header value if it contains a space.
5. Import `grafana-dashboard.json` through **Dashboards → New → Import**. Select
   your existing Cloud Prometheus/Mimir and Loki data sources when prompted.
   For this stack use `grafanacloud-ninedevelopers-log` for Loki (the alert-state
   history and usage-insights sources are unrelated). Keep Service set to
   `valorant-randomizer` unless you changed `OTEL_SERVICE_NAME`. Environment is a
   regex and starts at `.*` (all); narrow it after verifying the exported value.

Configuration reference:

| Variable | Default | Behavior |
| --- | --- | --- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | unset | Enables both remote signals only when present. HTTPS required; HTTP permitted only for loopback testing. No credentials, query, or fragment in URL. |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/protobuf` | Only this protocol is supported. |
| `OTEL_EXPORTER_OTLP_HEADERS` | unset | Comma-separated `name=value` headers; Grafana supplies the authorization value. No auth needed for a local receiver. |
| `OTEL_SERVICE_NAME` | `valorant-randomizer` | Stable service identity. |
| `DEPLOYMENT_ENVIRONMENT` | `development` | Set `staging` or `production` explicitly; do not depend on a Railway environment name. |
| `RUST_LOG` | `info` | Filters local and exported logs; metrics are independent. `warn` omits successful request logs. |
| `OTEL_METRIC_EXPORT_INTERVAL` | `60000` | SDK metric export interval, milliseconds. Keep the default for Cloud; shorten only for local tests. |

Service and environment values accept 1–64 ASCII letters/digits/dots/underscores/
hyphens. Invalid endpoints, headers, labels, or protocols fail startup without
printing their values. Signal-specific endpoint/header/protocol overrides for
logs and metrics are rejected: use one common destination. When the base endpoint
is unset all remote configuration is ignored and no exporter is created.
`OTEL_RESOURCE_ATTRIBUTES` is intentionally not imported; resources use an
allowlist of service name/version, environment, and a random per-process
`service.instance.id`. The instance distinguishes cumulative streams across
replicas and restarts; no host, client, or user identity is collected.

The shared exporter uses native TLS and the platform's trust configuration,
rather than the previous Rustls client. On OpenSSL-based platforms the build
needs the OpenSSL development libraries, and the runtime needs the matching
libraries and trusted CA certificates for HTTPS export.

## Signals and dashboard

The metrics are cumulative and use explicit histogram buckets:

| OTLP instrument | Grafana/Prometheus name | Unit |
| --- | --- | --- |
| `http.server.requests` | `http_server_requests_total` | requests |
| `http.server.request.duration` | `http_server_request_duration_seconds_bucket`, `_sum`, `_count` | seconds |

Both instruments have only `http.route`, `http.request.method`, and
`http.response.status_code` request attributes. Routes are `/`, `/agent`,
`/weapon`, `/about`, `static`, or `unmatched`. Paths under `/static/` and
`/robots.txt` are labeled `static` even on a miss. Exact URLs in the site's
stable asset catalog (including icons, the web manifest, fonts, and font
notices) are also `static`; other unmatched paths such as unknown files under
`/fonts/` are `unmatched`. Methods `GET`, `POST`, `HEAD`, `PUT`,
`DELETE`, `PATCH`, and `OPTIONS` keep their names; all others collapse to `OTHER`.
Health probes are excluded from request logs and metrics. Duration measures
time to response headers, including handler and middleware processing, excluding
body transfer. Counts include redirects, static assets, rejected methods/forms/body
sizes, and errors. They are not visitor counts.

Completed requests log at INFO, 4xx at WARN, and 5xx at ERROR. The request log
contains route category, method category, status and duration only. No URL/query,
IP, headers, cookies, referrer, user agent, or form data is logged. Request
events use `nine_dev_site::http`; other exported events are limited to
`valorant_randomizer` and its submodules. Update any target-specific `RUST_LOG`
filters to include `nine_dev_site::http` for request logs. Shared exporter
startup/shutdown messages and SDK/HTTP-client diagnostics stay local. Resource
attributes also accompany remote logs. `RUST_LOG=debug` can expose third-party
diagnostics locally and should not be needed routinely.

The dashboard shows traffic by route/status, 5xx rate, aggregate p50/p95/p99
latency, and logs. Metric names above follow Cloud's default suffix conversion;
the unit `s` becomes `_seconds` and the counter gains `_total`. Service name
becomes Prometheus `job` (there is no service namespace in this app). Cloud
normally promotes `deployment.environment.name` to `deployment_environment_name`
on metrics; unpromoted resource attributes remain on `target_info`.

Loki uses `service_name`; other resource attributes are either indexed labels or
structured metadata depending on the stack's promotion configuration. Native
OTLP messages are not the stdout JSON envelope. Expand a log entry to inspect
`deployment_environment_name`; absence from the label picker or message text
does not mean the resource attribute was not sent. The dashboard uses a pipeline
label filter so environment works as either a label or structured metadata,
without a JSON parser or a change to Loki indexing.

Environment starts at `.*`, which also matches a missing attribute. Both log and
metric panels therefore work before environment filtering is narrowed. Enter
`staging`, `development`, or `production` to select an environment. The app sends
`development` unless `DEPLOYMENT_ENVIRONMENT` is explicitly set; Railway's
environment name and `OTEL_RESOURCE_ATTRIBUTES` do not set this value. A strict
`staging` filter hides telemetry sent with the default `development` value.

### Imported dashboard has no data

1. Re-import the updated JSON and overwrite the existing `valorant-randomizer`
   dashboard, selecting the Cloud Metrics source and the application Loki source.
   Reset Environment to `.*` if Grafana retained `staging` in the dashboard URL
   (`var-environment`) or saved variable state. This dashboard fix needs no app
   redeployment.
2. In **Explore**, select the application Loki source and start with:

   ```logql
   {service_name="valorant-randomizer"}
   ```

   Expand an entry and check `deployment_environment_name`. Then try:

   ```logql
   {service_name="valorant-randomizer"} | deployment_environment_name="development"
   ```

   Substitute the value you actually find. If the unfiltered query also returns
   nothing, check the source, time range, and actual `service_name` first. Logs
   from a stdout collection pipeline may have different labels from native OTLP.
3. In **Explore** with the Cloud Metrics source, run:

   ```promql
   http_server_requests_total{job="valorant-randomizer"}
   target_info{job="valorant-randomizer"}
   http_server_request_duration_seconds_count{job="valorant-randomizer"}
   ```

   Inspect labels before adding an exact environment filter. If environment is
   present only on `target_info` because the stack customized promotion, exact
   metric environment filtering needs a join, for example:

   ```promql
   sum by (http_route) (
     rate(http_server_requests_total{job="valorant-randomizer"}[5m])
     * on (job, instance) group_left
       target_info{job="valorant-randomizer",deployment_environment_name="staging"}
   )
   ```

   Keep Environment at `.*` until queries are adapted to that configuration.
4. To label future staging telemetry as staging, set
   `DEPLOYMENT_ENVIRONMENT=staging` in the Railway service and redeploy when
   authorized. Existing telemetry keeps its old value. No instrumentation change
   is required: both exporters already attach the environment resource attribute.
5. Generate requests to `/agent` or `/weapon` (health probes are excluded), wait
   at least two export intervals (about two minutes), and view the last hour.
   Rate panels need two samples within their rate window; expand the window if
   necessary. The 5xx panel shows zero only when request traffic is present, so
   missing ingestion no longer appears as a healthy zero.

## Local and staging verification

Install `opentelemetry-proto` in your Python 3 environment before running the
wire checks (`python3 -m pip install opentelemetry-proto` in a virtual environment).

```sh
cargo fmt --all -- --check
cargo clippy --all-targets --locked -- -D warnings
cargo test --locked --all-targets
cargo build --locked
python3 scripts/check_otlp.py
```

The smoke check fetches the shared checker pinned to `nine_dev_site_lib` 0.12.0.
Pass `--site-lib /path/to/9dev-site-lib` to use that Git object offline.
The checker runs the real binary in a temporary directory with a loopback
receiver. It verifies that counters and histogram counts increase while serving,
then checks the final flush on shutdown. Cases cover asset and fallback labels,
rejected methods and forms, health-probe exclusion, privacy, disabled export,
invalid configuration, and receiver failure. A separate check verifies stdout
severity and which lifecycle events reach OTLP. Neither check loads the
checkout's `.env` or calls Grafana.

When staging is deployed, visit `/agent`, submit a randomizer form, and request
an unknown path. Wait two export intervals (about two minutes). Confirm logs,
request counts including 404, and histogram quantiles in the imported dashboard.
The shared telemetry library tests inject 5xx locally; there is no public
error-triggering endpoint.
Confirm `/health` stays successful with export disabled or an unreachable
receiver. Real Cloud ingestion, credentials, dashboard rendering, and Railway
behavior still require this staging check.

Exports use bounded SDK background queues and a five-second HTTP timeout with
bounded SDK retry attempts. Handlers do not wait for export. Graceful SIGTERM/
Ctrl-C drains HTTP requests and attempts to flush telemetry; SIGKILL can lose it.
There is no durable telemetry buffer: outages, full queues, export errors or
process termination can lose data. This is an initial small-service baseline;
consider Alloy later if delivery guarantees or more services justify it.

References: [Grafana OTLP setup](https://grafana.com/docs/grafana-cloud/send-data/otlp/send-data-otlp/),
[Cloud format mappings](https://grafana.com/docs/grafana-cloud/send-data/otlp/otlp-format-considerations/),
[Rust OTLP exporter](https://docs.rs/opentelemetry-otlp/0.33.1/opentelemetry_otlp/).
