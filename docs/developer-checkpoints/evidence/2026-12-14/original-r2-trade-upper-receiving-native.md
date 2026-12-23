# Settlement trade validation for every touched upper section

Four-Beacon Cliff Sanctuary exposed a missing receiving check on v1254 base `1cac8a94843fe041c05b9d7b5e91c60c486194bc`. At the exact north-facing Y16 fixture, all 1,900 original Manual 1/4 cells and the altar mounted and the furnishing owner reported an acceptable draft. The altar's world Y19 position kept it outside that owner's upper section list. The same original placement contains Pack 2 rails through Y22. The stock terrain emitter refused section `sky:0,0,0` when that section was checked directly. [Exact earlier controls](original-four-beacon-r2-upper-footing-native.md)

The trade materializer now registers the upper sections directly touched by its source voxels, foundations, approach support and door cells with the existing detached construction owner. The receiver validates each registered section through the same stock mesh composition, water and opaque packing checks used for upper furnishings. The draft stage rejects an oversized section before writing durable settlement bytes or returning a placement witness. Accepted source geometry, format, limits, receipt identities and native writer order retain their existing contracts. The section checks do not establish device staging across multiple resident owners.

An isolated Pack 2 rail reducer reproduced the hole on unchanged v1254. That baseline missed the expected detached-stage refusal. The corrected receiver refuses it at `sky:0,0,0`, returns no staged readback and preserves every captured live owner byte. The small control accepts through the same writer and cold-opens all 16 native Pack 2 cells and the Manual 1/4 fitting. Two initial reducer attempts lacked the required biome profile or used the configured default seed. The final test uses the established disposable world owner and an explicit seed.

| Exact original fixture | Result with the receiving correction |
| --- | --- |
| Mountain medium temple :02 at `[0,16,0]` | The stock receiving check refuses `sky:0,0,0` before staging. |
| Mountain medium temple :02 at `[0,13,0]` | The cold snapshot remains `5b47354c1162e419cbe07f77a2a222dc2a0a9e78091a25fa5d8c5085b41f895f`. All four measured upper sections and 671 route edges retain their prior results. |
| Admitted Desert large temple :03 | Existing snapshot `8b1618298e6bb0cb14a55b73fc3893bc361c38c226409964573ab8a347a0122d`, original movement and staffed workday reproduced. Largest touched upper section 59,184 bytes. |
| Admitted Desert large temple :04 | Existing snapshot `b5aa9d47f4f0578fc6d34c550ed8f7f9ca7c498ff945914c2b2a8fe927fb74ad`, original movement and staffed workday reproduced. Largest touched upper section 70,200 bytes. |

The two Mountain probes took 1.494 and 1.643 seconds. The two admitted Desert originals took 1.873 seconds together and retained their archived workday objects. Four-Beacon natural terrain placement, a staffed workplace contract, installed review and production admission remain open. [The two admitted Desert source decisions](original-two-temple-courts-v1218-stock-catalog.json) [Exact native receiving results](original-r2-trade-upper-receiving-native.json.gz)

The focused native suite passed all 74 cases in 131.167 seconds. It covered the exact Duneclasp v11 normal, previous-good and journal prefixes, Yarrowbrook Pack 2 paving and Pack 5 recovery, competing Pack 3 save generations, and the inherited construction and staging caps.

~~~powershell
node --test --test-concurrency=1 tests/civilization-trade-upper-receiving.test.mjs tests/civ-pack3-placement-owner.test.mjs tests/civ-settlement-composition.test.mjs tests/manual14-layer.test.mjs tests/pack5-integration-live.test.mjs tests/shared-world-height-h3-budget.test.mjs tests/shared-world-height-h7-pages.test.mjs
~~~

The machine record gzip SHA-256 is `4707ea7971b5a102aeb2768c511f713c1d0c160f2d4717b54415f96d9d29e6e3`. To reproduce the Mountain comparison, run the existing `qualify-trade-building-family.mjs` from the repository root with the frozen Builder source, a fresh report, arguments `0 1 --workday=temple --derived --sources=r2:temple:mountain:medium:02`, and either `--fixture-origin=0,16,0` or `--fixture-origin=0,13,0`. The automated reducer uses `node --test tests/civilization-trade-upper-receiving.test.mjs`.
