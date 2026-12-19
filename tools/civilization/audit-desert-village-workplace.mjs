import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { inspectDesertVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { waterImmersion } from '../../src/physics.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [occupation, output, ...inputs] = process.argv.slice(2);
assert.ok(occupation && output && inputs.length && new Set(inputs).size === inputs.length,
  'Pass a workplace occupation, a new output path and one or more exact village stage pairs.');
const sha = data => createHash('sha256').update(data).digest('hex');
const species = ELDERWOOD_WORKERS.find(actor => actor.id === 'aw:seed-trader').species;
const results = [];
for (const path of inputs) {
  const bytes = await readFile(path);
  const { placement, paving } = JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  const scope = villagePlacementStageScope(placement);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage } = openVillagePlacementStage(paving, scope);
  const storage = storageForVillageImage(scope.seed, stage.staged);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(stage.staged, 'pack3') });
  const save = () => JSON.stringify([world.save(), world.pack2Snapshot(), world.manual14Layer.snapshot(), world.pack5Layer.snapshot()]);
  const before = save();
  const workplace = inspectDesertVillageWorkplaces(world, stage.plots).find(site => site.contract.occupation === occupation);
  assert.ok(workplace, 'Original workplace route or service stance is unavailable at ' + scope.site);
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
  const { contract, route, publicCell } = workplace;
  const outward = walkResidentRoute(query, route, scope.seed, species);
  const returning = walkResidentRoute(query, route.toReversed(), scope.seed, species);
  assert.ok(outward.ok && returning.ok, JSON.stringify({ scope, outward, returning }));
  assert.equal(save(), before);
  results.push({ scope, canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion, fixture: contract.fixture,
    placementSha256: sha(placement), pavingSha256: sha(paving), publicCell, route, outward, returning });
}
await writeFile(output, JSON.stringify({ occupation, results }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ occupation, verifiedRoutes: results.length }));
