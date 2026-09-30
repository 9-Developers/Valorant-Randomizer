# AGENTS.md — limpdick.io / valorant-randomizer

## Stack

- Rust 2024, pinned to Rust 1.99.1 by `rust-toolchain.toml`.
- Axum HTTP server with Askama HTML templates and vendored HTMX.
- Tailwind CSS with Catppuccin themes; `build.rs` invokes the standalone CLI.
- Static typed game catalogs; no database or required runtime environment.
- Public assets and templates embedded into the `valorant-randomizer` executable.
- Forgejo Actions on FreeBSD runners and Railway deployment using Railpack.

The architecture follows the Rust version of `../ixirsii.tech`, without its
database, authentication, or blog-specific features. There is no Next.js,
React, TypeScript, Bun, or Vercel runtime.

## Commands

| Command | Purpose |
| --- | --- |
| `cargo run --locked` | Build and start the local server |
| `cargo build --release --locked` | Build the standalone production executable |
| `cargo fmt --all` | Format Rust source |
| `cargo fmt --all -- --check` | Check formatting |
| `cargo clippy --all-targets --locked -- -D warnings` | Lint all targets |
| `cargo test --locked` | Run the Rust tests |

Run formatting, Clippy, and tests before every commit. Commit `Cargo.lock`.
The build embeds public assets, so changes to assets or templates require a
rebuild. Install standalone Tailwind CSS CLI 4.3.4 as `tailwindcss` on `PATH`
before building locally. No JavaScript package installation is needed.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | Listen address |
| `PORT` | `3000` | Listen port |
| `RUST_LOG` | `info` | Tracing filter |

No environment variable is required. A local `.env` is loaded when present;
exported values take precedence. Invalid supplied values fail startup. Preserve
existing `.env` files; they are ignored by Git. Do not copy secrets
into `public/` because its contents are compiled into the executable.

## Architecture

- `src/main.rs` is the entrypoint and HTTP routing layer.
- `src/observability.rs` owns JSON logging, optional OTLP logs/metrics, and request
  middleware. `observability/README.md` documents configuration and the dashboard.
  Preserve finite route/method labels, omit client data, and keep export off by
  default. Never forward SDK/exporter diagnostic events into the OTLP log bridge.
- Rust modules under `src/` contain the game catalogs and randomization rules.
- `templates/` contains Askama pages and HTMX fragments.
- `public/` contains browser scripts, CSS, icons, and game images.
- `build.rs` prepares embedded static assets for the build.
- Full pages render on the server; HTMX requests update the applicable fragment.
- Browser scripts handle presentation and local UI preferences.

Public pages are `/agent`, `/weapon`, and `/about`; `/` redirects to `/agent`.
`/health` is the deployment health endpoint. Use the routes in `src/main.rs` as
the source of truth for fragment and asset endpoints.

Keep catalog IDs, prices, roles, and image paths consistent when updating
Valorant data. Validate user-supplied choices on the server. Random selections
must honor enabled items, available credits, and armor behavior.

## Style and tests

- Follow Rust 2024 formatting and the lint configuration in `Cargo.toml`.
- Use Askama's default HTML escaping for untrusted values.
- Keep selection and validation logic in Rust; use HTMX for server interactions.
- Keep game-rule tests deterministic where possible and cover invalid input,
  empty selections, and budget boundaries when modifying those rules.
- Retain keyboard access, labels, reduced-motion behavior, responsive layout,
  and usable full-page form submissions.

## CI and deployment

Forgejo Actions (`.forgejo/workflows/`) uses the `ci-rust` and `ci-security`
FreeBSD runners. The build workflow checks formatting, strict Clippy, tests,
and the locked build. Semgrep and Trivy cover source and secret scanning; the
security workflow receives no secrets for pull requests. Do not substitute
GitHub Actions or add credentials to untrusted pull-request jobs.

Railway is the only deployment target. `.railway/railway.go` defines the service
using Go Infrastructure as Code and the named partial `limpdick.io`. Preview
changes with `railway config plan` and apply with `railway config apply`; IaC is
evaluated by the CLI, not during source deployments.

The service must use Railpack. `railpack.json` pins the standalone Tailwind CLI
build dependency. Railway uses a locked release build, runs
`./valorant-randomizer`, and probes `/health`. Deployment needs neither a database nor persistent
storage. Build and deployment configuration is distinct from a live production
cutover; do not change hosting accounts or DNS without authorization.
