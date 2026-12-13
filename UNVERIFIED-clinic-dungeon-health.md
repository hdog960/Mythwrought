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

Desktop WebKit 26.0 passed `tests/iphone-worker-recovery-browser.mjs --clean-predecessor` from the local installation reconstructed at exact v921 gameplay commit `a4028552370a9855f07365c1e9c5ac63e5898039` to candidate `26725e940bc325119d4cb6d98481ba87cf04bc80`. Both 1,249-entry worker caches remained readable, the explicit update used the canonical URL, and the exact IndexedDB and historical schema-1 bytes reopened after the origin was disconnected. Candidate manifest SHA-256 `fb909c8a17c5bad4e6c3842cac8eb3e6d6f9dc66c342023f867131211293afa2`. [Installed recovery result](docs/developer-checkpoints/evidence/2026-12-12/v922-business-webkit-recovery.json)

The published game's launch HTML, worker and pinned entry module matched main `9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f`, release `20261129-veilreach-corrective-v2`. In the first persistent WebKit run, the predecessor booted seed 2026, saved the original fixture edits and then timed out waiting for its controller before the candidate was served. It also logged `WebGL: INVALID_OPERATION: drawArrays: no buffer is bound to enabled attribute`. A separate clean register verified that this exact worker activated and controlled its original scope with all 371 assets. Use `tests/veilreach-home-screen-browser.mjs --webkit --upgrade-only --complete-only --preinstall-predecessor` for the pending installed upgrade replay, with `VEILREACH_PREVIOUS_ROOT` pointing at the exact public checkout. This represents an existing installation and retains the stock world edit, cache inventories and cold offline checks.

The first v922 installed Cursed Tiles run recovered the original fourteen Building plots and staffed library and opened e47. It read `[601.5,-159,132.5]` while the body was still descending at `-158.0201`. The retry waits for the original supported stance after releasing movement and verifies each physical gate cell after both receipt commits. It captures canonical health just before the native trap trigger and compares the original trap's full reserve, hit and clear sequence. Earlier legitimate health events remain in the exact cold aggregate. The first attempt is retained in `v922-business-clinic-first-installed.json`. Run the same installed commands above with this corrected harness.

The corrected installed Cursed Tiles replay passed on exact v922, Chromium 156 and a 720 × 360 touch viewport. It used the existing supported connector as its initial stance, walked through e47 and e70 and took the original cycle-1 hit in r2.11. That hit reduced health from 48 to 42 once. The original trap event and complete canonical health and dungeon receipts reopened offline. Staged placement at the original clinic approach and normal local controls then restored health to 100 at the staffed Garden-Court ward. The adjacent stance and redundant full-health action were refused. The 14 original Building versions, 19 residents, library, resident workday and previous schema-1 save passed cold recovery. Raw installed report SHA-256 `af684dc6ef581bad02126fa9e14e08834ba3a6daedfbd92f282c28a3bfe0dbe9`. The separate prior hostile-hit and treatment regression is active in Chromium. Publish the matching integrated runtime only after its result. [Installed original Cursed Tiles and ward scope](docs/developer-checkpoints/evidence/2026-12-12/v922-business-clinic-dungeon-installed.json)
