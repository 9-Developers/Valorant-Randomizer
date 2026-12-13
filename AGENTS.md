# AGENTS.md — limpdick.io / valorant-randomizer

## Stack

- Rust 2024, pinned to Rust 1.100.0 by `rust-toolchain.toml`.
- Axum HTTP server with Askama HTML templates. `nine_dev_site_lib` supplies HTMX,
  the Catppuccin palette, the theme switcher, and shared icons.
- `nine_dev_site_build` invokes the standalone Tailwind CLI and fingerprints assets.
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
| `cargo test --locked --all-targets` | Run the Rust tests |

Run formatting, Clippy, and tests before every commit. Commit `Cargo.lock`.
The build embeds public assets, so changes to assets or templates require a
rebuild. Install standalone Tailwind CSS CLI 4.3.5 as `tailwindcss` on `PATH`
before building locally. No JavaScript package installation is needed.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | Listen address |
| `PORT` | `8080` | Listen port |
| `RUST_LOG` | `info` | Tracing filter |

No environment variable is required. A local `.env` is loaded when present;
exported values take precedence. Invalid supplied values fail startup. Preserve
existing `.env` files; they are ignored by Git. Do not copy secrets
into `public/` because its contents are compiled into the executable.

## Architecture

- `src/main.rs` loads `.env` and initializes telemetry before `server::run`
  starts Tokio. Instrument the finished router with the site catalog. The app
  owns the `valorant-randomizer` identity and labels an unmatched `/robots.txt`
  as `static`. Keep arbitrary request paths out of metrics.
  `observability/README.md` documents configuration and the dashboard.
- Rust modules under `src/` contain the game catalogs and randomization rules.
- `templates/` contains Askama pages and HTMX fragments.
- Edit `src/style/` for site CSS. `build.rs` generates the ignored Catppuccin
  aliases and font faces, then compiles `public/app.css` before fingerprinting it.
- Add site images under `public/images/`; the build indexes them automatically.
  Declare other public files and stable aliases in `build.rs`. Use `static_assets::url`
  for site-owned files and library constants for shared assets. The shared
  asset router handles encoded `/static/` URLs and the exact stable aliases;
  other paths reach the page fallback. Stable font, notice, icon, and manifest
  URLs revalidate with ETags.
- `/about` includes the shared browser notices and links to the local font notices.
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

Forgejo Actions (`.forgejo/workflows/`) uses the `rust/freebsd/amd64` and
`security/freebsd/amd64` FreeBSD runners. The build workflow installs Tailwind
4.3.5, Python 3, and `devel/py-opentelemetry-proto`. It checks formatting, runs
strict Clippy and tests, builds with the lockfile, then runs
`python3 scripts/check_otlp.py` against the debug executable. The script pins the shared checker by Git blob and
checks site-specific lifecycle and stdout logs. The security workflow runs
Gitleaks, Semgrep, and Trivy and uploads their SARIF reports. Both workflows run
in parallel on pushes to every branch and through `workflow_call`; pull requests
are opened on GitHub, not Forgejo.
Do not substitute GitHub Actions or add credentials to untrusted pull-request jobs.

Railway is the only deployment target. `.railway/railway.go` defines the service
using Go Infrastructure as Code and the named partial `limpdick.io`. Preview
changes with `railway config plan` and apply with `railway config apply`; IaC is
evaluated by the CLI, not during source deployments.

The service must use Railpack. `railpack.json` pins the standalone Tailwind CLI
build dependency. Railway uses a locked release build, runs
`./valorant-randomizer`, and probes `/health`. Deployment needs neither a database nor persistent
storage. Build and deployment configuration is distinct from a live production
cutover; do not change hosting accounts or DNS without authorization.
