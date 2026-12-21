---
name: verify
description: Drive the Communo front app end-to-end to verify a change — auth, navigation, downloads — using the repo's Playwright harness against the local dev stack.
---

# Verify a front change against the running dev stack

## Prerequisites

- Back stack up: `make -C ../back up` (API on http://localhost:4242)
- Front dev server up (Docker): `make up` (http://localhost:3000, hot-reloads your changes)

## Run an ad-hoc Playwright spec

Write a temporary spec in `e2e/specs/<name>.spec.ts` (delete it afterwards), then:

```bash
E2E_SKIP_RELOAD=1 E2E_NO_WEBSERVER=1 make -B e2e PW_ARGS='<name>.spec.ts --project=chromium --reporter=line'
```

Gotchas:

- `make -B` is required: the `e2e/` directory shadows the `e2e` make target (not in .PHONY).
- `E2E_SKIP_RELOAD=1` is REQUIRED unless you intend to TRUNCATE the dev DB — the default globalSetup reloads fixtures destructively.
- `E2E_NO_WEBSERVER=1` reuses the already-running front instead of spawning `pnpm dev` on the host.
- Auth is automatic: the `setup` project logs in as `leny@communo.app` (see `e2e/fixtures/test-data.ts`) and persists the session to `e2e/.auth/user.json`.
- Failure artifacts (screenshot + error-context.md) land in `test-results/`.

## Inspect dev data read-only (find an entity to test against)

```bash
cd ../back && docker compose exec -T database sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -c "<SELECT …>"'
```

The dev DB is NOT the e2e fixtures — verify an entity exists before pointing a spec at it.

## Exercise pure front logic outside the app (SVG/canvas/pdf utils)

Bundle a single module and run it with host node (no aliases in the module):

```bash
node_modules/.bin/esbuild src/path/to/util.ts --bundle --format=cjs --platform=node --outfile=/tmp/util.cjs
node -e 'const m = require("/tmp/util.cjs"); …'
```

Rasterize an SVG for visual inspection: `google-chrome --headless --disable-gpu --no-sandbox --screenshot=out.png --window-size=W,H file.svg`.
Decode a QR code: download jsQR single-file build, extract pixels with `require('<front>/node_modules/sharp')`.
