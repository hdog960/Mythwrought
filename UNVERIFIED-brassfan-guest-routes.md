# UNVERIFIED installed Brassfan guest routes

Qualified base `25c8faa75bc9baae6788b751b90644373c1caa98`, canonical sequence 1059, still runs exact v922 `f94a3172a6f7aaa1800a9e13f0bc449c8f5b75e9`. This recovery adds a native fixture and a targeted installed test. It uses the three exact reviewed Brassfan inns on seeds 28473, 29705 and 30231, from Builder `adcdef7351e4c18a0129c50624cad4f7889e828b` and original version `862051aa1c7d94e58916dc48caedacea4254907f02fcb3da9010d9e6c13d162d`.

The frozen Civilization auditor expected the three preliminary stage hashes. The receiving audit reads each current review and requires its exact paired native scope and paving digest. All nine original beds, source poses, candidate door lanes, both controller results and exact waypoint hashes matched the frozen report under the three currently approved stages. Each site has separate west, middle and east courses of 37, 38 and 44 positions. The native fixture SHA-256 is `db0a95c6fddeaa59846716f25e32904bf244f8a42dfae83971d10499f74c272a`.

```sh
source_version=862051aa1c7d94e58916dc48caedacea4254907f02fcb3da9010d9e6c13d162d
gzip -dc "assets/civilization/seed28473-v55-brassfan/$source_version.json.gz" > /tmp/brassfan-exact-original.json
node tools/civilization/audit-v55-brassfan-guest-routes.mjs BUILDER_CHECKOUT /tmp/brassfan-exact-original.json \
  assets/civilization/seed28473-v55-brassfan/paving.json.gz assets/civilization/seed29705-v55-brassfan/paving.json.gz \
  assets/civilization/seed30231-v55-brassfan/paving.json.gz > /tmp/brassfan-guest-route-fixtures.json
```

Use exact v922 on loopback with the pinned local Playwright and all original runtime assets. Run each seed separately. The test stages the original passable inn entrance and walks to every bed and back through stock Survival. It verifies exact cold settlement receipts, terrain, beds and the prior schema-1 save with the origin disconnected. Installed results remain pending. Paid lodging requires the authorized currency, tariff and room entitlement. Ordinary CIV remains zero out of 150.

```sh
VEILREACH_ORIGIN=http://127.0.0.1:4173/ \
  BRASSFAN_SEED=29705 BRASSFAN_GUEST_ROUTES=docs/developer-checkpoints/evidence/2026-12-13/v922-business-brassfan-guest-route-fixtures.json \
  BRASSFAN_STOCK_REPORT=/tmp/brassfan-installed-29705.json CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  node tests/civ-reviewed-brassfan-browser.mjs
```
