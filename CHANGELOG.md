# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-05

### Changed

- Declared for the United States and Canada only (`countries: ["US", "CA"]`):
  the Gladys catalog of an instance located elsewhere no longer lists it in its
  browse views (the search still finds it). Requires Gladys 5.3.0 or later.

## [1.1.0] - 2026-12-02

### Added

- Genie Aladdin Connect cloud client (email and password, token kept in memory) and one Gladys device per garage door: open/close, "open" sensor and backup battery level.
- Scene trigger "Garage door opened or closed", scene actions "Open a garage door" and "Close a garage door", and the "Garage doors" dashboard widget.
- "Test the connection" action, status reported in Gladys, documentation and cover in English, French, German and Spanish.

### Changed

- Removed the demonstration devices and the Open-Meteo weather example of the template; the integration is cloud only.
- The SDK is at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-genie-aladdin-connect/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-genie-aladdin-connect/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-genie-aladdin-connect/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-genie-aladdin-connect/releases/tag/v1.1.0
