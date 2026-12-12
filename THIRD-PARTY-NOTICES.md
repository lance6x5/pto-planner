# Third-party notices

Bridgewise bundles the following third-party files. Each keeps its own license.

## Fonts

Self-hosted in `src/fonts/` (latin subset, woff2), taken from the Fontsource packages `@fontsource/b612` and `@fontsource/b612-mono`. Both families are licensed under the **SIL Open Font License, Version 1.1** (https://openfontlicense.org). B612 was designed by Intactile Design for Airbus.

| File | Family, weight | Source package | SHA-256 |
|---|---|---|---|
| `b612-latin-400-normal.woff2` | B612 Regular | @fontsource/b612 5.3.1 | `a96e47feaec40f5b53b6c8e941e87ba7732d7935d47f2a554223585f36c6785d` |
| `b612-latin-700-normal.woff2` | B612 Bold | @fontsource/b612 5.3.1 | `95f39db174588831100e7e32a0329d4f91952a6c28f2fd91f207951e3a8c6788` |
| `b612-mono-latin-400-normal.woff2` | B612 Mono Regular | @fontsource/b612-mono 5.3.1 | `36316fb226f98c51db117b8ba357316013a610a1d0f7607d2af73ea3f9194848` |
| `b612-mono-latin-700-normal.woff2` | B612 Mono Bold | @fontsource/b612-mono 4.5.0 | `d2bf0242fdd262cb0bc625a102bc331bfa8299cb67a264c14e1c93cf5276b5d8` |

The fonts may be used, bundled and redistributed with this app under the OFL; they may not be sold on their own. The OFL text: https://openfontlicense.org/open-font-license-official-text/

## npm dependencies

React, React DOM and lz-string (MIT) are bundled into the built app by Vite. Their license texts ship in their packages under `node_modules/` after `npm install`.
