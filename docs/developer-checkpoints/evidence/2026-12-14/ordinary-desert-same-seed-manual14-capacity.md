# Same-seed Desert construction capacity

Two original procedural settlements use seed `1775983142` and generator `mythwrought-world-ascension-v56`. Sunford City (region `13,-2`) records 20 plots and 1,148 Manual 1/4 shapes. The second Desert Town (region `-2,-2`) records 14 plots and 987 Manual 1/4 shapes. The coordinate sets are disjoint. Their exact 2,135 shapes exceed the one seed-wide Manual 1/4 owner limit of 2,048 by 87.

| Archived native source | Gzip SHA-256 | Paving record SHA-256 |
| --- | --- | --- |
| [Sunford City v1188 placement and paving](ordinary-sunford-city-v1188-native-construction-and-paving.json.gz) | `46a4d424df0c32f22f5f613945004b0981df2489eaf7a20befbe07a14688e605` | `1c863e7252a15a6b12a6fbf79d53e5ac6b8936642387b0d4a0c2bd05c5519350` |
| [Second Desert Town v1108 placement and paving](ordinary-second-desert-town-v1108-native-stages.json.gz) | `4292f395a9b5dba602671a2b883eb5eadb33c5c991031c93eac2e83b1fac4c75` | `6dd11b16235c4e902f6bf45274f871afb1081cfce2f9ab077a2d469c6bcd5f9e` |

Opening the exact Town native primary and submitting the City rows to the legacy Manual 1/4 owner reproduced `Invalid manual 1/4 blueprint batch`. The aggregate settlement preflight checks all three construction sidecar limits before placing any shell, terrain, or sidecar changes for the proposed layout. The new native test reopens the original Town primary, authenticates both original stage chains and shows that the exact combined cohort produces the scoped layout refusal `Manual 1/4 seed overlay capacity: 2135 cells exceed 2048`. All mounted Town coordinates and existing save-owner bytes survive the attempt. The legacy owner retains its original limit and enforces it independently. [Native regression](../../../../tests/civ-pack3-placement-owner.test.mjs)

The archive pairs have separate baseline edit histories. This test establishes the shared shape constraint if both layouts are retained. Co-placement terrain validity, a lower-cost mixed layout, installed behavior, and production admission each still require their own evidence.

~~~powershell
node --test --test-name-pattern='ordinary same-seed City and Town' tests/civ-pack3-placement-owner.test.mjs
~~~

The related placement, survey, and Manual 1/4 owner suites passed 44 tests in the native run. No installed browser was used.

~~~powershell
node --test --test-concurrency=2 tests/civ-pack3-placement-owner.test.mjs tests/civ-settlement-composition.test.mjs tests/civ-hearth-door-fixture.test.mjs tests/manual14-layer.test.mjs
~~~
