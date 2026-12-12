import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { originalCinnabarMarketCourse } from '../../src/civilization/cinnabar-citizen.mjs';
import { observeGroundedService } from '../../src/civilization/grounded-service-visit.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, evidencePath, ...extra] = process.argv.slice(2);
assert.ok(stagePath && evidencePath && !extra.length, 'Pass the exact native Cinnabar settlement bundle and route evidence.');
async function parse(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const [{ placement, paved }, evidence] = await Promise.all([parse(stagePath), parse(evidencePath)]);
const scope = villagePlacementStageScope(paved);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
assert.deepEqual(evidence.scope, scope);
assert.equal(hash(placement), evidence.placementSha256);
assert.equal(hash(paved), evidence.native.paved.stageSha256);
const { stage } = openVillagePlacementStage(paved, scope);
assert.deepEqual(stage.plots, evidence.selection);
const canonicalId = 'r2:market-square:desert:medium:04';
const sourceVersion = '24773dc5d7bb6dffa2fcc0d5332cf88555d07a05dd18af671bf8fbd7874abe38';
const plot = stage.plots.find(row => row.canonicalId === canonicalId);
assert.equal(plot?.sourceVersion, sourceVersion);
const route = originalCinnabarMarketCourse(plot);
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');

const proof = await inspectSavedVillageStage(paved, world => {
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const outward = walkResidentRoute(query, route, scope.seed, species);
  const back = walkResidentRoute(query, route.toReversed(), scope.seed, species);
  const [x, feet, z] = route.at(-1);
  const point = [x, feet, z].map(Math.floor);
  let player = { x, feet, z, onGround: true };
  let active = true;
  const observe = observeGroundedService({ getWorld: () => world, readPlayer: () => player, isCurrent: () => active,
    point, floor: BLOCK.WOOD, source: { canonicalId, sourceVersion } });
  assert.deepEqual(observe.read()?.point, point);
  player = { ...player, x: x + 1 };
  assert.equal(observe.read(), null);
  player = { x, feet, z, onGround: true };
  active = false;
  assert.equal(observe.read(), null);
  return { outward, back, court: point, exactGroundedCourt: true, neighboringTileRefused: true, revokedLeaseRefused: true };
});
console.log(JSON.stringify({ scope, canonicalId, sourceVersion, placementSha256: hash(placement), pavedStageSha256: hash(paved),
  route, ...proof, productionAdmitted: false }, null, 2));
if (!proof.outward.ok || !proof.back.ok) process.exitCode = 1;
