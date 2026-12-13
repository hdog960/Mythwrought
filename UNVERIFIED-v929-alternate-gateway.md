# Unverified v929 alternate Verdant gateway admission

The exact integrated base is v928 at `384d84bc5fa73fd4f12181cbdda725ed935b9b07`. The ordinary local Alpha Preview accepted typed seed 38612 but did not select its established v104 gateway profile. The documented reviewed gateway route requires that original profile. The exact failed browser replay preserved the observed seed and timed out waiting for v104.

This candidate lets the ordinary local Alpha Preview select the existing alternate Verdant gateway for an unused seed 38612. It uses the established gateway catalogue. Explicit alternate profiles and previously stored worlds use the existing admission rules. The preview host remains local. The rebuilt release is `20261213-alternate-verdant-admission-rc1` with the original 1,251 manifest entries and SHA-256 `c6f3db21946665d07de20fa07b4189d1b0e4bfdf0fde54956a3ddb41306a6c53`.

```sh
node scripts/ci/build-stage-cache-manifest.mjs --check
node tools/devkit/preview.mjs 4182
```

With the exact candidate serving locally, use the existing grounded 312-position native route from stock spawn. The installed replay must use typed New World from the plain Alpha Preview, collect the original relic, cold launch with the origin disconnected, return to the pedestal and refuse the duplicate. It also reopens an existing v48 slot on the same seed without changing its profile or saved terrain.

```sh
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4182/ \
  AETHERWILDS_STOCK_GATEWAY=docs/developer-checkpoints/evidence/2026-12-13/v928-business-alternate-verdant-stock-native.json.gz \
  AETHERWILDS_SURVEY_REPORT=/tmp/mythwrought-v929-alternate-verdant-installed.json \
  node tests/aetherwilds-surveyed-gateway-browser.mjs --plain-preview --verify-existing-stock-profile
```
