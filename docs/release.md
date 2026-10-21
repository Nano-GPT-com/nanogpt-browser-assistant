# Browser Extension Release

Release packages are built from the browser-specific folders:

- Chrome: `Chrome extension/versions/version-<manifest version>.zip`
- Firefox: `Firefox extension/versions/version-<manifest version>.zip`

## Manual Store Uploads

- Chrome Web Store Developer Dashboard: https://chrome.google.com/webstore/devconsole
- Firefox Add-ons Developer Hub: https://addons.mozilla.org/en-US/developers/

## GitHub Actions Release

Run the `Release browser extensions` workflow manually from GitHub Actions.

Inputs:

- `target`: `chrome`, `firefox`, or `both`.
- `chrome_action`: `upload` uploads a package for review; `publish` calls the publish endpoint after upload.
- `firefox_channel`: `listed` for the public AMO listing; `unlisted` for signed self-distribution.
- `dry_run`: keep this enabled to build and verify without submitting to the stores.

Required repository secrets for Chrome:

- `CHROME_EXTENSION_ID`
- `CHROME_PUBLISHER_ID`
- `CHROME_SERVICE_ACCOUNT_JSON`

Required repository secrets for Firefox:

- `AMO_JWT_ISSUER`
- `AMO_JWT_SECRET`

Chrome uses the Chrome Web Store API v2 with a Google Cloud service account. Firefox uses Mozilla's `web-ext sign` command against the Add-ons API.

## Local Verification

```sh
npm ci
npm run build:all
npm test
```

To test the release wrappers without submitting:

```sh
DRY_RUN=true npm run release:chrome
DRY_RUN=true npm run release:firefox
```

## Security maintenance (2026-10-21)

Chrome 1.0.16 and Firefox 1.0.14 render blocked-site entries with `textContent`
instead of interpolating user input into HTML. Ordinary domain display and
add/remove behavior are preserved. Floating icons use DOM image creation with
the same extension-local image URL. No permissions, storage schema, API behavior
or shortcuts change. The development dependency `web-ext` moves within major 10
to 10.8.0, with a refreshed npm lockfile.

Both builds and all 23 tests pass, including regression tests for literal
HTML-like blocked-site input and add/remove behavior in both browser popups.
Firefox lint reports zero errors and one existing warning for the missing
`data_collection_permissions` declaration. Resolve that declaration against the
actual store policy before a submission requires it; this patch does not invent
consent metadata or change the extension's data handling.

The full development audit still reports GHSA-86w9-cpqp-85rv in `node-forge`
1.4.0 through `web-ext` → `@devicefarmer/adbkit`; npm also marks both dependents.
The advisory has no published patched version as of this check. These Node
packages are absent from the browser ZIPs; `npm audit --omit=dev` reports zero.
Do not use `npm audit fix --force`: its proposed web-ext 5 downgrade changes the
release tooling's major version. Revisit the Android tooling dependency when
an upstream fix becomes available. Building these archives does not submit them
to the stores or update installed browser copies.

Advisory: https://github.com/advisories/GHSA-86w9-cpqp-85rv
