# Isolated Manual 1/4 pilot for the original Mountain carpenter

The authorized native pilot projects the frozen Highpass master woodwright version `59c215db9107fc762b410508a2b8c32cee8ef1d05a5dfe42c167f520edf8921c` from Builder head `adcdef7351e4c18a0129c50624cad4f7889e828b` and producer blob `1843380e6599b4c635d027f088f6726f0cdbe657`. Its 2,055 original Manual 1/4 rows include 2,054 Pack 1 stone bricks and the one original, unpowered Pack 4 north-facing stock crate. The reachable native coordinate proof uses the reviewed north Y20 alignment translated to `[-48, 20, -64]`, with the exact original Pack 2 plank bearing under the crate. The full structure's other packs, natural terrain, paths and workshop services remain separate acceptance work. [Frozen recipe](../../../../tests/fixtures/manual14-carpenter-pilot-source.json)

The offline package stores a 3,040-byte immutable source recipe indexed into 12 native sections. Its SHA-256 is `e750c56b0e9c5c52f2e88904f62af884d0140470eff410dbd714e5492eade639`. Its exact expanded row fingerprint is `646d2292e0e882758f5d216f7c9244f5668e394485a5d1ba3394464061914da1`, reproduced through the existing physical owner. Each read expands one section, admits adjacent legacy attachments through the current owner and validates existing shape, collision, terrain mesh composition, staging and resident GPU limits. The largest sampled native section contains 256 rows and the largest combined staged GPU payload is 362,232 bytes in the supplied host fixture. A host with all eight GPU owners already resident refuses a new section. The existing whole-world v1 owner still refuses the 2,055 rows as one batch. [Prototype owner](../../../../tools/civilization/manual14-carpenter-pilot.mjs)

The separate prototype save contains the pinned source, placement, world generator, save generation and at most 32 exact deltas for this experiment. Its primary is 445 bytes at generation zero, 482 bytes after a legal user-style east turn of the original crate, and 516 bytes after removing exactly one original stone-brick coordinate. The current previous-good image is 482 bytes. The test verifies the edit's authored selection and collision shapes, exact deletion, a fresh seed read, compound owner and player collision refusals, foreign same-seed profiles, competing generation handling, and rollback on a torn write. A genuine prefix containing the just-written backup opens the last committed primary. A torn primary reads the same verified previous-good generation and protects the damaged bytes. The prototype keys are distinct. Existing schema-1, Pack 2 and Manual 1/4 primary, journal and previous-good bytes remain byte-identical. [Native test](../../../../tests/manual14-carpenter-pilot.test.mjs)

A competing-write follow-up exercised the original crate and stone cells on checkpoint 1289. An independent prototype handle prepared a valid next generation with the restored crate. The test installed those exact competing bytes during a different candidate write, after the previous-good slot had been recorded. The shared paired writer preserved both winning slots and reported that it could not verify rollback. The first regression run reproduced a fault when the older exact pair later reappeared and the stale handle tried to write again.

The isolated handle now requires a fresh open after an unverified rollback. A cold handle reopened the winning generation and verified the restored crate and untouched stone. After controlled restoration of the previous exact pair, the obsolete handle refused a write. A new cold handle then committed and cold-reopened the stone removal with the original east-facing crate preserved. The legacy slots stayed byte-identical at every boundary. The save format and residency checks are the same as the initial pilot. [Competing-write regression](../../../../tests/manual14-carpenter-pilot.test.mjs)

~~~powershell
node --test --test-concurrency=1 tests/manual14-carpenter-pilot.test.mjs tests/manual14-layer.test.mjs tests/manual14-mesh.test.mjs tests/shared-world-height-h3-budget.test.mjs
~~~

The focused follow-up passed all 31 native cases in 3.981 seconds. It reused the existing fingerprinted recipe.

The supplied fixture deliberately exercises the isolated Manual 1/4 foundation and original crate bearing in a private host. Native GPU sizes describe that fixture and its resident budget checks. The full original's Pack 2 shell, Pack 3 roof and ordinary terrain may bring additional constraints. Default world creation, the production catalog, installed gameplay and physical iPhone qualification retain their existing gates.

~~~powershell
node --test --test-concurrency=2 tests/manual14-carpenter-pilot.test.mjs tests/manual14-layer.test.mjs tests/manual14-mesh.test.mjs
node tools/civilization/manual14-carpenter-pilot.mjs PINNED_BUILDER_CHECKOUT
~~~

The tests run locally from the packaged recipe with existing Node built-ins. The second command authenticates and rebuilds the fixture from the read-only pinned Builder checkout. It prints the exact single JSON line with a trailing newline, and is only needed to reverify the source recipe. The recorded final native run passed all 25 selected tests, and regenerating the recipe reproduced the same bytes.

## Expanded persistence owner

The expanded writer uses the same Manual 1/4 primary and previous-good keys with a typed v2 document. Migration prepares exact before and staged bytes without writing. The caller owns the placement receipt and exclusive whole-world lease, installs the disjoint compatibility fence first in the existing authored-terrain slot, and preserves the original descriptor bytes inside the fence. The old world loader and base and Pack 2 writers refuse the fenced slot. The old Manual 1/4 reader refuses the v2 primary. Valid previous-good opens read-only if the current primary is missing or damaged. The first expanded world mount, detached placement receipt and gameplay still require current runtime integration.

Opening verifies the exact recipe and its full canonically ordered row digest before exposing synchronous section or cell reads. Unchanged-source edits prepare an independent immutable row view and publish synchronously under exact whole-pair readback, including the fence and live write authority. A null change suppresses an original row. Removing a loose row drops its page change. Quota rejection, a torn write, an invalid source, a competing writer and an unverified rollback all retain their tested recovery boundaries. [Document codec](../../../../src/builder-assets/manual14-expanded-documents.mjs) · [Paired owner](../../../../src/builder-assets/manual14-expanded-store.mjs) · [Native controls](../../../../tests/manual14-expanded-store.test.mjs)

The exact 2,055 Carpenter descriptor rows and all 2,048 legacy rows reopened together across 20 pages. The largest page held 256 rows. After rotating the original crate and removing one original brick, the primary and previous-good used 244,680 and 244,493 ASCII units. The existing 500,000-unit per-record limit remains in effect. A separate controlled directory reached 6,144 logical rows and permitted one-for-one replacement while refusing a new row. Its primary and previous-good used 725 and 522 ASCII units. Those counts cover persisted row descriptors. The active decoded geometry and staging budget belongs to the composed section owner.

The first source-control assertion used the placement origin as if it were an occupied wall cell and correctly received no row. The corrected test selects an authenticated brick coordinate and exercises the same exact original rows.

```text
node --test --test-concurrency=1 tests/manual14-expanded-store.test.mjs tests/manual14-carpenter-pilot.test.mjs tests/manual14-layer.test.mjs tests/manual14-mesh.test.mjs tests/shared-world-height-h3-budget.test.mjs
```
