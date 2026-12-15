# Original seed 30248 native continuation from the installed bridge approach

The [exact v1260 installed report](original-underworld-30248-v1260-spawn-to-mimic-cold-installed.json.gz) reached the original grounded bridge location from stock spawn, retained all six deck cells and cold-recovered the revision-15 journal. The [earlier installed combat](original-underworld-30248-v56-mimic-bridge-combat-v1255-stock.json) used its own staged approach. Both keep their existing scope.

The linked native runner starts from the exact v1260 reported stance, reconstructs the revision-15 journal from its previously verified native components and requires the exact installed receipt digest. The installed report records position and yaw. The verifier initializes momentum to zero. No Descent movement is replayed.

The [first linked result](original-underworld-30248-v1260-linked-mimic-first-native.json) completed 358 movement and encounter frames in 13.313 seconds. One native owner handled the original warning, the collapse exactly 45 frames later, grounded landing, original actor admission, the 10-damage snap-lunge and six aimed hits. It produced exactly the prior terminal digest `c87509b6458489e84f33852e7b89ff74f6412f277f7cb26fb3b2a62f602c7f2b`. A cold owner reopened the exact journal and identical terrain. It refused duplicate defeat and did not re-admit the terminal actor.

A follow-up reference-identity assertion failed because each public mob engine read returns a fresh immutable snapshot. The [assertion failure](original-underworld-30248-v1260-linked-mimic-snapshot-assertion.log) occurred after revision 17 with the authenticated actor still grounded. The corrected comparison requires full snapshot equality without issuing a second admission. Alongside that check, the [final result](original-underworld-30248-v1260-linked-mimic-native.json) checks grounded attacks and all six still-collapsed cells on the terminal cold mount. It passed in 14.536 seconds. The same runner's previous isolated collapse and combat modes also passed, reproducing their exact revision-17 and revision-18 digests in 14.280 and 15.108 seconds.

Development checkpoint `98f260d37413782295fbc59e8fc443bbe84220eb` supplies the tested source. The runner and evidence can be reproduced without a browser from a clean checkout.

~~~text
node tools/forgotten-depths/audit-original-30248-mimic-bridge.mjs --linked <new-linked-report.json>
node tools/forgotten-depths/audit-original-30248-mimic-bridge.mjs <new-collapse-report.json>
node tools/forgotten-depths/audit-original-30248-mimic-bridge.mjs --combat <new-combat-report.json>
~~~

The new proof covers native continuity across the bridge and combat. A linked installed run from unassisted stock spawn, persistent player health, and physical iPhone qualification remain open.

## Prepared continuous installed run

The installed runner now follows the verified stock-spawn route into the original bridge, then keeps moving from the observed revision-15 stance. It checks the same deck warning, supported landing, actor admission, snap-lunge and six stock Mine inputs. It steers the stock character through the existing movement helper and sets viewing angles for the observed actor. The linked leg contains no reposition, grant, fixture world, or forced generator. The terminal check requires the exact journal, the six collapsed deck cells, no re-admitted actor and the same terrain after the disconnected worker reload. The report keeps the original bridge observation and terminal combat as separate phases.

The exact original stock selection is v1260, whose ordinary seed 30248 picker produced v56. Newer builds can select v123 on a fresh 30248 slot. A v123 run needs its own profile-bound receipts and qualification. The runner checks the generator actually returned by stock selection and cannot treat a different profile as the original proof.

~~~powershell
$evidence = 'docs/developer-checkpoints/evidence/2026-12-14'
$env:ALPHA_WA_DUNGEON_ROUTE = "$evidence/original-underworld-30248-v56-lower-stair-native.json.gz"
$env:ALPHA_WA_SPAWN_ROUTE = "$evidence/original-underworld-30248-v56-retained-spawn-native.json.gz"
$env:ALPHA_WA_MIMIC_COURSE = "$evidence/original-underworld-30248-v56-mimic-hub-course-native.json.gz"
node tests/world-ascension-ordinary-adventure-browser.mjs --rotated-surface-to-hub --linked-mimic-preflight
~~~

The preflight passed without a browser. Once assigned an installed lane and the exact immutable stage, set `VEILREACH_ORIGIN`, `CHROMIUM_EXECUTABLE_PATH`, `NODE_PATH` if the existing Playwright installation needs it, and a fresh `ALPHA_WA_ADVENTURE_REPORT`. For the v1260 scope use release `20261214-return-mark-and-ochrehollow-rc1` and manifest `9fd4d0d802397b4c44fc73967a9c1d9f0bb869d14b0ac016023c291d1de31c56`. Run `node tests/world-ascension-ordinary-adventure-browser.mjs --rotated-surface-to-hub --linked-mimic`. Actual browser traversal remains pending.
