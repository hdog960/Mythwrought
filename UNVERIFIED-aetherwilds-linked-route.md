# UNVERIFIED installed Aetherwilds shared course

Base checkpoint `1ef6136713e90af4be55061515222b1e10370a51` has v921 runtime `a4028552370a9855f07365c1e9c5ac63e5898039`. The original v96 seed −757 routes and separate native audits are in canonical sequence 1051. The new installed mode keeps each native course's exact path digest and separate original plant ray, positional save and cold recovery. After the Golden Savannah save it walks all three original segments in reverse once and returns through the original paired rod. The three results share only their exact common movement segments. The native combined audit ran against the three exact input fixtures. The installed replay remains pending.

From this checkout, construct a fresh linked fixture.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const root='docs/developer-checkpoints/evidence/2026-12-12/';
const [prismatic,dreadmire,golden]=['prismatic','dreadmire','golden'].map(area=>
  JSON.parse(readFileSync(root+'v921-business-aetherwilds-'+area+'-overland-fixture.json')));
const {seed,generator,arrival}=prismatic;
for(const fixture of [dreadmire,golden])assert.deepEqual([fixture.seed,fixture.generator,fixture.arrival],[seed,generator,arrival]);
const cases=[...prismatic.cases,...dreadmire.cases,...golden.cases];
for(const [index,row] of cases.entries())if(index)assert.deepEqual(row.path.slice(0,cases[index-1].path.length),cases[index-1].path);
writeFileSync('/tmp/aetherwilds-linked-fixture.json',JSON.stringify({seed,generator,arrival,cases},null,2)+'\n',{flag:'wx'});
JS
node tools/world-ascension/audit-aetherwilds-overland.mjs /tmp/aetherwilds-linked-native.json /tmp/aetherwilds-linked-fixture.json
node tools/devkit/preview.mjs 4175
```

In a separate terminal with Node 24.22.3, Playwright 1.58.2 and system Chromium 156, use:

```sh
VEILREACH_ORIGIN=http://127.0.0.1:4175/ \
  AETHERWILDS_OVERLAND_COHORT=/tmp/aetherwilds-linked-fixture.json \
  AETHERWILDS_SURVEY_REPORT=/tmp/aetherwilds-linked-installed.json \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  node tests/aetherwilds-surveyed-gateway-browser.mjs --plain-preview --linked-overland
```

Observe each untouched original resource and cold position separately. The report is replaced atomically after each verified cold stop. A partial report covers the resource observation and cold position at that stop. The linked walk gives each leg a deadline based on its distance and verifies the original grounded position at every stop. Full qualification requires the completed paired-rod return, unchanged main terrain, the historical save and `pass: true`. The existing single-case mode still uses its full independent return. The Chromium viewport is desktop evidence.

The first exact v921 attempt reached the original 94,−21,152 Veil Metal Mine input and timed out waiting for a transient status message. At the timeout the ray showed the original rune masonry beyond that ore cell. The first report and error log are retained in the canonical evidence. The next attempt verifies each reservation and settlement pair, exactly one credited item, the depleted original cell and the cumulative ore ledger. It records a linked progress report after each settled original ingredient and preserves short-lived notices in the attempt trace. The five original cells and all subsequent rod and movement assertions are retained. This retry remains unverified.
