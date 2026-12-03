# Changelog

All notable changes to Bridgewise (repo: `pto-planner`) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.4.1] - 2026-12-02

### Security
- Upgraded the development build and test tooling to clear all open Dependabot alerts (none of this ships in the app itself):
  - vite 7.3.8: GHSA-587h-7wmj-h5pm, GHSA-4w7w-66w2-5vf9, GHSA-698v-4r3x-3vcv, GHSA-9jrq-w75r-8gcw, GHSA-fx2h-pf6j-xcff, GHSA-r825-w8mm-5pxw, GHSA-rq7h-c2jc-7f22, GHSA-v6wh-96g9-6wx3.
  - esbuild 0.28 (via vite): GHSA-67mh-4wv8-2f99.
  - vitest and @vitest/mocker 5.1.2: GHSA-5xrq-8626-4rwp, GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8.
  - tinypool (GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr): no longer installed, since Vitest 5 does not use it.
  - vite-plugin-pwa 1.3.0 and @vitejs/plugin-react 5.
- Pinned the service-worker build's transitive `glob` to 14.0.7 with npm `overrides`. That brings in minimatch 11.0.10 (GHSA-g3hv-75wg-m249) and fixes glob GHSA-3g3m-2fjr-6pw4. The offline precache list is unchanged.

## [1.4.0] - 2026-11-27

### Added
- "Install app" button in the header. It appears only when the browser can install the app and it isn't installed yet (Chrome, Edge, Android), shows "Share > Add to Home Screen" steps on iPhone/iPad, and disappears once installed.

## [1.3.1] - 2026-11-27

### Changed
- Footer studio credit now uses the Silverlight DevTech company mark (the "47 Ag" periodic-table tile), replacing the interim crescent mark.

## [1.3.0] - 2026-11-27

### Added
- `LICENSE.md`: the PolyForm Noncommercial License 1.0.0, with the `Required Notice: Copyright 2026 Silverlight DevTech` line. Earlier versions had no license file (all rights reserved).
- Studio credit in the app footer: Silverlight DevTech mark (`public/silverlight-mark.svg`), "© 2026 Silverlight DevTech", a "Noncommercial license" link to `LICENSE.md`, and a "More apps" link to the apps homepage (https://lance6x5.github.io/).
- `author` and `copyright` meta tags in `index.html`.
- README: studio credit line, "License" and "Trademarks" sections; CONTRIBUTING: "Licensing of contributions".

### Changed
- Licensed under the PolyForm Noncommercial License 1.0.0 (source-available; commercial use requires a separate license from Silverlight DevTech). `package.json` now sets `"license": "PolyForm-Noncommercial-1.0.0"` and `"author": "Silverlight DevTech"`.

## [1.2.0] - 2026-11-27

### Added
- Anonymous visit counter in the app footer (e.g. "12,345 visits"), powered by the open-source [Abacus](https://github.com/JasonLovesDoggo/abacus) counter (`src/lib/visits.js`). Counts one page load per browser session (later loads only read the total), sends no cookies or app data, is skipped on localhost and when Do Not Track / Global Privacy Control is on, times out after 4 seconds, and shows nothing if the counter is unavailable.
- The PWA service worker never caches counter requests (Workbox `NetworkOnly` rule).
- Visits badge and a "Privacy & analytics" section in the README.
- Unit tests for the visit counter.

## [1.1.1] - 2026-11-27

### Fixed
- Replaced leftover "PTO Planner" branding with "Bridgewise" in the `.ics` calendar export (`PRODID:-//Bridgewise//EN`), the backup-import error message, and the JSON backup filename (`bridgewise-backup-YYYY-MM-DD.json`). Internal storage keys are unchanged, so saved data is kept, and backups from earlier versions still import.
- `public/logo.svg` wordmark and tagline are now readable on dark backgrounds (e.g. GitHub dark mode) via a `prefers-color-scheme: dark` style inside the SVG.

## [1.1.0] - 2026-11-27

### Added
- Branding: the app is now **Bridgewise** — "Bridge the gaps. Maximize your time off." Used in the page title, meta description, app header, PWA manifest and README.
- Original SVG logo (arch bridge over a rising sun) with wordmark (`public/logo.svg`), plus a new favicon and PWA icons (192px, 512px, maskable 512px, Apple touch icon) derived from the logo mark.
- Teal and sunrise-amber brand palette wired into the existing CSS theme variables for both light and dark mode.
- App version shown in the footer (`Bridgewise v1.1.0`), injected at build time from `package.json` via `__APP_VERSION__`.
- In-app feedback: "Report a bug" and "Request a feature" links in the footer open a pre-filled GitHub issue (app version and browser info only, no app data) in a new tab.
- GitHub issue forms for bug reports and feature requests (labelled `bug`/`enhancement` + `triage`), and `CONTRIBUTING.md` describing the triage flow.
- This changelog and a Versioning section in the README.

## [1.0.0] - 2026-11-27

### Added
- React + Vite PWA, hosted on GitHub Pages, that runs entirely in the browser.
- Inputs for year, PTO balance (half days allowed), custom workweek, company holidays, blackout dates and must-include dates.
- Holiday entry by hand, pasted lists, CSV import, or one-click US federal holidays, with an "observed on nearest workday" option.
- Suggestion engine with two strategies (fewest PTO for long weekends; one or two big vacations), ranked by days off, PTO used and efficiency; handles year boundaries and leap years.
- Full-year, keyboard-accessible, color-coded calendar with a click-to-paint brush, and Accept / Dismiss on suggestions with a live summary.
- Named profiles stored in IndexedDB, share-by-URL (lz-string compressed), `.ics` export, JSON backup/restore and reset.
- Offline support, light and dark mode, responsive layout.
- GitHub Actions workflow that tests, builds and deploys to GitHub Pages.

[Unreleased]: https://github.com/lance6x5/pto-planner/compare/v1.4.1...HEAD
[1.4.1]: https://github.com/lance6x5/pto-planner/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/lance6x5/pto-planner/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/lance6x5/pto-planner/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/lance6x5/pto-planner/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/lance6x5/pto-planner/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/lance6x5/pto-planner/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/lance6x5/pto-planner/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/lance6x5/pto-planner/releases/tag/v1.0.0
