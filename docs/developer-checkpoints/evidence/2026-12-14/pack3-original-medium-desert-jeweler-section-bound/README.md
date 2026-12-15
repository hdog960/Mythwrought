# Original Medium Desert Jeweler Pack 3 section limit

The frozen `r2:jeweler:desert:medium:01` source at `0fb0a569ae425dda938dc53ea528a87169e251fd83ea5d442b5831c548d84d96` supplies 509 north-facing `pack3:023` cells. The earlier [six-source native batch](../original-six-desert-jewelers-1263-section-native.json.gz) reported a verified section refusal. The added measurement uses the same source and current Pack 3 renderer at canonical checkpoint `61c35763`.

The [geometry screen](neighbor-screen.json) checked 1,024 distinct north-facing physical section alignments over foundation heights 4–22. Its best alignment requires 43,884 ordered inputs under the existing same-owner contact rules. Granting removal of every complete boundary quad beside any authored neighbor, including unknown shapes, still requires at least 43,638 ordered inputs. Both exceed the 24,000 limit. Ordinary vertex sharing, literal vertex packing, and narrower vertex storage each retain this ordered input count for the same visible triangles. This bound applies to those representations and the tested whole-face contact policies. It leaves other terrain positions and different exact surface representations untested.

The [stock owner proof](owner-refusal.json) exercised the best north-facing pose `[4,4,4]` in an isolated air fixture. Both intrinsic validation and the actual placement owner refused section `0,0,0` before mutation. Section `0,0,0` needs 43,884 inputs, 10,824 compact vertices, and 477,432 compact bytes. Its existing limits are 24,000 inputs, 12,000 vertices, and 432,000 bytes. The vertex count fits by itself. The original shape and exact sidecar of the pre-existing control cell survived the failed operation. Support, service, installed optics, and production approval were outside this check.

Run from the repository root with the approved pinned Builder checkout and fresh outputs. The saved geometry report remains valid for the same producer, Pack 3 shapes, and section partition. Regenerate it when those inputs change.

~~~text
node tools/civilization/measure-original-pack3-neighbor-inputs.mjs <pinned-builder> <new-neighbor.json> r2:jeweler:desert:medium:01
node tests/civ-pack3-jeweler-native-section-refusal.mjs <pinned-builder> <new-neighbor.json> <new-owner.json>
~~~
