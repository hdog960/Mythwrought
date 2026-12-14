# Yarrowbrook interrupted Pack 5 continuation

The native reproduction opens Yarrowbrook with all 14 original furnishings. The archived gzip digest is `e73203ab1154ec39772c42490eafb046818fb95495fa89e2ca823d306b01f4d2`. The test checks the exact paving record digest `28467aec7f12c180be77dbb805040f097ccc3364061e4b3a8bd9b404bf8e104e`. The source is the ordinary settlement on seed `-1777979795`, region `-2,0`, generator `mythwrought-world-ascension-v120`. [Original native archive](ordinary-temperate-neg1777979795-v1226-production-stage.json.gz)

The first stock furnishing action removes the authored quilt at `[-1172, 10, 258]`. The test captures the actual journal-before-primary image from that write. A fresh world recovers exactly 13 furnishings and sights the next authored quilt at `[-1157, 10, 264]`. Previously, its remove action rolled back with `Unreconciled Pack 5 sidecar journal` because the owner refused to advance the same accepted journal it had just mounted.

The sidecar owner can now continue from an exact journal its own mount physically accepted. The next successful write carries that accepted journal into the backup slot. The test injects failures after each of the backup, journal, and primary writes. Each failure preserves the complete interrupted byte image and the 13 mounted furnishings. A successful retry removes only the second quilt and reopens with the expected 12 furnishings and exact non-Pack-5 owner bytes. A physically rejected journal remains protected when a primary fallback mounts. [Exact native regression](../../../../tests/civ-pack3-placement-owner.test.mjs) [Primary fallback regression](../../../../tests/pack5-integration-live.test.mjs)

The native run verified stock construction logic and save recovery using the archived settlement copy. Installed browser, physical iPhone, and production admission each still require their own evidence.

~~~powershell
node --test --test-name-pattern='cold original Yarrowbrook journal' tests/civ-pack3-placement-owner.test.mjs
node --test --test-concurrency=2 tests/pack5-integration-live.test.mjs tests/manual14-layer.test.mjs
node --test --test-concurrency=2 tests/pack5-mixed-settlement-stress.test.mjs tests/pack5-blueprint-mixed.test.mjs tests/creative-integration/creative-pack5-history.test.mjs tests/shared-world-height-h5-pack5.test.mjs
~~~
## Installed continuation proof

Use immutable v1245 release `20261214-exact-opaque-and-residency-rc1` with manifest SHA-256 `ed2e10a28097d79f7496e78cc19ec4f9ea872093646145fec305e3f1a8b3041a`. Use the existing project Playwright 1.58.2 installation and a fresh report path and profile. The separate journal mode reuses the installed Yarrowbrook setup and original receipted save. [Browser runner](../../../../tests/civ-pack5-hydration-browser.mjs)

~~~powershell
$env:VEILREACH_ORIGIN = 'http://127.0.0.1:49213/'
$env:CIV_PACK5_HYDRATION_RELEASE = '20261214-exact-opaque-and-residency-rc1'
$env:CIV_PACK5_HYDRATION_MANIFEST_SHA256 = 'ed2e10a28097d79f7496e78cc19ec4f9ea872093646145fec305e3f1a8b3041a'
$env:CIV_PACK5_HYDRATION_REPORT = 'FRESH_REPORT_PATH'
node tests/civ-pack5-hydration-browser.mjs --journal-continuation
~~~

Supply the matching private stage's loopback port. Adding `--prepare` authenticates native inputs and lists the expected three slot digests after each action without launching Chromium. The local camera uses the grounded positions `[-1171.5, 10.01, 257.5]` and `[-1156.5, 10.01, 263.5]`. The native regression verified the quilt ray at each stance before the terrain hit. The browser selects Pack 5 through stock Settings and uses stock Mine at both stances after disconnecting the origin.

After the first stock edit, the runner authenticates its full write. It restores only the original Pack 5 primary in the disposable profile to reproduce the exact prefix after the backup and journal were written. The exact journal and backup remain from the stock edit. It then reloads offline and verifies the real recovered furnishings, both exact receipts, and valid unchanged owner bytes. The second stock edit must put the exact recovered journal image into the backup, and a fresh offline reload must retain the expected 12 furnishings and both original receipts. Runtime save failure injection is covered by the native tests.
The first v1245 Chromium attempt cold-opened the installed Yarrowbrook world, matched all source digests, and recovered all 14 original furnishings. It reached the first grounded stance with Pack 5 editing enabled. The runner used the Duplicative RPG Mine selector and timed out before pressing the normal World's stock Mine. The corrected runner uses its exact accessible control, `Mine targeted block`. [First installed attempt](ordinary-yarrowbrook-v1245-journal-first.json)
The corrected run passed through the installed v1245 worker in Chrome 159.0.8154.58 with the origin disconnected for the stock actions and all three cold launches. The first stock Mine advanced 14 furnishings to 13. The staged prefix reopened the same 13, with both exact receipts and all six save owners matching their expected byte digests. The second stock Mine saved 12, retained the exact accepted journal as Pack 5 backup, and cold reopened all 12 with the original receipts and zero page errors. The report digest is `42c0d1a18b9bd9243d1d3e051156952addcac1a0147bf069f56cfeb3cfa05a25`. This evidence covers the scoped installed desktop Chromium recovery. The physical iPhone gate remains separate. [Passed installed report](ordinary-yarrowbrook-v1245-journal-installed.json)
