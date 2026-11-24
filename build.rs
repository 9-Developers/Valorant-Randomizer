use std::path::{Path, PathBuf};

use nine_dev_site_build::{
    catalog::{
        self,
        Registration::{Directory, File, Revalidate},
    },
    tailwind::{self, FontFace},
};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    for input in ["src/style", "templates", "public"] {
        println!("cargo:rerun-if-changed={input}");
    }

    let out = PathBuf::from(std::env::var_os("OUT_DIR").ok_or("missing OUT_DIR")?);
    tailwind::write_catppuccin_aliases(Path::new("src/style/catppuccin.aliases.css"))?;
    let root = Path::new("public");
    let fonts = [
        ("Mulish", "fonts/mulish-latin.woff2", "normal", "200 900"),
        (
            "Mulish",
            "fonts/mulish-latin-italic.woff2",
            "italic",
            "200 900",
        ),
        ("Oswald", "fonts/oswald-latin-700.woff2", "normal", "700"),
        (
            "Source Code Pro",
            "fonts/source-code-pro-regular.woff2",
            "normal",
            "400",
        ),
    ]
    .map(|(family, source, style, weight)| FontFace {
        family,
        source,
        style,
        weight,
    });
    tailwind::write_font_faces(root, Path::new("src/style/fonts.generated.css"), &fonts)?;
    tailwind::compile(
        Path::new("src/style/main.css"),
        Path::new("public/app.css"),
        &out.join("app.css"),
    )?;

    let mut assets = vec![
        Directory("images"),
        File("app.css"),
        File("app.js"),
        File("theme-preference.js"),
        File("tooltips.js"),
        Revalidate("apple-touch-icon.png", "/apple-touch-icon.png"),
        Revalidate("favicon-96x96.png", "/favicon-96x96.png"),
        Revalidate("favicon.ico", "/favicon.ico"),
        Revalidate("favicon.svg", "/favicon.svg"),
        Revalidate("fonts/NOTICE.txt", "/fonts/NOTICE.txt"),
        Revalidate("site.webmanifest", "/site.webmanifest"),
        Revalidate(
            "web-app-manifest-192x192.png",
            "/web-app-manifest-192x192.png",
        ),
        Revalidate(
            "web-app-manifest-512x512.png",
            "/web-app-manifest-512x512.png",
        ),
    ];
    let aliases = fonts.each_ref().map(|face| format!("/{}", face.source));
    for (face, alias) in fonts.iter().zip(&aliases) {
        assets.extend([File(face.source), Revalidate(face.source, alias)]);
    }
    catalog::write(root, &out.join("public_assets.rs"), &assets)?;
    Ok(())
}
