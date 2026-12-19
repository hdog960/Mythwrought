# Duneclasp controlled terrain-cut recovery

The native test begins with the archived Duneclasp placed-gates stage for seed `-88`, site `civ:surface-v1:-88:-9:10`, and generator `mythwrought-world-ascension-v45`. The archive SHA-256 is `34974b303d368db65272719b3aa7e7edfbe596c620c2f082bb7f8642a101c050` and its stage record SHA-256 is `93c7b616b1f62667b663a140e35efb26e601270942a1cc8fec907f5590173199`. The exact historical Stone edit at `[-6597, 10, 8308]` is present in both the original prior and staged images. [Original placed fixture](../2026-12-11/v495-duneclasp-gates.stage.json.gz)

The isolated draft removes one naturally generated wind-carved sandstone cell, ID 261, at `[-6597, 10, 8307]`. That cell had no existing edit and had air above it. The normal native writer stores the AIR override as one schema-1 row. The v11 placement witness records the exact delta `[[-6597,10,8307,0]]` and retains the archived prior and staged save bytes. The native primary SHA-256 is `acaf33125e1f0a4583554bb78a6f743f2edefe8fc8413c810a1cece051ea3746`. The controlled extension witness SHA-256 is `d981384470b88beea3d6b0a2f5281c0f4d7e9910239235f992a60ed9b28013b4`.

The test checks a prior recovery attempt without writes, the complete staged apply, and interruptions after the native previous-good and journal writes. A separate cold storage object receives only the actual observed prefix bytes and prepared witness. The existing placement owner repairs both recognized prefixes to the exact staged primary, journal and previous-good. The final cold primary contains AIR at the cut, the exact historical neighboring edit, and every other original schema-1 edit. The profile and all independent construction-owner bytes match the archived prior. [Targeted native regression](../../../../tests/civ-pack3-placement-owner.test.mjs)

The single terrain edit is controlled test setup in a disposable Duneclasp copy. The native run passed all four reported tests in 87.4 seconds on the development host. Scope covers serialization, transactional application and native recovery. Procedural placement and protection, natural navigation, installed qualification and production admission retain their own gates.

~~~powershell
node --test --test-name-pattern='controlled original Duneclasp terrain cut' tests/civ-pack3-placement-owner.test.mjs
~~~
