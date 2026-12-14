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
