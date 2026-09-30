use std::{
    io::Write,
    path::{Path, PathBuf},
    process::Command,
};

use sha2::{Digest, Sha256};

const HEX_DIGITS: &[u8; 16] = b"0123456789abcdef";

fn main() -> Result<(), Box<dyn std::error::Error>> {
    println!("cargo:rerun-if-changed=public");
    println!("cargo:rerun-if-changed=src/style");

    let output = Command::new("tailwindcss")
        .args([
            "-i",
            "src/style/main.css",
            "-o",
            "public/app.css",
            "--minify",
        ])
        .output()?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let stdout = String::from_utf8_lossy(&output.stdout);
        return Err(format!("tailwindcss build failed:\n{stdout}\n{stderr}").into());
    }

    let root = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR")?).join("public");
    let output = PathBuf::from(std::env::var("OUT_DIR")?).join("image_hashes.tsv");
    let mut images = Vec::new();
    collect(&root, &root, &mut images)?;
    images.sort_unstable();

    let mut index = std::fs::File::create(output)?;
    for (path, hash) in images {
        writeln!(index, "{path}\t{hash}")?;
    }

    Ok(())
}

fn collect(
    root: &Path,
    dir: &Path,
    images: &mut Vec<(String, String)>,
) -> Result<(), Box<dyn std::error::Error>> {
    for entry in std::fs::read_dir(dir)? {
        let path = entry?.path();
        if path.is_dir() {
            collect(root, &path, images)?;
            continue;
        }
        let source = path
            .strip_prefix(root)?
            .to_str()
            .ok_or("asset path must be UTF-8")?
            .replace('\\', "/");
        if source
            .rsplit('/')
            .next()
            .is_some_and(|name| name.starts_with('.'))
        {
            continue;
        }
        if source.contains(['\t', '\n']) {
            return Err(format!("unsupported asset path: {source}").into());
        }
        let digest = Sha256::digest(std::fs::read(&path)?);
        let mut hash = String::with_capacity(16);
        for byte in &digest[..8] {
            hash.push(char::from(HEX_DIGITS[usize::from(byte >> 4)]));
            hash.push(char::from(HEX_DIGITS[usize::from(byte & 0x0f)]));
        }
        if source.starts_with("images/") {
            images.push((source, hash));
        } else {
            println!("cargo:rustc-env=ASSET_HASH_{source}={hash}");
        }
    }
    Ok(())
}
