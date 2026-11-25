//! Valorant Randomizer's application log target and stable asset labels.

use axum::Router;
use nine_dev_site_lib::telemetry::{RequestMetrics, Telemetry};

pub fn init() -> Result<Telemetry, Box<dyn std::error::Error>> {
    Telemetry::init(
        env!("CARGO_PKG_NAME"),
        env!("CARGO_PKG_VERSION"),
        &[env!("CARGO_CRATE_NAME")],
    )
}

pub fn with_requests(router: Router, metrics: RequestMetrics) -> Router {
    metrics
        .with_route_override(|matched, path| {
            // Keep the historical robots label without publishing a robots file.
            (matched.is_none() && path == "/robots.txt").then_some("static")
        })
        .instrument(router, &crate::static_assets::CATALOG)
}
