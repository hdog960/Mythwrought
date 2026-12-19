# Sunbarter installed staffing on v1279

Exact stock v1279 admitted both original Western and Eastern vendor registrations for the signed one-plot Sunbarter fixture. A grounded visitor took one measured stock walking stop per stall. Both service landmarks appeared through the stock staffed observer. Each vendor persisted one complete original workday. The separate disconnected Chromium process recovered both registry rows, both workday sidecars, both landmarks, the placement journal, the original construction owners and the historical schema-1 slot byte for byte. The run took 191.029 seconds on Linux Chromium 156.0.8078.79 with Node 24.22.3 and Playwright 1.58.2. Browser errors and GPU upload faults were empty. The accepted scope is staffing in the signed fixture. The two frontage starts used the loopback visitor-placement driver, followed by measured stock grounded movement. Civilization source and test helpers are byte-identical between v1279 and v1280. Shell, cache and an unrelated flight-stream call changed, so this remains documented as installed v1279 evidence. Original wares, founding stock, commerce, installed visual review, catalog admission and strict City qualification still require their own evidence.

- Product `2935de7e583d8637f9d2869d66611f10a664f6af`, release `20261214-original-sunbarter-staff-rc1`, 1,509 offline assets, manifest SHA-256 `55d9d646a744430a7de2394f9daa20b724e444c8d4c5fdffd6724db5f7e4e17c`.
- Signed fixture recovery `fa9f22c109b3e90252da49adde4fda08580bab39`, gzip SHA-256 `2633d6dd3a3d82ed51b9a33e077fd08034ddcf15953437531e4fa3d84da0c8b2`. Placement `e4abb4dabd7e6bd3245b4599b71c0ee679a027e31a66de47dd3df9c8be5796b3` and paving `0ccb4b68305bbe633e6b97a4c31cda39e4b54f99f3c86bd583e07469e9d10d24`.
- Native frontage report SHA-256 `61a553058fd9367eef573d08b8903af31117a1196324f72c242ea1ddc2c26307`. Both original public stances passed one native step in both directions in 16 frames each. The measured native check took 4.310 seconds.
- Installed report SHA-256 `0193dfbe75ec289f5486cd1ec0c44e8d397261184b24393c281f32096446d5bb`, [Installed capture](business-v1279-sunbarter-installed-staffing.json.gz).

The two earlier harness attempts are separately retained. Their asynchronous Playwright predicates allowed false early polls, so their outputs establish only the observed grounded visitor stops and the exact fixture/registration readbacks they independently checked. The final runner resolves canonical storage keys once and polls synchronously. It requires both persisted marks and sidecars before checking exact cold readback.

Place the two reproduction modules under `tests/` in a checkout with the signed Sunbarter native staff report. Fetch and verify the two exact commits above through the normal repository tools. Read the signed gzip in a command that preserves binary bytes on both Linux and PowerShell.

```sh
node -e 'const fs = require("node:fs"); const cp = require("node:child_process"); fs.writeFileSync(process.argv[1], cp.execFileSync("git", ["show", "fa9f22c109b3e90252da49adde4fda08580bab39:docs/developer-checkpoints/evidence/2026-12-14/original-sunbarter-v1276-city-placement-and-paving.json.gz"]), { flag: "wx" })' SUNBARTER_FIXTURE.json.gz
node tests/civ-original-sunbarter-frontages-native.mjs SUNBARTER_FRONTAGES.json SUNBARTER_FIXTURE.json.gz
```

Materialize the exact v1279 product from its clean detached checkout with `node tools/devkit/materialize-stage.mjs IMMUTABLE_STAGE`. Use `--reuse=IMMUTABLE_PREVIOUS_STAGE` when available. Serve it on one isolated localhost port from the materialized stage directory with `node /path/to/checkout/tools/devkit/preview.mjs PORT`. Set `VEILREACH_ORIGIN=http://127.0.0.1:PORT/`, `NODE_PATH` for the pinned Playwright and `CHROMIUM_EXECUTABLE_PATH` for the approved executable. Create an empty disposable `PROFILE` directory before calling the browser runner. Use a short profile path on the receiving host.

```sh
node tests/civ-original-sunbarter-market-browser.mjs NEW_INSTALLED_REPORT.json PROFILE SUNBARTER_FIXTURE.json.gz SUNBARTER_FRONTAGES.json
```
