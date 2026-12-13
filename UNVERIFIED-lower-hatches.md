# UNVERIFIED v48 lower-hatch installation replay

Qualified base `953864c757a87af2f85a4a66e36fe61d6f6e3a59`, sequence 1048. Runtime v921 from `a4028552370a9855f07365c1e9c5ac63e5898039` retains the exact seed 30248 dungeon. The native `--remaining-hatches` report reproduces the complete third-hatch report and adds all original routes for `k3` / `e133` and `k4` / `e159`. The nine fourth-hatch legs, seven fifth-hatch legs and both 28-position stairs passed in both directions. The native audit refused each unopened stair with its prior gates open and restored all original gate cells with exact terrain save bytes. Raw report SHA-256 `b16677c28dd9fba5549039e34a1a1965e6c1c477723c2ed6648d096eaddfb3`.

The separate installed continuation walks from the original lowest landing to all five hatches in Survival. The first r1.8 attempt read the original gate cells after the IndexedDB receipt and before terrain projection. The harness now waits for every exact gate cell to reopen before proceeding. Use the same narrow Chromium runner and keep all original receipt and cold checks.

The first five-hatch replay timed out during the entrance walk while the player continued moving toward `[813,-146,129]`. The final observed position was x=803.79 on the original grounded line at z=129.5 and 100 health. The revised deeper-dungeon replay uses the runner's existing movement legs bounded to 12 fixture positions on this original connector. The exact route and receipt assertions remain active. The retry harness SHA-256 is `767611851332b1e6a5cf10344ddde7b87bf8bec83e82e5f0d2028b4fc282df58`; the raw first-attempt SHA-256 is `987efac4cc64a9ff67ef7253f74f778dcfe8003aafbadc24ea9df0f4290264bd`. [First five-hatch attempt](docs/developer-checkpoints/evidence/2026-12-12/v921-business-underworld-lower-hatches-first-attempt.json.gz)

```sh
node tools/world-ascension/audit-underworld-first-hatch.mjs /tmp/lower-hatches-native.json --remaining-hatches
node tools/devkit/preview.mjs 4173
```

With pinned Playwright 1.58.2 in `NODE_PATH`, run in a second terminal.

```sh
VEILREACH_ORIGIN=http://127.0.0.1:4173/ \
  ALPHA_WA_DUNGEON_FIRST_HATCH=/tmp/lower-hatches-native.json \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/lower-hatches-installed.json \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  node tests/world-ascension-ordinary-adventure-browser.mjs
```

Check the original 18 preceding receipts, seven third-hatch receipts, ten fourth-hatch receipts and nine fifth-hatch receipts. Recover all five stair projections and the historical save offline. The paths through `r3.8` and `r4.4` are original crypt routes. Preserve any installed encounters or traversal failures and record actual stock movement. Later sixth-floor encounters and rewards have their own acceptance.

The separate `--lowest-arena` native mode reproduces the lower-hatch report and verifies the original `e140` approach to Shattered Oracle in `r5.6`. The original boss proposal requires `e159` and a grounded stance outside the spawn body. The native reward owner refuses the original reward before defeat and returns its authenticated proposal after a staged terminal witness. Raw report SHA-256 `04a8aafee46118904c71ee781c817dbe27d1efc0700148b246b961bbb0c92c59`. The installed fight, real reward settlement and cold recovery remain pending.
