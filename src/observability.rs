//! Valorant Randomizer's application log target and catch-all request labels.

use axum::Router;
use nine_dev_site_lib::telemetry::{self, RequestMetrics, Telemetry};

pub fn init() -> Result<Telemetry, Box<dyn std::error::Error>> {
    Telemetry::init(
        env!("CARGO_PKG_NAME"),
        env!("CARGO_PKG_VERSION"),
        &[env!("CARGO_CRATE_NAME")],
    )
}

pub fn with_requests(router: Router, metrics: RequestMetrics) -> Router {
    router.layer(axum::middleware::from_fn_with_state(
        metrics.with_route_override(asset_route_label),
        telemetry::observe,
    ))
}

fn asset_route_label(matched: Option<&str>, path: &str) -> Option<&'static str> {
    if matched != Some(crate::ASSET_ROUTE) {
        return None;
    }

    // Keep static namespace misses and the historical /robots.txt label.
    Some(
        if path.starts_with("/static/")
            || crate::static_assets::STABLE.by_url(path).is_some()
            || path == "/robots.txt"
        {
            "static"
        } else {
            "unmatched"
        },
    )
}

#[cfg(test)]
mod tests {
    use super::asset_route_label;
    use crate::ASSET_ROUTE;

    #[test]
    fn catch_all_distinguishes_asset_urls_from_unknown_pages() {
        for path in [
            "/static/app.deadbeef.css",
            "/static/not-an-asset",
            "/robots.txt",
        ]
        .into_iter()
        .chain(crate::static_assets::STABLE.0.iter().map(|entry| entry.url))
        {
            assert_eq!(asset_route_label(Some(ASSET_ROUTE), path), Some("static"));
        }
        for path in [
            "/random-page",
            "/fonts/not-an-asset.woff2",
            "/fonts/mulish-latin.woff2/extra",
            "/static",
            "/static-old/file",
        ] {
            assert_eq!(
                asset_route_label(Some(ASSET_ROUTE), path),
                Some("unmatched")
            );
        }
    }

    #[test]
    fn leaves_non_catch_all_routes_to_shared_middleware() {
        assert_eq!(asset_route_label(Some("/agent"), "/agent"), None);
        assert_eq!(asset_route_label(Some("/health"), "/health"), None);
        assert_eq!(asset_route_label(None, "/unknown"), None);
    }
}
