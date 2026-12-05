# Consolidated architecture and evidence

| Surface | Authority and qualification |
| --- | --- |
| World creation and save | `src/main.mjs` owns the ordinary New World path. `src/manual-biomes/profile-world.mjs` binds the immutable generator. `src/pack2-world.mjs` composes sidecars, and `src/persistence.mjs` maintains schema-1 recovery. The installed browser path preserved a Veilreach V2 save, rejected an incomplete upgrade, then played and saved the newer world offline. |
| Physical terrain and controls | `src/voxel.mjs`, `src/physics.mjs`, `src/world-height.mjs` and the bounded renderer queues share the same cell and collision authority. The physical envelope remains Y−210 to 256. The upper renderer is limited to eight occupied physical owners and 7,077,888 bytes, with a 25-owner shared resident viewport. |
| Regional terrain | `src/world-ascension` mounts verified original terrain kernels into the normal world. The Underworld route, chamber and cave cue use canonical cells. Mirrorfrost uses the original Pack 2 water state and schema-1 terrain delta for ice mining. The bounded Shattered Peaks atlas places mineral ribs, roofed cuts and stone outcrops in the receiving terrain. The Frostbound atlas has native witnesses for 20 landmarks, 24 decoration families and seven tree species. |
| Floating Fix | `src/veilreach/native-volume-mounted.mjs` owns the native rendering bank and its recovery. The limits remain 884,736 GPU bytes, 36,864 triangle vertices and 2,097,152 peak staging CPU bytes for this bank. The full local browser course passed close flight and context recovery. Physical iPhone frame times, feel and creator acceptance are open. |
| UNI and Aetherwilds | The original UNI sources retain the transaction, actor, save and receipt owners. Use the exact evidence revisions named in the continuation register. Aetherwilds clipping is qualified in the isolated replay. Gameplay still requires material admission, canonical writer integration and an authenticated gateway in reachable actual terrain. |
| Civilization and Builder | The existing Builder catalog owns canonical geometry, version lookup and placement contracts. The CIV surface shortlist reads current terrain below the ordinary surface ceiling. Its read-only stage cannot allocate materials, admit buildings, or write actor or settlement state. Use actual owner receipts and canonical services to turn a candidate site into playable content. |
| PWA and release | `sw-m5.js`, `src/app-update.mjs` and the generated cache manifest pin the exact offline package. `node scripts/ci/build-stage-cache-manifest.mjs --check` validates it. Linux WebKit 26.5 verified the v263 same-install upgrade and reopened the existing Veilreach save with the HTTP origin disconnected. Physical iPhone qualification and production authorization remain open. [WebKit evidence](evidence/2026-12-04/v263-installed-production-upgrade-webkit.json) |

## Decisions carried forward

- The historical terrain profiles keep their original geometry. The current World Ascension profile uses normal game input, native collision, the canonical schema-1 delta and the original service worker scope.
- The original broad regional import is reproducible from pinned sources. Focused terrain integration through existing owners is the active approach.
- Near-field shading attribution traced the rejected bands to physical deepstone. The corrected world-space shading and deferred GPU error check had no geometry, collider or budget expansion. The old stalled crown approach is superseded by a full browser pass.
- CIV reuses the catalog and the inherited terrain, actor, economy, quest, shrine and persistence systems. The first wall probes returned one surface refusal and four clearance refusals. Reposition or adapt actual camps and towns according to allowed foundations and roads. Credit a settlement only when the actual game and its gates qualify it.
- Aetherwilds has 72 locally authored rooms after the later Elderwood checkpoint. At the starting Underworld chamber, the best candidate still has 49 occupied blueprint cells. Continue the actual face and traversal proof while retaining source and writer authorization.

## Reusable exact evidence

- [Full Floating Fix report](evidence/2026-12-03/floating-fix-r61.json) · [Raw compressed frame samples](evidence/2026-12-03/floating-fix-r61-flight-samples.json.gz)
- [R57 shading comparison report](evidence/2026-12-03/r57-comparison.json) · [Original art](evidence/2026-12-03/r57-prior-art.png) · [Corrected art](evidence/2026-12-03/r57-corrected-art.png)
- [R61 underside](evidence/2026-12-03/02b-mounted-underside-detail.png) · [Graphics recovery](evidence/2026-12-03/05-mounted-context-native.png)
- [World Ascension integrated change and recovery](evidence/2026-12-03/wa-floating-composition-home-screen-retry.log) · [Mirrorfrost installed mining and save](evidence/2026-12-03/wa-mirrorfrost-home-screen.log)
- [v263 installed upgrade in WebKit](evidence/2026-12-04/v263-installed-production-upgrade-webkit.json) using `VEILREACH_PREVIOUS_ROOT` at exact main `9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f` and `node tests/veilreach-home-screen-browser.mjs --upgrade-only --webkit` with Playwright WebKit installed.
- [v264 WebKit creature writer rehearsal](evidence/2026-12-04/v264-webkit-realm-adoption.json) using `node tests/live-mob-writer-lease-browser.mjs --realm-adoption --webkit`. It exercises strict IndexedDB adoption, duplicate and competing-writer refusal, and cold roster recovery after the first tab releases its lease.
- [Original regional atlas qualification](evidence/2026-12-03/atlas-veilreach-v2-v10-installed.json)
- [Aetherwilds S109 exact pixel replay](evidence/2026-12-03/uni-s109-scanline-plane.log) · [Gateway physical clearance survey](evidence/2026-12-03/aetherwilds-gateway-clearance.json)
- [Builder and CIV intake](../civilization/BUILDER_INTAKE_EVIDENCE.json) · [Continuity rehearsal](evidence/2026-12-03/cross-codex-continuity-native.log)
- [Detailed inherited development intake](2026-12-03-consolidated-intake.md) · [Historical experiments and evidence](../../dev-recovery/README.md)
