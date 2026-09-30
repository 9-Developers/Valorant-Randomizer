mod data;
mod observability;
mod pages;
mod randomizer;
mod static_assets;

use std::{
    env::VarError,
    net::{IpAddr, SocketAddr},
    path::Path,
    process::ExitCode,
};

use axum::{
    Router,
    extract::DefaultBodyLimit,
    http::{HeaderValue, header},
    middleware,
    routing::get,
};

#[cfg(test)]
fn app() -> Router {
    app_with_metrics(observability::RequestMetrics::default())
}

fn app_with_metrics(metrics: observability::RequestMetrics) -> Router {
    Router::new()
        .route("/", get(|| async { axum::response::Redirect::to("/agent") }))
        .route("/agent", get(pages::agent).post(pages::update_agent))
        .route("/weapon", get(pages::weapon).post(pages::update_weapon))
        .route("/about", get(pages::about))
        .route("/health", get(|| async { "ok" }))
        .route("/{*path}", get(static_assets::serve))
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
        }))
        .layer(middleware::from_fn_with_state(metrics, observability::observe))
}

fn main() -> ExitCode {
    if Path::new(".env").exists() && dotenvy::dotenv().is_err() {
        eprintln!("server configuration failed: could not load local .env file");
        return ExitCode::FAILURE;
    }
    let telemetry = match observability::Observability::init() {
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

async fn run(metrics: observability::RequestMetrics) -> Result<(), Box<dyn std::error::Error>> {
    let host = optional_config("HOST")?;
    let port = optional_config("PORT")?;
    let address = configured_address(host.as_deref(), port.as_deref())?;
    let listener = tokio::net::TcpListener::bind(address).await?;
    tracing::info!(address = %listener.local_addr()?, "listening");
    axum::serve(listener, app_with_metrics(metrics))
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

fn optional_config(name: &str) -> Result<Option<String>, Box<dyn std::error::Error>> {
    match std::env::var(name) {
        Ok(value) => Ok(Some(value)),
        Err(VarError::NotPresent) => Ok(None),
        Err(VarError::NotUnicode(_)) => Err(format!("{name} must contain valid Unicode").into()),
    }
}

fn configured_address(host: Option<&str>, port: Option<&str>) -> Result<SocketAddr, &'static str> {
    let host = host
        .unwrap_or("0.0.0.0")
        .parse::<IpAddr>()
        .map_err(|_| "HOST must be an IP address")?;
    let port = port
        .unwrap_or("3000")
        .parse::<u16>()
        .ok()
        .filter(|port| *port > 0)
        .ok_or("PORT must be an integer from 1 to 65535")?;
    Ok(SocketAddr::new(host, port))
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
    use super::configured_address;

    #[test]
    fn address_defaults_and_rejects_invalid_supplied_values() {
        assert_eq!(
            configured_address(None, None).map(|address| address.to_string()),
            Ok("0.0.0.0:3000".to_owned())
        );
        assert!(configured_address(Some("::1"), Some("8080")).is_ok());
        for host in ["", "localhost", "bad host"] {
            assert!(configured_address(Some(host), None).is_err());
        }
        for port in ["", "0", "abc", "65536"] {
            assert!(configured_address(None, Some(port)).is_err());
        }
    }
}
