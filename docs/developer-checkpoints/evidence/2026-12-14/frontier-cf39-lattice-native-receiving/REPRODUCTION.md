# Original Lattice habitat native receiving evidence

The original [CF-39 source](https://github.com/hdog960/Mythwrought/blob/40f85f82/src/veilreach-expansion/frontier-habitat-survey.mjs) requires original tree, botanical, groundcover and wildlife witnesses in the same authored area. This receiving work covers the original Verdant Cascades ecosystem on Lattice Entrance, seed 27206.

The v1239 source-mounted Lattice Botany v92 profile reports all 18 physically clear rooted positions on this island as unknown to the environmental Mob query before its correction. Original Seep-ladder Moss ID 474 at `[492,144,512]` is a concrete case. The original plant remains selectable. The underlying scree remains solid, and an unloaded pose fails closed. A reader using the original non-solid plant registry permits the approved Driftstilt body to stand on the original footing while retaining the original terrain and Pack 2 bytes. This controlled physical probe assigns no new natural perch. [Raw owner comparison](native-rooted-driftstilt-reader.json.gz)

The production-owner correction is `9695e6b8f801cb2106cfd192a9756422f619404e`. The exact generated regression uses the native physical upper section. It fails against the v1239 reader and passes with the correction. The focused Lattice and M7/overlay suites passed 27/27. The first attempt at the regression fixture omitted the physical-section option. Both sides of the retained comparison use that option. [Before](stock-reader-exact-physical-red.log.gz) · [After](stock-reader-physical-sections-pass.log.gz)

The separate native composition passes two original forest trees from Lattice v88, nine original botanical placements and eight original groundcover placements on the same island. The unchanged upstream placement policy returned an eligible original Verdant Driftstilt perch at `[490.5,146,519.5]` where the original Mob body grounded. Missing residency, foreign phase and loss of original support refuse. The recorded historical Lattice forest and its save remain exact. This composition exists in a private native reader. A new live profile and ordinary installed wildlife lifecycle remain open. [Raw composition](native-lattice-habitat-composition.json.gz)

Run the tests from the checkout containing the correction. To compare the original reader, load the supplied native module substitution before the exact generated test. The frozen initial probe verifies the old environmental reader on `df063fa3feef5f6faa20186701865ef58c7cf4da`. The combined receiving probe uses the correction.

```powershell
$evidence = 'docs/developer-checkpoints/evidence/2026-12-14/frontier-cf39-lattice-native-receiving'
node --test tests/veilreach-expansion-lattice-wildlife.test.mjs tests/mob-ecosystem-original-m7-live-collision-optin.test.mjs tests/mob-ecosystem-original-m7-overlay-ray-preservation.test.mjs
node --import "./$evidence/load-before-stock-reader.mjs" --test --test-name-pattern 'original Lattice rooted botany' tests/veilreach-expansion-lattice-wildlife.test.mjs
Get-Content -LiteralPath "$evidence/native-lattice-habitat-composition.mjs.txt" -Raw | node --input-type=module - FRESH_COMPOSED_REPORT.json
```
