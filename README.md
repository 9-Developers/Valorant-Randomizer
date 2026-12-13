# [Valorant randomizer](https://limpdick.io)

[![Discord](https://img.shields.io/discord/452233740408717313?color=b4befe&label=discord&labelColor=1e1e2e&logo=discord&style=flat)](https://discord.gg/KTgshSbEUU)
[![License](https://img.shields.io/badge/License-BSD_3--Clause-89b4fa?labelColor=1e1e2e&logo=bsd&logoColor=white&style=flat)](https://opensource.org/license/bsd-3-clause)

Pick a random Valorant agent or a loadout that fits your credits. Filter agents
and choose weapon and armor options.

The Rust server renders pages with Axum and Askama. The executable embeds the
randomizer, game images, and browser assets, including HTMX and the Catppuccin
themes from `nine_dev_site_lib`. No database, Node.js, or JavaScript package
manager is required.

## Development

Install [Rust through rustup](https://rustup.rs/) and the standalone
[Tailwind CSS CLI](https://github.com/tailwindlabs/tailwindcss/releases) version
4.3.5, available as `tailwindcss` on your `PATH`. Linux builds also need
`pkg-config` and OpenSSL development headers (`libssl-dev` on Debian/Ubuntu).
Then run:

```sh
cargo run --locked
```

The repository pins Rust 1.100.0. Open [localhost:8080](http://localhost:8080).
Rust renders pages and handles randomization; HTMX updates the relevant content
without reloading the page. Rebuild after changing templates or embedded assets.

Agent and weapon category buttons toggle the selected pool. Loadouts support
all four existing modes, optional armor, and a shared budget of 0–9000 credits.
Sidearm and any-weapon modes retain the free Classic fallback when nothing
selected is affordable. Existing `theme`, `money`, `armor`, and `loadout` browser
preferences carry over. The forms also work without JavaScript; settings apply
when submitted.

HTMX 4.0.0, the theme switcher, and the [bundled webfonts](public/fonts/NOTICE.txt)
are served from the site itself. The About page includes their license notices.
No CDN is needed at runtime. Stylesheets use fingerprinted font URLs; the
existing `/fonts/` links remain available and support ETag revalidation.

| Route | Purpose |
| --- | --- |
| `/` | Redirect to `/agent` |
| `/agent` | Agent randomizer |
| `/weapon` | Weapon and loadout randomizer |
| `/about` | Project information and asset license notices |
| `/health` | Application health check |

## Configuration

No environment variables are required. Optional settings are:

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | Listen address |
| `PORT` | `8080` | Listen port |
| `RUST_LOG` | `info` | Tracing filter |

To use the previous local port, run `PORT=3000 cargo run --locked`.
The server loads a local `.env` when present; exported values take precedence.
Invalid supplied settings fail startup. `HOST` must be an IP address and `PORT`
must be an integer from 1 to 65535. Local `.env` files are ignored by Git.
`/health` checks the stateless server.

## Observability

Application and request logs are JSON on stdout, including when remote export is
unconfigured. To send logs and request/error/latency metrics to Grafana Cloud,
follow [the setup guide](observability/README.md). No collector or tracing service
is required. Import [the dashboard](observability/grafana-dashboard.json) after
configuring the staging service.

## Verification

For the telemetry check, install `opentelemetry-proto` in a Python 3 virtual
environment. Run:

```sh
cargo fmt --all -- --check
cargo clippy --all-targets --locked -- -D warnings
cargo test --locked --all-targets
cargo build --locked
python3 scripts/check_otlp.py
```

The smoke test fetches a pinned checker from `9dev-site-lib` and sends telemetry
to a local receiver. To run offline with a checkout containing the 0.12.0 release,
use `python3 scripts/check_otlp.py --site-lib /path/to/9dev-site-lib`.
Forgejo Actions runs Gitleaks, Semgrep, and Trivy security scans on FreeBSD runners.
Commit `Cargo.lock` when dependencies change.

## Deployment: Railway

Railway is the deployment target. Configuration is split between:

- [`.railway/railway.go`](.railway/railway.go): Railway Infrastructure as Code
  defining the service, locked Cargo release build, `./valorant-randomizer`
  start command, and `/health` check. The named partial `limpdick.io` scopes
  management to this repository's resources in the shared environment.
- [`railpack.json`](railpack.json): build dependencies, including the standalone
  Tailwind CSS CLI pinned to 4.3.5. Railpack reads this file automatically from
  the build root. `build.rs` runs `tailwindcss` during the Cargo build.

Use the Railpack builder for the Railway service. All templates and public
assets are embedded at build time. Railway supplies `PORT`; the application
listens on all interfaces by default. No database or persistent volume is needed.

Install the [Railway CLI](https://docs.railway.com/cli) and Go (for evaluating
the IaC file), then authenticate and link the intended project and environment:

```sh
railway login
railway link
railway config plan
railway config apply
```

Review the plan before applying. Repeat plan/apply after changing the IaC file:
Railway evaluates `.railway/` through the CLI, not automatically during source
deployments. Deploy application changes through the service's source deployment
workflow or `railway up`. `railpack.json` is consumed during those builds.

See [Railway Infrastructure as Code](https://docs.railway.com/infrastructure-as-code)
and [Railpack configuration](https://railpack.com/config/file/) for details.

## Contributing

Keep the typed game catalogs in `src/` and their matching images under
`public/images/` in sync. Askama templates live in `templates/`; browser assets
live in `public/`. Preserve the existing agent and weapon rules when updating
the catalog. The Git repository and its history remain the source for the
previous Next.js implementation.

# Todo

- Random agents page
  - Add category icons
  - Save selected agents to local storage
- Random weapon page
  - Save selected weapons to local storage
