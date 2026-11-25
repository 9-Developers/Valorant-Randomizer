mod data;
mod observability;
mod pages;
mod randomizer;
mod static_assets;

use std::{io, process::ExitCode};

use axum::{
    Router,
    extract::DefaultBodyLimit,
    http::{HeaderValue, header},
    middleware,
    routing::get,
};
use nine_dev_site_lib::{
    server::{self, Server},
    startup,
    telemetry::RequestMetrics,
};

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
        .merge(static_assets::routes())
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
    let telemetry = match observability::init() {
        Ok(telemetry) => telemetry,
        Err(error) => {
            eprintln!("server configuration failed: {error}");
            return ExitCode::FAILURE;
        }
    };
    match server::run(telemetry, async |server| {
        run(server)
            .await
            .inspect_err(|error| tracing::error!(%error, "HTTP server failed"))
    }) {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("server failed: {error}");
            ExitCode::FAILURE
        }
    }
}

async fn run(server: Server) -> io::Result<()> {
    let listener = tokio::net::TcpListener::bind(server.address).await?;
    tracing::info!(address = %listener.local_addr()?, "listening");
    axum::serve(listener, app_with_metrics(server.requests))
        .with_graceful_shutdown(server.shutdown)
        .await
}

#[cfg(test)]
mod integration_tests;
