# UNVERIFIED clinic and dungeon health integration

The qualified base is canonical checkpoint `26652b8c2b654578a47df1f6bc3fd4b15c71ad7d`, sequence 1047. The qualified runtime is v921 `a4028552370a9855f07365c1e9c5ac63e5898039`. The proposed v922 `20261212-dungeon-clinic-health-rc1` is an isolated candidate.

The creature session switches off its legacy damage callback when it attaches a canonical health controller. Garden-Court and Avalanche checked only creature attacks in that controller. An original Forgotten Depths trap could therefore show its warning and active geometry without settling a hit in those clinic scopes. The candidate sends the exact pending trap request through the same live creature session and the attached clinic controller. It retains the trap owner's single-cycle guard, normal health effects and existing reservation settlement.

The native test mounts the original v55 `trap:r2.11` on seed 27193. It exercises actual health initialization, reserve, hit, clear and cold readback using the transaction transition in memory. A copied hit is refused, overlapping and repeated requests fail, and the only debit is 100 to 94. The native route audit verifies the original connector, both original key and stair paths, and the safe approach into r2.11 from the actual world. Raw route SHA-256 is `397d1ba7056d304972d1d23e69794c5dabfb123d13020cf34a6db32019a5ef8b`. The common movement audit reproduced both v48 fixture outputs byte for byte. The v922 shell passed verification of all 1,251 assets.

```sh
node --test tests/forgotten-depths-trap-damage.test.mjs tests/mobs/combat.test.mjs
node tools/world-ascension/audit-underworld-clinic-trap.mjs /tmp/clinic-trap-native.json
node tools/devkit/preview.mjs 4174
```

With pinned Playwright 1.58.2 available in `NODE_PATH`, run the installed candidate on its separate localhost origin. The test should take the original trap hit, cold-recover the exact dungeon and health records, and heal at the original staffed ward.

```sh
MW_TEMPERATE_ORIGIN=http://127.0.0.1:4174/ \
  MW_TEMPERATE_TRAP_ROUTE=/tmp/clinic-trap-native.json \
  MW_TEMPERATE_REPORT=/tmp/clinic-trap-installed.json \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  node tests/civ-reviewed-v55-temperate-town-browser.mjs
```

The installed result and original hostile-hit regression are pending. Compare the qualified base and current owner before integration, and retain the earlier v921 output for Saffroncup and the two v48 dungeon replays. Use a fresh port, browser profile and report output for each candidate. The installed test uses the exact mounted v55 fixture in a Chromium mobile viewport. Physical iPhone and deployment qualification remain open.
