# Temperate medium Watchtower in the existing expanded world

The exact v1270 reconciliation queues three original Temperate Watchtower siblings for version-specific verification. The medium version 1 is `ff2e4c1324692fcd19937fad8ca6874febf00f2e08c32957e08e984e97e2547d`. Small version 1 is `5130693fa9a4cea4a61056aaaf17b9b6e4dcb34e87a7191641de91ce5bc04a10`. Small version 2 is `8532e25c3bddfde459f6daf934a8ffc4f96c54c6eb925f6bcc188292ef365786`. Separate measured construction refusals remain scoped to their original versions. [v1270 reconciliation](original-builder-handoff-v1270-201-qualified-reconciliation.json.gz) · [Oversized sibling batch](original-watchtower-expanded-siblings-native.md)

At the v1270 source receiving boundary, small version 1 accepted all 1,564 exact source cells. Terrain and installed evidence remain open for it. Small version 2 refused its three `pack5:079` cells at original coordinates `[3,2,10]`, `[3,3,10]`, and `[3,4,10]`. Their exact producer blob `7007760e21a76443101602823af0285564419ffa` supplies neither an authored variant nor north backing for those cells. The queued row needs that individual receiving dependency resolved.

The native medium continuation starts from the already installed large Watchtower on seed `-1777979795`, generator `mythwrought-world-ascension-v120`, Town `[-4,-2]`. Its original final revision 3 and retained revision 2 are reconstructed from the exact previously witnessed field edit and checked against the accepted worker hashes. The independent v120 Temperate City `[-1,-2]` supplies two lawful medium poses at `[-440,8,-1046]` and `[-442,8,-1046]`. Both passed the source and natural plot preflight and refused at the unchanged literal ASCII save limit before any publication. [First v1270 receiving report](original-temperate-medium-watchtower-v1270-literal-save-refusal.json)

The exact two-original occupancy contains 4,470 Manual 1/4 rows in 30 disjoint section pages. Both poses have the same measured ASCII size.

| Image or projection | Bytes |
| --- | ---: |
| Prior revision 3 primary | 324,026 |
| Prior revision 2 previous-good | 324,147 |
| Ordinary literal projection for both sources | 546,380 |
| Current record limit | 500,000 |
| Authenticated additional source reference, retaining the old literal rows | 324,368 |
| External exact recipe for that source reference | 57,436 |
| Tagged `cells-v1` tuple projection retaining all rows | 132,994 |

The source-reference projection verifies the precise original recipe fingerprint and all new and retained coordinates. The tuple projection reconstructs all canonical row values from registered numeric IDs, including the recorded orientation and variant values, and retains support coordinates when present. The proposed primary and unchanged revision 3 previous-good total 457,020 ASCII bytes. The lightweight comparison took 0.472 seconds and performed no writes. It characterizes storage, with physical combined receiving and recovery tracked separately. [Measured wire comparison](original-temperate-medium-watchtower-v1270-wire-comparison.json)

~~~powershell
node tools/civilization/audit-original-watchtower-medium-continuation.mjs PINNED_BUILDER FRESH_WIRE_REPORT.json --wire
node tools/civilization/audit-original-watchtower-medium-continuation.mjs PINNED_BUILDER FRESH_NATIVE_REPORT.json FRESH_STAGE_PAIR.json.gz
~~~
