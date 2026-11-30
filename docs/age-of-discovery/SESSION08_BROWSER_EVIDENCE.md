# Session 08 — overview browser evidence

Chromium 144.0.7559.96, Playwright Python, headless Chromium with mobile/touch emulation. Node v22.16.0 syntax check on copied render function. Source: adventure-overview.mjs blob6234c920f3bafa21ff46943ea84698e813f43109. Extracted mountAdventureOverview function (removed export keyword and trailing newline) length1583 characters, FNV-1a32 879f7225 in both retrieved GitHub source and local copy; fingerprint comparison is not cryptographic full-file authentication. CSS exact Git blob9bc3a30ef13d51b6d14e1e9a6f208b2e4922dd6c independently verified using git hash-object. Minimal HTML viewport meta and root, controlled readOverview fixture.

| viewport | result |
| --- | --- |
| 667x375 | 11/11 |
| 844x390 | 11/11 |
| 956x440 | 11/11 |

Checks per viewport: mounted region, cave and biome counts, completed quest label, balance label, 44px minimum refresh button width and height, no document horizontal overflow, real touch refresh to absent balance, touch refresh to unavailable overview, disposal and refresh cannot remount, no page errors. 33/33. Read-model source separately exercised in isolated V8 (10/10). Fixture data is not actual discovered game progress, currency or wallet. This is not native game, real WebKit, physical iPhone, offline installed PWA or IndexedDB qualification. Prior commerce UI/CSS unchanged; do not rerun historical39 checks merely for this new independent overview.
