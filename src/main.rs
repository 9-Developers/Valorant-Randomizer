mod data;
mod observability;
mod pages;
mod randomizer;
mod static_assets;

use std::{
    net::{IpAddr, SocketAddr},
    process::ExitCode,
};

use axum::{
    Router,
    extract::DefaultBodyLimit,
    http::{HeaderValue, header},
    middleware,
    routing::get,
};
use nine_dev_site_lib::{startup, telemetry::RequestMetrics};

const ASSET_ROUTE: &str = "/{*path}";

#[cfg(test)]
fn app() -> Router {
    app_with_metrics(RequestMetrics::default())
}

fn app_with_metrics(metrics: RequestMetrics) -> Router {
    let routes = Router::new()
        .route("/", get(|| async { axum::response::Redirect::to("/agent") }))
        .route("/agent", get(pages::agent).post(pages::update_agent))
        .route("/weapon", get(pages::weapon).post(pages::update_weapon))
        .route("/about", get(pages::about))
        .route("/health", get(|| async { "ok" }))
        .route(ASSET_ROUTE, get(static_assets::serve))
        .fallback(pages::not_found)
        .layer(DefaultBodyLimit::max(16 * 1024))
        .layer(middleware::map_response(|mut response: axum::response::Response| async {
            let headers = response.headers_mut();
            headers.insert(header::X_CONTENT_TYPE_OPTIONS, HeaderValue::from_static("nosniff"));
            headers.insert(header::X_FRAME_OPTIONS, HeaderValue::from_static("DENY"));
            headers.insert(header::REFERRER_POLICY, HeaderValue::from_static("strict-origin-when-cross-origin"));
            headers.insert(header::CONTENT_SECURITY_POLICY, HeaderValue::from_static(
                "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
            ));
            response
        }));
    observability::with_requests(routes, metrics)
}

fn main() -> ExitCode {
    if let Err(error) = startup::load_local_dotenv() {
        eprintln!("server configuration failed: {error}");
        return ExitCode::FAILURE;
    }
    // The blocking OTLP client owns a runtime; initialize and shut it down outside Tokio.
    let telemetry = match observability::init() {
        Ok(telemetry) => telemetry,
        Err(error) => {
            eprintln!("server configuration failed: {error}");
            return ExitCode::FAILURE;
        }
    };
    let result = tokio::runtime::Builder::new_multi_thread()
        .enable_all()
        .build()
        .map_err(|error| -> Box<dyn std::error::Error> { error.into() })
        .and_then(|runtime| runtime.block_on(run(telemetry.requests())));
    let exit = match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            tracing::error!(%error, "server failed");
            ExitCode::FAILURE
        }
    };
    telemetry.shutdown();
    exit
}

async fn run(metrics: RequestMetrics) -> Result<(), Box<dyn std::error::Error>> {
    let host = startup::optional_env("HOST")?;
    let host = configured_host(host.as_deref())?;
    let address = SocketAddr::new(host, startup::port()?);
    let listener = tokio::net::TcpListener::bind(address).await?;
    tracing::info!(address = %listener.local_addr()?, "listening");
    axum::serve(listener, app_with_metrics(metrics))
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

fn configured_host(host: Option<&str>) -> Result<IpAddr, &'static str> {
    host.unwrap_or("0.0.0.0")
        .parse::<IpAddr>()
        .map_err(|_| "HOST must be an IP address")
}

async fn shutdown_signal() {
    let interrupt = async {
        if let Err(error) = tokio::signal::ctrl_c().await {
            tracing::error!(%error, "could not listen for interrupt");
        }
    };
    #[cfg(unix)]
    let terminate = async {
        match tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()) {
            Ok(mut signal) => {
                signal.recv().await;
            }
            Err(error) => {
                tracing::error!(%error, "could not listen for termination");
            }
        }
    };
    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();
    tokio::select! { () = interrupt => {}, () = terminate => {} }
}

#[cfg(test)]
mod integration_tests;

#[cfg(test)]
mod startup_tests {
    use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};

    use super::configured_host;

    #[test]
    fn host_defaults_and_accepts_ip_literals_only() {
        assert_eq!(configured_host(None), Ok(IpAddr::V4(Ipv4Addr::UNSPECIFIED)));
        assert_eq!(
            configured_host(Some("127.0.0.1")),
            Ok(IpAddr::V4(Ipv4Addr::LOCALHOST))
        );
        assert_eq!(
            configured_host(Some("::1")),
            Ok(IpAddr::V6(Ipv6Addr::LOCALHOST))
        );
        for host in ["", "localhost", "bad host", "127.0.0.1:3000", "[::1]"] {
            assert!(configured_host(Some(host)).is_err());
        }
    }
}
