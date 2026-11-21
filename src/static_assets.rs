//! Embedded assets. Named URLs are explicit; only image path/hash data is generated.

use std::{collections::HashMap, sync::LazyLock};

use axum::{
    extract::Path,
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
};
use include_dir::{Dir, include_dir};

static PUBLIC: Dir<'_> = include_dir!("$CARGO_MANIFEST_DIR/public");

// Source path and current immutable URL. Add a declaration for each named asset.
const VERSIONED: &[(&str, &str)] = &[
    (
        "app.css",
        concat!("/static/app.", env!("ASSET_HASH_app.css"), ".css"),
    ),
    (
        "app.js",
        concat!("/static/app.", env!("ASSET_HASH_app.js"), ".js"),
    ),
    (
        "theme.js",
        concat!("/static/theme.", env!("ASSET_HASH_theme.js"), ".js"),
    ),
    (
        "tooltips.js",
        concat!("/static/tooltips.", env!("ASSET_HASH_tooltips.js"), ".js"),
    ),
    (
        "vendor/HTMX-LICENSE",
        concat!(
            "/static/vendor/HTMX-LICENSE.",
            env!("ASSET_HASH_vendor/HTMX-LICENSE")
        ),
    ),
    (
        "vendor/htmx.min.js",
        concat!(
            "/static/vendor/htmx.min.",
            env!("ASSET_HASH_vendor/htmx.min.js"),
            ".js"
        ),
    ),
];

// Conventional browser and CSS-referenced URLs revalidate using build-time ETags.
const STABLE: &[(&str, &str)] = &[
    (
        "apple-touch-icon.png",
        env!("ASSET_HASH_apple-touch-icon.png"),
    ),
    ("favicon-96x96.png", env!("ASSET_HASH_favicon-96x96.png")),
    ("favicon.ico", env!("ASSET_HASH_favicon.ico")),
    ("favicon.svg", env!("ASSET_HASH_favicon.svg")),
    ("fonts/NOTICE.txt", env!("ASSET_HASH_fonts/NOTICE.txt")),
    (
        "fonts/mulish-latin-italic.woff2",
        env!("ASSET_HASH_fonts/mulish-latin-italic.woff2"),
    ),
    (
        "fonts/mulish-latin.woff2",
        env!("ASSET_HASH_fonts/mulish-latin.woff2"),
    ),
    (
        "fonts/oswald-latin-700.woff2",
        env!("ASSET_HASH_fonts/oswald-latin-700.woff2"),
    ),
    (
        "fonts/source-code-pro-regular.woff2",
        env!("ASSET_HASH_fonts/source-code-pro-regular.woff2"),
    ),
    ("site.webmanifest", env!("ASSET_HASH_site.webmanifest")),
    (
        "web-app-manifest-192x192.png",
        env!("ASSET_HASH_web-app-manifest-192x192.png"),
    ),
    (
        "web-app-manifest-512x512.png",
        env!("ASSET_HASH_web-app-manifest-512x512.png"),
    ),
];

struct ImageIndex {
    urls_by_source: HashMap<&'static str, String>,
    sources_by_request: HashMap<String, &'static str>,
}

static IMAGES: LazyLock<ImageIndex> = LazyLock::new(|| {
    let mut index = ImageIndex {
        urls_by_source: HashMap::new(),
        sources_by_request: HashMap::new(),
    };
    for line in include_str!(concat!(env!("OUT_DIR"), "/image_hashes.tsv")).lines() {
        let Some((source, hash)) = line.split_once('\t') else {
            continue;
        };
        let url = fingerprinted_url(source, hash);
        index
            .sources_by_request
            .insert(url.trim_start_matches('/').to_owned(), source);
        index.urls_by_source.insert(source, url);
    }
    index
});

fn fingerprinted_url(source: &str, hash: &str) -> String {
    let (directory, name) = source
        .rsplit_once('/')
        .map_or(("", source), |(dir, name)| (dir, name));
    let (stem, extension) = name
        .rsplit_once('.')
        .map_or((name, ""), |(stem, ext)| (stem, ext));
    let suffix = if extension.is_empty() {
        String::new()
    } else {
        format!(".{extension}")
    };
    let prefix = if directory.is_empty() {
        String::new()
    } else {
        format!("{directory}/")
    };
    format!("/static/{prefix}{stem}.{hash}{suffix}")
}

pub fn url(path: &str) -> String {
    if let Some((_, url)) = VERSIONED.iter().find(|(source, _)| *source == path) {
        return (*url).to_owned();
    }
    if STABLE.iter().any(|(source, _)| *source == path) {
        return format!("/{path}");
    }
    IMAGES.urls_by_source.get(path).map_or_else(
        || "/static/missing".to_owned(),
        |url| url.replace(' ', "%20"),
    )
}

enum Asset<'a> {
    Immutable(&'a str),
    Revalidate(&'a str, &'a str),
}

fn lookup(request: &str) -> Option<Asset<'static>> {
    if let Some(path) = request.strip_prefix("static/") {
        if let Some((source, _)) = VERSIONED
            .iter()
            .find(|(_, url)| url.strip_prefix("/static/") == Some(path))
        {
            return Some(Asset::Immutable(source));
        }
        return IMAGES
            .sources_by_request
            .get(request)
            .copied()
            .map(Asset::Immutable);
    }
    STABLE
        .iter()
        .find(|(source, _)| *source == request)
        .map(|(source, hash)| Asset::Revalidate(source, hash))
}

pub async fn serve(Path(request): Path<String>, headers: HeaderMap) -> Response {
    let Some(asset) = lookup(&request) else {
        return crate::pages::not_found().await;
    };
    let (source, etag) = match asset {
        Asset::Immutable(source) => (source, None),
        Asset::Revalidate(source, hash) => (source, Some(format!("\"{hash}\""))),
    };
    let Some(file) = PUBLIC.get_file(source) else {
        return crate::pages::not_found().await;
    };
    let content_type = mime_guess::from_path(source)
        .first_or_octet_stream()
        .to_string();
    let cache_control = if etag.is_some() {
        "public, max-age=0, must-revalidate"
    } else {
        "public, max-age=31536000, immutable"
    };
    let mut response = (
        [
            (header::CONTENT_TYPE, content_type),
            (header::CACHE_CONTROL, cache_control.to_owned()),
        ],
        file.contents(),
    )
        .into_response();
    if let Some(etag) = etag {
        let matches = headers
            .get(header::IF_NONE_MATCH)
            .and_then(|value| value.to_str().ok())
            .is_some_and(|value| {
                value
                    .split(',')
                    .any(|tag| tag.trim().trim_start_matches("W/") == etag || tag.trim() == "*")
            });
        if let Ok(value) = etag.parse() {
            response.headers_mut().insert(header::ETAG, value);
        }
        if matches {
            *response.status_mut() = StatusCode::NOT_MODIFIED;
            *response.body_mut() = axum::body::Body::empty();
        }
    }
    response
}

#[cfg(test)]
mod tests {
    use super::{Asset, IMAGES, PUBLIC, STABLE, VERSIONED, lookup, url};
    use include_dir::Dir;
    use sha2::{Digest, Sha256};

    const HEX_DIGITS: &[u8; 16] = b"0123456789abcdef";
    use std::collections::BTreeSet;

    fn paths(dir: &Dir<'_>, output: &mut BTreeSet<String>) {
        for file in dir.files() {
            let path = file.path().to_string_lossy().replace('\\', "/");
            if !path
                .rsplit('/')
                .next()
                .is_some_and(|name| name.starts_with('.'))
            {
                output.insert(path);
            }
        }
        for child in dir.dirs() {
            paths(child, output);
        }
    }

    #[test]
    fn every_public_asset_is_declared_or_indexed_once() {
        let mut embedded = BTreeSet::new();
        paths(&PUBLIC, &mut embedded);
        let declared: BTreeSet<_> = VERSIONED
            .iter()
            .map(|(path, _)| (*path).to_owned())
            .chain(STABLE.iter().map(|(path, _)| (*path).to_owned()))
            .chain(IMAGES.urls_by_source.keys().map(|path| (*path).to_owned()))
            .collect();
        assert_eq!(embedded, declared);
        assert_eq!(
            embedded.len(),
            VERSIONED.len() + STABLE.len() + IMAGES.urls_by_source.len()
        );
    }

    #[test]
    fn hashes_match_embedded_bytes_and_stale_urls_fail() -> Result<(), Box<dyn std::error::Error>> {
        for source in VERSIONED
            .iter()
            .map(|(path, _)| *path)
            .chain(IMAGES.urls_by_source.keys().copied())
        {
            let file = PUBLIC.get_file(source).ok_or("declared asset missing")?;
            let digest = Sha256::digest(file.contents());
            let mut hash = String::with_capacity(16);
            for byte in &digest[..8] {
                hash.push(char::from(HEX_DIGITS[usize::from(byte >> 4)]));
                hash.push(char::from(HEX_DIGITS[usize::from(byte & 0x0f)]));
            }
            let request = url(source).replace("%20", " ");
            assert!(request.contains(&format!(".{hash}")));
            assert!(matches!(
                lookup(request.trim_start_matches('/')),
                Some(Asset::Immutable(_))
            ));
            assert!(lookup(request.replace(&hash, "stale").trim_start_matches('/')).is_none());
            assert!(lookup(source).is_none());
        }
        for &(source, hash) in STABLE {
            let digest = Sha256::digest(
                PUBLIC
                    .get_file(source)
                    .ok_or("stable asset missing")?
                    .contents(),
            );
            let mut actual = String::with_capacity(16);
            for byte in &digest[..8] {
                actual.push(char::from(HEX_DIGITS[usize::from(byte >> 4)]));
                actual.push(char::from(HEX_DIGITS[usize::from(byte & 0x0f)]));
            }
            assert_eq!(hash, actual);
            assert!(matches!(lookup(source), Some(Asset::Revalidate(_, _))));
        }
        assert_eq!(url("missing.png"), "/static/missing");
        Ok(())
    }
}
