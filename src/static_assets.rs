//! Embedded site assets and shared library assets, served only at catalog URLs.

use axum::{
    http::{HeaderMap, Uri},
    response::Response,
};
use include_dir::{Dir, include_dir};
use nine_dev_site_lib::{
    assets,
    catalog::{Catalog, Entry},
    serving::{self, IMMUTABLE},
};

static PUBLIC: Dir<'static> = include_dir!("$CARGO_MANIFEST_DIR/public");

macro_rules! entry {
    ($source:literal) => {
        entry!($source, concat!("/", $source))
    };
    ($source:literal, $url:expr) => {
        Entry {
            source: $source,
            url: $url,
            hash: env!(concat!("ASSET_HASH_", $source)),
        }
    };
}

const NAMED: Catalog = Catalog(&[
    entry!("app.css", env!("ASSET_URL_app.css")),
    entry!("app.js", env!("ASSET_URL_app.js")),
    entry!("theme-preference.js", env!("ASSET_URL_theme-preference.js")),
    entry!("tooltips.js", env!("ASSET_URL_tooltips.js")),
]);
const IMAGES: Catalog = Catalog(include!(concat!(env!("OUT_DIR"), "/image_index.rs")));

// Conventional browser URLs and fonts referenced from CSS retain ETag revalidation.
pub(crate) const STABLE: Catalog = Catalog(&[
    entry!("apple-touch-icon.png"),
    entry!("favicon-96x96.png"),
    entry!("favicon.ico"),
    entry!("favicon.svg"),
    entry!("fonts/NOTICE.txt"),
    entry!("fonts/mulish-latin-italic.woff2"),
    entry!("fonts/mulish-latin.woff2"),
    entry!("fonts/oswald-latin-700.woff2"),
    entry!("fonts/source-code-pro-regular.woff2"),
    entry!("site.webmanifest"),
    entry!("web-app-manifest-192x192.png"),
    entry!("web-app-manifest-512x512.png"),
]);

/// Return the public URL for a site-owned path relative to `public/`.
pub fn url(source: &str) -> &'static str {
    NAMED
        .by_source(source)
        .or_else(|| IMAGES.by_source(source))
        .or_else(|| STABLE.by_source(source))
        .map_or("/static/missing", |entry| entry.url)
}

fn immutable_entry(path: &str) -> Option<&'static Entry> {
    NAMED.by_url(path).or_else(|| IMAGES.by_url(path))
}

pub async fn serve(uri: Uri, headers: HeaderMap) -> Response {
    let path = uri.path();
    if let Some(asset) = assets::lookup(path) {
        return serving::response(asset.bytes, asset.content_type, IMMUTABLE);
    }
    if let Some(entry) = immutable_entry(path)
        && let Some(file) = PUBLIC.get_file(entry.source)
    {
        return serving::response(
            file.contents(),
            serving::content_type(entry.source),
            IMMUTABLE,
        );
    }
    if let Some(entry) = STABLE.by_url(path)
        && let Some(file) = PUBLIC.get_file(entry.source)
    {
        return serving::revalidate(
            file.contents(),
            serving::content_type(entry.source),
            entry.hash,
            &headers,
        );
    }

    crate::pages::not_found().await
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{
        body::to_bytes,
        http::{StatusCode, header},
    };
    use sha2::{Digest, Sha256};
    use std::collections::BTreeSet;

    fn paths(dir: &Dir<'_>, output: &mut BTreeSet<String>) {
        for file in dir.files() {
            let path = file.path().to_string_lossy().replace('\\', "/");
            if !path.split('/').any(|part| part.starts_with('.')) {
                output.insert(path);
            }
        }
        for child in dir.dirs() {
            paths(child, output);
        }
    }

    #[test]
    fn catalog_covers_embedded_files_once_at_their_current_urls()
    -> Result<(), Box<dyn std::error::Error>> {
        let mut embedded = BTreeSet::new();
        paths(&PUBLIC, &mut embedded);
        let mut sources = BTreeSet::new();
        let mut urls = BTreeSet::new();
        for entry in NAMED.0.iter().chain(IMAGES.0).chain(STABLE.0) {
            assert!(
                sources.insert(entry.source.to_owned()),
                "duplicate source: {}",
                entry.source
            );
            assert!(urls.insert(entry.url), "duplicate URL: {}", entry.url);
            assert!(
                assets::lookup(entry.url).is_none(),
                "shared URL: {}",
                entry.url
            );

            let file = PUBLIC.get_file(entry.source).ok_or("missing asset")?;
            let hash = u64::from_be_bytes(Sha256::digest(file.contents())[..8].try_into()?);
            assert_eq!(entry.hash, format!("{hash:016x}"));
            assert_eq!(url(entry.source), entry.url);
            if STABLE.by_url(entry.url).is_some() {
                assert_eq!(entry.url, format!("/{}", entry.source));
            } else {
                assert!(entry.url.contains(&format!(".{}", entry.hash)));
                assert_eq!(
                    immutable_entry(entry.url).map(|found| found.source),
                    Some(entry.source)
                );
                assert!(immutable_entry(&entry.url.replacen(entry.hash, "stale", 1)).is_none());
                let unversioned = format!("/static/{}", entry.source.replace(' ', "%20"));
                assert!(immutable_entry(&unversioned).is_none());
            }
        }
        assert_eq!(sources, embedded);
        assert_eq!(url("missing.png"), "/static/missing");
        Ok(())
    }

    #[tokio::test]
    async fn encoded_image_is_resolved_from_the_request_path()
    -> Result<(), Box<dyn std::error::Error>> {
        let source = "images/armors/portraits/Heavy Armor.png";
        let path = url(source);
        assert!(path.starts_with("/static/images/armors/portraits/Heavy%20Armor."));
        let response = serve(format!("{path}?download=1").parse()?, HeaderMap::new()).await;
        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(response.headers()[header::CONTENT_TYPE], "image/png");
        assert_eq!(response.headers()[header::CACHE_CONTROL], IMMUTABLE);
        let bytes = PUBLIC
            .get_file(source)
            .ok_or("missing armor image")?
            .contents();
        assert_eq!(
            to_bytes(response.into_body(), bytes.len()).await?.as_ref(),
            bytes
        );

        let double_encoded = path.replace("%20", "%2520");
        let missing = serve(double_encoded.parse()?, HeaderMap::new()).await;
        assert_eq!(missing.status(), StatusCode::NOT_FOUND);
        assert_eq!(missing.headers()[header::CACHE_CONTROL], "no-store");
        Ok(())
    }
}
