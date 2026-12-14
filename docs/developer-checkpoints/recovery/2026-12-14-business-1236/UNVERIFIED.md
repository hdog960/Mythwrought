# Business recovery snapshot

Qualified base `b74f427b30d1395c69548e402e98be6ce9be85ad`, sequence 1236. Exact v1190 game commit `d9182d163a69314233393bfe40a0ce3b0934c102`. This snapshot has no writer, settlement admission or release authority. Fetch this ref only as recovery evidence. Acquire the canonical writer lease before applying any reviewed changes.

The changed City tooling derives public routes from the actual paved stage, reuses confirmed street links, and drives the stock controls for commerce, original civic and educational Journal actions, the original temple, the bathhouse, map discovery and cold recovery. Syntax checks passed. Native City visitation reached the road, market, bookshop and bathhouse. Its authored blacksmith has a half-height sill. The route tool now reuses the exact canonical entrance witness, including the half-height threshold. The replay reached all original City service approaches, the forge, council and library rooms, and temple using current native movement in both directions. `mythwrought-v1190-sunford-city-services-canonical-entrance-native.json` pins the native routes and the exact City stage. The installed full City journey remains open. The earlier arrival `[10179,9,-1103]` occupied an original residence. The authenticated clear replacement is `[10195,6,-1105]` within normal stock activation range. No whole City acceptance exists yet.

This snapshot includes authenticated source batch reports, the last immutable 300-version journal, both native Snow housing batches and their authenticated transfer payloads. The second native Snow cohort found four passing and three classified failures among seven original houses. A deterministic packet prepared two more compatible versions using existing installed evidence. Three other candidates need the six roof cases in `snow-required-roof-plan.json`. Neither the preflight packet nor any unfinished roof estimate raises the production count.

The independent Desert Town has native foundation, road, residence and public service evidence in the qualified base. This snapshot carries the native 5,130-position approach and partial stock walking report. Its incomplete walk is evidence only. Recreate it through the stock New World path on the same v1178 release if the old browser profile is unavailable. There is no requirement to access Business's browser, commands or file system.

## Reproduce from a clean checkout

Use the existing cross-Codex continuity setup for Node 24, the frozen Builder checkout, Chromium and Playwright. All commands are from the root of the detached recovery tree. `work` must be a new writable scratch directory. Serve the exact qualified v1190 package on the loopback origin set in `VEILREACH_ORIGIN`. Current test scripts can come from this recovery tree; the game remains the canonical tested package.

```bash
record=docs/developer-checkpoints/recovery/2026-12-14-business-1236
city=docs/developer-checkpoints/evidence/2026-12-14/ordinary-sunford-city-v1188-full-native-draft.json.gz
paved=docs/developer-checkpoints/evidence/2026-12-14/ordinary-sunford-city-v1188-native-construction-and-paving.json.gz
site=civ:surface-v1:1775983142:13:-2
work=$(mktemp -d)
CIV_ORDINARY_ARRIVAL_ONLY=1 CIV_ORDINARY_CLEARANCE_DRAFT="$city" \
  node tools/civilization/audit-ordinary-surface-route.mjs "$work/arrival.json" --generator=mythwrought-world-ascension-v56 "$site" 2
node tools/civilization/audit-ordinary-desert-village-journey.mjs "$work/city-services.json" "$paved" "$city" "$work/arrival.json"
node tools/civilization/audit-ordinary-surface-route.mjs "$work/city-approach.json" "$city" "$site"
CIV_ORDINARY_REPLAY_RANDOM_DRAW=1775983142 CIV_ORDINARY_CHROMIUM_PROFILE="$work/city-profile" \
  CIV_ORDINARY_RANDOM_REPORT="$work/city-world.json" node tests/civ-ordinary-random-world-browser.mjs
# The stock explorer currently reads native draft JSON directly.
gzip -dc "$city" > "$work/city-draft.json"
CIV_ORDINARY_CHROMIUM_PROFILE="$work/city-profile" CIV_ORDINARY_RANDOM_REPORT="$work/city-world.json" \
  CIV_ORDINARY_NATIVE_DRAFT="$work/city-draft.json" CIV_ORDINARY_BATCH_WALK=1 \
  CIV_ORDINARY_STOCK_APPROACH="$work/city-approach.json" CIV_ORDINARY_CITY_SERVICES="$work/city-services.json" \
  CIV_ORDINARY_EXPLORATION_REPORT="$work/city-installed.json" node tests/civ-ordinary-random-world-explore-browser.mjs
CIV_INDEXED_ROOF_BATCH="$record/snow-required-roof-plan.json" CIV_INDEXED_ROOF_RELEASE=20261214-ordinary-city-catalog-cache-rc1 \
  CIV_INDEXED_ROOF_REPORT="$work/snow-roof-installed.json" node tests/civ-indexed-snow-roof-browser.mjs
node tools/civilization/merge-original-building-architecture.mjs "$BUILDER_CHECKOUT" \
  assets/civilization/ordinary-desert-production/production-approvals.json.gz "$work/architecture.json.gz" "$record"/census-source-reports/*.json.gz
```

An earlier compatible overland proof for the same exact world and region can optionally be passed as the fourth positional argument to `audit-ordinary-surface-route`. The tool validates both directions on the current original terrain. If the target changed, it can retain an authenticated prefix and find the necessary suffix. Preserve any completed newer route, Snow installed report, or Town report on a later checkpoint or recovery reference.

The focused City road and settlement composition tests passed after making the existing canonical entrance route reusable. The Installed Snow roof batch is checkpointed at the last saved report. `CIV_ORDINARY_ROUTE_JOURNAL` optionally resumes rejected terrain edges for an exact matching world, terrain, tool and runtime. Its results grant no installed credit.
