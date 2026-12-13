use std::error::Error;

use axum::{
    body::{Body, to_bytes},
    http::{Request, StatusCode, header},
    response::Response,
};
use nine_dev_site_lib::{assets, switcher};
use tower::ServiceExt;

use crate::{app, data, static_assets};

type TestResult<T = ()> = Result<T, Box<dyn Error>>;

async fn request(method: &str, uri: &str, body: &str, htmx: bool) -> TestResult<Response> {
    let mut builder = Request::builder().method(method).uri(uri);
    if method == "POST" {
        builder = builder.header(header::CONTENT_TYPE, "application/x-www-form-urlencoded");
    }
    if htmx {
        builder = builder.header("HX-Request", "true");
    }
    Ok(app()
        .oneshot(builder.body(Body::from(body.to_owned()))?)
        .await?)
}

async fn html(response: Response) -> TestResult<String> {
    let bytes = to_bytes(response.into_body(), 2 * 1024 * 1024).await?;
    Ok(String::from_utf8(bytes.to_vec())?)
}

fn selected_ids(html: &str) -> Vec<&str> {
    html.split("name=\"selected\" value=\"")
        .skip(1)
        .filter_map(|suffix| suffix.split('"').next())
        .collect()
}

fn selected_form(ids: impl IntoIterator<Item = &'static str>, action: &str) -> String {
    let mut pairs: Vec<_> = ids.into_iter().map(|id| format!("selected={id}")).collect();
    pairs.push(format!("action={action}"));
    pairs.join("&")
}

#[tokio::test]
async fn page_routes_render_complete_documents_and_preserve_navigation() -> TestResult {
    for (route, heading) in [
        ("/agent", "Valorant agents"),
        ("/weapon", "Valorant weapons"),
        ("/about", "Contribute"),
    ] {
        let response = request("GET", route, "", false).await?;
        assert_eq!(response.status(), StatusCode::OK, "{route}");
        assert_eq!(
            response.headers()[header::CONTENT_TYPE],
            "text/html; charset=utf-8"
        );
        assert_eq!(response.headers()[header::CACHE_CONTROL], "no-store");
        assert_eq!(response.headers()[header::VARY], "HX-Request");
        let body = html(response).await?;
        assert!(body.starts_with("<!doctype html>"), "{route}");
        assert!(body.contains(heading), "{route}");
        for link in ["/agent", "/weapon", "/about"] {
            assert!(body.contains(&format!("href=\"{link}\"")));
        }
        assert!(body.contains(&format!("src=\"{}\"", assets::htmx::JS.url)));
        assert!(body.contains(&format!("src=\"{}\"", static_assets::url("app.js"))));
        assert!(!body.contains("/_next/"));
        assert!(!body.contains("vercel-insights"));
    }
    Ok(())
}

#[tokio::test]
async fn root_redirect_health_and_unknown_route_have_correct_statuses() -> TestResult {
    let redirect = request("GET", "/", "", false).await?;
    assert_eq!(redirect.status(), StatusCode::SEE_OTHER);
    assert_eq!(redirect.headers()[header::LOCATION], "/agent");

    let health = request("GET", "/health", "", false).await?;
    assert_eq!(health.status(), StatusCode::OK);
    assert_eq!(html(health).await?, "ok");

    let missing = request("GET", "/missing-page", "", false).await?;
    assert_eq!(missing.status(), StatusCode::NOT_FOUND);
    let body = html(missing).await?;
    assert!(body.starts_with("<!doctype html>"));
    assert!(body.contains("Page not found"));
    Ok(())
}

#[tokio::test]
async fn posts_work_as_full_documents_or_htmx_fragments_without_cache_confusion() -> TestResult {
    for route in ["/agent", "/weapon"] {
        for htmx in [false, true] {
            let response = request("POST", route, "action=roll", htmx).await?;
            assert_eq!(response.status(), StatusCode::OK);
            assert_eq!(response.headers()[header::CACHE_CONTROL], "no-store");
            assert_eq!(response.headers()[header::VARY], "HX-Request");
            let body = html(response).await?;
            assert_eq!(body.contains("<!doctype html>"), !htmx);
            assert_eq!(body.contains("<head>"), !htmx);
            assert_eq!(body.contains("<nav "), !htmx);
            assert!(body.contains(&format!("action=\"{route}\" method=\"post\"")));
            assert!(body.contains(&format!("hx-post=\"{route}\"")));
            assert!(body.contains("hx-swap=\"outerHTML\""));
            assert!(body.contains("hx-disable=\"find fieldset\""));
            assert!(body.contains("hx-status:4xx=\"swap:none\""));
            assert!(body.contains("hx-status:5xx=\"swap:none\""));
        }
    }
    Ok(())
}

#[tokio::test]
async fn initial_pages_select_the_existing_roster_and_shop_and_default_settings() -> TestResult {
    let agents = html(request("GET", "/agent", "", false).await?).await?;
    let agent_ids = selected_ids(&agents);
    assert_eq!(agent_ids.len(), data::agents().count());
    assert!(data::agents().all(|agent| agent_ids.contains(&agent.id)));

    let weapons = html(request("GET", "/weapon", "", false).await?).await?;
    let item_ids = selected_ids(&weapons);
    assert_eq!(item_ids.len(), data::items().count());
    assert!(data::items().all(|item| item_ids.contains(&item.id)));
    assert!(weapons.contains("name=\"armor\" value=\"armor\" checked"));
    assert!(weapons.contains("name=\"loadout\" value=\"both\" checked"));
    assert!(weapons.contains("value=\"9000\" required"));
    Ok(())
}

#[tokio::test]
async fn agent_posts_accept_repeated_ids_and_normalize_unknown_or_duplicate_values() -> TestResult {
    let body = html(
        request(
            "POST",
            "/agent",
            "selected=jett&selected=omen&selected=jett&selected=%3Cscript%3E&action=roll",
            true,
        )
        .await?,
    )
    .await?;
    assert_eq!(selected_ids(&body), ["jett", "omen"]);
    assert!(body.contains(">Jett</h3>") || body.contains(">Omen</h3>"));
    assert!(!body.contains("<script>"));

    let toggled = html(
        request(
            "POST",
            "/agent",
            "selected=jett&selected=omen&action=toggle:jett",
            true,
        )
        .await?,
    )
    .await?;
    assert_eq!(selected_ids(&toggled), ["omen"]);
    assert!(toggled.contains(">Omen</h3>"));
    assert!(toggled.contains("images/roles/icons/Controller."));
    assert!(toggled.contains("height=\"24\" alt=\"\">Controller</p>"));

    for form in ["action=roll", "selected=unknown&action=toggle:unknown"] {
        let empty = html(request("POST", "/agent", form, true).await?).await?;
        assert_eq!(selected_ids(&empty), Vec::<&str>::new());
        assert!(empty.contains(">No Agents Selected</h3>"));
        assert!(!empty.contains("class=\"result-role\""));
    }
    Ok(())
}

#[tokio::test]
async fn agent_categories_fill_partial_groups_then_clear_complete_groups() -> TestResult {
    let filled = html(
        request(
            "POST",
            "/agent",
            "selected=astra&selected=jett&action=category:controllers",
            true,
        )
        .await?,
    )
    .await?;
    let ids = selected_ids(&filled);
    assert_eq!(ids.len(), data::CONTROLLERS.len() + 1);
    assert!(ids.contains(&"jett"));
    assert!(
        data::CONTROLLERS
            .iter()
            .all(|agent| ids.contains(&agent.id))
    );

    let form = selected_form(
        data::CONTROLLERS
            .iter()
            .map(|agent| agent.id)
            .chain(["jett"]),
        "category:controllers",
    );
    let cleared = html(request("POST", "/agent", &form, true).await?).await?;
    assert_eq!(selected_ids(&cleared), ["jett"]);
    assert!(cleared.contains(">Jett</h3>"));
    Ok(())
}

#[tokio::test]
async fn weapon_posts_preserve_multiple_selections_and_the_combined_budget() -> TestResult {
    let form = "selected=bucky&selected=sheriff&selected=heavy-armor&selected=unknown&selected=bucky&armor=naked&loadout=both&money=1650&action=roll";
    let response = request("POST", "/weapon", form, true).await?;
    assert_eq!(response.status(), StatusCode::OK);
    let body = html(response).await?;
    assert_eq!(selected_ids(&body), ["bucky", "heavy-armor", "sheriff"]);
    assert!(body.contains(">Bucky</h3>"));
    assert!(body.contains(">Sheriff</h3>"));
    assert!(!body.contains(">Heavy Armor</h3>"));
    assert!(body.contains("₹1650 spent · ₹0 remaining"));

    let toggled = html(
        request(
            "POST",
            "/weapon",
            "selected=bucky&selected=sheriff&action=toggle:bucky&loadout=primary&armor=naked",
            true,
        )
        .await?,
    )
    .await?;
    assert_eq!(selected_ids(&toggled), ["sheriff"]);
    assert!(toggled.contains("No selected items fit your budget."));
    Ok(())
}

#[test]
fn every_catalog_image_has_a_size_and_a_double_density_variant() -> TestResult {
    let agents = data::agents().flat_map(|agent| [agent.icon(), agent.portrait()]);
    let items = data::ITEM_CATEGORIES
        .iter()
        .flat_map(|group| group.items)
        .map(data::Item::image);
    let roles = ["Controller", "Duelist", "Initiator", "Sentinel"]
        .map(|role| data::Image::new(&format!("images/roles/icons/{role}")));
    for image in agents.chain(items).chain(roles) {
        assert_ne!(image.src, "/static/missing");
        assert!(image.width > 0 && image.height > 0, "{}", image.src);
        let src_2x = image
            .src_2x
            .ok_or_else(|| format!("{} has no @2x", image.src))?;
        assert!(src_2x.contains("%402x."), "{src_2x}");
    }
    Ok(())
}

#[tokio::test]
async fn loadout_results_size_sidearms_and_armor_below_primaries() -> TestResult {
    let form = "selected=sheriff&selected=vandal&selected=regen-shield&armor=armor&loadout=both&money=9000&action=roll";
    let body = html(request("POST", "/weapon", form, true).await?).await?;
    let loadout = body
        .split("class=\"item-pool\"")
        .next()
        .ok_or("missing loadout")?;
    for (id, kind, folder) in [
        ("sheriff", "sidearm", "sidearms/icons/"),
        ("vandal", "primary", "primaries/portraits/"),
        ("regen-shield", "armor", "armors/icons/"),
    ] {
        let item = data::ITEM_CATEGORIES
            .iter()
            .flat_map(|group| group.items)
            .find(|item| item.id == id)
            .ok_or("missing catalog item")?;
        let image = item.image();
        let src_2x = image.src_2x.ok_or("missing @2x variant")?;
        assert!(image.src.contains(folder), "{}", image.src);
        assert!(loadout.contains(&format!("class=\"loadout-item loadout-item-{kind}\"")));
        assert!(loadout.contains(&format!(
            "src=\"{}\" srcset=\"{src_2x} 2x\" width=\"{}\" height=\"{}\"",
            image.src, image.width, image.height
        )));
    }
    Ok(())
}

#[tokio::test]
async fn weapon_category_buttons_fill_partial_groups_then_clear_complete_groups() -> TestResult {
    let filled = html(
        request(
            "POST",
            "/weapon",
            "selected=ghost&selected=bucky&action=category:sidearms",
            true,
        )
        .await?,
    )
    .await?;
    let ids = selected_ids(&filled);
    assert_eq!(ids.len(), data::SIDEARMS.len() + 1);
    assert!(ids.contains(&"bucky"));
    assert!(data::SIDEARMS.iter().all(|item| ids.contains(&item.id)));

    let form = selected_form(
        data::SIDEARMS.iter().map(|item| item.id).chain(["bucky"]),
        "category:sidearms",
    );
    let cleared = html(request("POST", "/weapon", &form, true).await?).await?;
    assert_eq!(selected_ids(&cleared), ["bucky"]);
    Ok(())
}

#[tokio::test]
async fn empty_weapon_selections_keep_classic_fallback_only_in_supported_modes() -> TestResult {
    for mode in ["both", "primary", "sidearm", "weapon"] {
        let body = html(
            request(
                "POST",
                "/weapon",
                &format!("selected=unknown&armor=naked&loadout={mode}&money=0&action=roll"),
                true,
            )
            .await?,
        )
        .await?;
        assert_eq!(selected_ids(&body), Vec::<&str>::new());
        assert_eq!(body.contains(">Classic</h3>"), mode != "primary");
        assert_eq!(
            body.contains("No selected items fit your budget."),
            mode == "primary"
        );
        assert!(body.contains("₹0 spent · ₹0 remaining"));
    }
    Ok(())
}

#[tokio::test]
async fn budgets_are_clamped_and_invalid_form_values_are_rejected() -> TestResult {
    for (money, normalized) in [("-800", "0"), ("10000", "9000")] {
        let response = request(
            "POST",
            "/weapon",
            &format!("money={money}&armor=naked&loadout=primary"),
            true,
        )
        .await?;
        assert_eq!(response.status(), StatusCode::OK);
        let body = html(response).await?;
        assert!(body.contains(&format!("value=\"{normalized}\" required")));
        assert!(body.contains(&format!("₹0 spent · ₹{normalized} remaining")));
    }
    for form in [
        "armor=invalid",
        "loadout=invalid",
        "money=abc",
        "money=1.5",
        "money=999999999999999999999999",
        "armor=armor&armor=naked",
    ] {
        let response = request("POST", "/weapon", form, true).await?;
        assert_eq!(
            response.status(),
            StatusCode::UNPROCESSABLE_ENTITY,
            "{form}"
        );
    }
    let too_large = format!("selected={}", "x".repeat(17 * 1024));
    let response = request("POST", "/agent", &too_large, true).await?;
    assert_eq!(response.status(), StatusCode::PAYLOAD_TOO_LARGE);
    Ok(())
}

#[tokio::test]
async fn shared_assets_in_the_about_page_serve_the_library_bytes() -> TestResult {
    let page = html(request("GET", "/about", "", false).await?).await?;
    for (asset, attribute, fragment) in [
        (&switcher::JS, "src", ""),
        (&assets::theme::PALETTE, "href", ""),
        (&switcher::CSS, "href", ""),
        (&assets::htmx::JS, "src", ""),
        (&assets::icons::GITHUB, "href", "#icon"),
        (&assets::icons::DISCORD, "href", "#icon"),
    ] {
        assert!(page.contains(&format!("{attribute}=\"{}{fragment}\"", asset.url)));
        let response = request("GET", asset.url, "", false).await?;
        assert_eq!(response.status(), StatusCode::OK, "{}", asset.url);
        assert_eq!(response.headers()[header::CONTENT_TYPE], asset.content_type);
        assert_eq!(
            response.headers()[header::CACHE_CONTROL],
            "public, max-age=31536000, immutable"
        );
        let body = to_bytes(response.into_body(), 2 * 1024 * 1024).await?;
        assert_eq!(body.as_ref(), asset.bytes);
    }
    assert!(page.contains("Copyright (c) 2021 Catppuccin"));
    assert!(page.contains("/fonts/NOTICE.txt"));
    Ok(())
}

#[tokio::test]
async fn fingerprinted_assets_are_immutable_and_stale_paths_fail() -> TestResult {
    for (source, content_type) in [
        ("app.css", "text/css"),
        ("app.js", "javascript"),
        ("tooltips.js", "javascript"),
        ("images/agents/portraits/Jett.png", "image/png"),
        ("images/armors/icons/Heavy Armor.png", "image/png"),
    ] {
        let uri = static_assets::url(source);
        let response = request("GET", uri, "", false).await?;
        assert_eq!(response.status(), StatusCode::OK, "{uri}");
        assert!(
            response.headers()[header::CONTENT_TYPE]
                .to_str()?
                .contains(content_type)
        );
        assert_eq!(
            response.headers()[header::CACHE_CONTROL],
            "public, max-age=31536000, immutable"
        );
        assert!(!response.headers().contains_key(header::ETAG));
        let bytes = to_bytes(response.into_body(), 2 * 1024 * 1024).await?;
        assert!(!bytes.is_empty());
        if content_type == "image/png" {
            assert!(bytes.starts_with(b"\x89PNG\r\n\x1a\n"));
        }

        let hash = uri.rsplit('.').nth(1).ok_or("missing asset fingerprint")?;
        let stale = uri.replace(hash, "0000000000000000");
        assert_eq!(
            request("GET", &stale, "", false).await?.status(),
            StatusCode::NOT_FOUND
        );
        assert_eq!(
            request(
                "GET",
                &format!("/{}", source.replace(' ', "%20")),
                "",
                false
            )
            .await?
            .status(),
            StatusCode::NOT_FOUND
        );
    }
    Ok(())
}

#[tokio::test]
async fn stylesheet_uses_immutable_fonts_and_old_font_urls_still_revalidate() -> TestResult {
    let stylesheet = html(request("GET", static_assets::url("app.css"), "", false).await?).await?;
    for name in [
        "mulish-latin",
        "mulish-latin-italic",
        "oswald-latin-700",
        "source-code-pro-regular",
    ] {
        let source = format!("fonts/{name}.woff2");
        let url = static_assets::url(&source);
        assert!(url.starts_with("/static/fonts/") && stylesheet.contains(url));
        let response = request("GET", url, "", false).await?;
        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(response.headers()[header::CONTENT_TYPE], "font/woff2");
        assert_eq!(
            response.headers()[header::CACHE_CONTROL],
            nine_dev_site_lib::serving::IMMUTABLE
        );
        let bytes = to_bytes(response.into_body(), 128 * 1024).await?;
        assert!(bytes.starts_with(b"wOF2"));
        let alias = request("GET", &format!("/{source}"), "", false).await?;
        assert_eq!(alias.status(), StatusCode::OK);
        assert!(alias.headers().contains_key(header::ETAG));
        assert_eq!(
            alias.headers()[header::CACHE_CONTROL],
            "public, max-age=0, must-revalidate"
        );
        assert_eq!(to_bytes(alias.into_body(), bytes.len()).await?, bytes);
    }
    Ok(())
}

#[tokio::test]
async fn stable_browser_assets_revalidate() -> TestResult {
    let uri = "/favicon.svg";
    let response = request("GET", uri, "", false).await?;
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers()[header::CACHE_CONTROL],
        "public, max-age=0, must-revalidate"
    );
    let etag = response.headers()[header::ETAG].to_str()?.to_owned();
    let conditional = Request::builder()
        .method("HEAD")
        .uri(uri)
        .header(header::IF_NONE_MATCH, format!("\"old\", W/{etag}"))
        .body(Body::empty())?;
    let cached = app().oneshot(conditional).await?;
    assert_eq!(cached.status(), StatusCode::NOT_MODIFIED);
    assert_eq!(cached.headers()[header::ETAG], etag);
    assert_eq!(
        cached.headers()[header::CACHE_CONTROL],
        "public, max-age=0, must-revalidate"
    );
    assert!(to_bytes(cached.into_body(), 1024).await?.is_empty());
    let stale = app()
        .oneshot(
            Request::get(uri)
                .header(header::IF_NONE_MATCH, "\"stale\"")
                .body(Body::empty())?,
        )
        .await?;
    assert_eq!(stale.status(), StatusCode::OK);
    assert_eq!(stale.headers()[header::ETAG], etag);
    Ok(())
}

#[tokio::test]
async fn encoded_asset_paths_are_matched_once() -> TestResult {
    let url = static_assets::url("images/armors/icons/Heavy Armor.png");
    assert!(url.contains("Heavy%20Armor."));
    let head = request("HEAD", &format!("{url}?download=1"), "", false).await?;
    assert_eq!(head.status(), StatusCode::OK);
    assert!(to_bytes(head.into_body(), 0).await?.is_empty());
    let miss = request("GET", &url.replace("%20", "%2520"), "", false).await?;
    assert_eq!(miss.status(), StatusCode::NOT_FOUND);
    assert!(!miss.headers().contains_key(header::CACHE_CONTROL));
    assert!(to_bytes(miss.into_body(), 0).await?.is_empty());
    Ok(())
}

#[tokio::test]
async fn static_routes_never_expose_source_files_or_parent_directories() -> TestResult {
    for uri in [
        "/Cargo.toml",
        "/src/main.rs",
        "/.env",
        "/.git/config",
        "/../Cargo.toml",
        "/%2e%2e/Cargo.toml",
        "/images/%2e%2e/%2e%2e/Cargo.toml",
        "/images/does-not-exist.png",
    ] {
        let response = request("GET", uri, "", false).await?;
        assert_eq!(response.status(), StatusCode::NOT_FOUND, "{uri}");
        let body = html(response).await?;
        assert!(body.contains("Page not found"), "{uri}");
        assert!(!body.contains("[dependencies]"), "{uri}");
    }
    Ok(())
}
