# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Added

- Portable Docker and Railway deployment with a health endpoint.
- Rust tests for randomization, form handling, and embedded assets.
- Keyboard-accessible category selection and responsive layouts.

### Changed

- Migrated to Rust, Axum, Askama, and HTMX with embedded assets and plain CSS.
- Replaced the Bun CI gate with Rust formatting, Clippy, and tests.

### Fixed

- Disabled armor no longer consumes the weapon budget.
- Weapon category headings now toggle their items.
- Empty agent selections display guidance without a missing image.

### Removed

- Next.js, React, TypeScript, Tailwind build tooling, and Vercel integrations.

## [2.4.0] - 2026-05-27

### Added

- Add tooltips to loadout setting labels

### Changed

- Optimized weapon images

## [2.3.0] - 2026-05-25

### Added

- Any weapon loadout option

### Changed

- Updated weapon state to be more type safe

## [2.2.0] - 2026-05-24

### Added

- Add new agent Miks

### Changed

- Optimize agent images

## [2.0.0] - 2026-03-18

### Added

- Randomize entire loadout
- Save loadout settings to local storage

### Changed

- Catppuccin theme
- Major style updates
- Named type now has icon
- Agent type extends Named and has portrait
- Buyable type extends Named and has price
- Armor type extends Buyable
- Primary type extends Buyable
- Sidarm type extends Buyable
- Weapon page formatted like in-game buy menu
