import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { review as city } from '../../assets/civilization/negative88-temperate/review.mjs';
import { review as town } from '../../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { readReviewedTemperateClinicPlan } from '../../src/civilization/temperate-town-clinic.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { createCitizenWorkday } from '../../src/civilization/workplace-citizen.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { moveBody } from '../../src/mobs/movement.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Pass the output JSON path');
const archives = [
  { review: town, source: '2026-12-12/v563-temperate-town-native-stage.json.gz' },
  { review: city, source: '2026-12-10/v392-negative88-temperate-city.stage.json.gz' },
];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceId = '95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e';
const original = await readFile(new URL('../../assets/civilization/negative88-temperate/' + sourceId + '.json.gz', import.meta.url)).then(gunzipSync);
assert.equal(sha(original), sourceId);
const { overlay } = originalInstitutionPlacement(JSON.parse(original), sourceId);
const species = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:canopy-healer').species;
const intents = { travel: ['walk-to-treatment', 'return-to-waiting'], rest: ['staff-treatment', 'staff-waiting'] };
const wards = [];

for (const { review, source } of archives) {
  const { scope: { seed, generator }, placementSha256, pavedStageSha256, scope } = review;
  const path = new URL('../../docs/developer-checkpoints/evidence/' + source, import.meta.url);
  const { placement, paved } = JSON.parse(gunzipSync(await readFile(path)));
  assert.equal(sha(placement), placementSha256);
  assert.equal(sha(paved), pavedStageSha256);
  const plan = readReviewedTemperateClinicPlan(seed, generator);
  assert.equal(plan.plot.sourceVersion, sourceId);
  assert.ok(openVillagePlacementStage(paved, scope).stage.plots.some(plot =>
    plot.canonicalId === plan.plot.canonicalId && plot.turns === plan.plot.turns &&
    plot.origin.every((value, axis) => value === plan.plot.origin[axis])));
  assert.equal(readReviewedTemperateClinicPlan(seed, generator + '-unreviewed'), null);
  const result = await inspectSavedVillageStage(paved, world => {
    const fixtures = plan.fixtures.map(([x, y, z, numericId]) => {
      assert.equal(world.manual14Layer.get([x, y, z])?.numericId, numericId);
      return { point: [x, y, z], numericId };
    });
    const [x, y, z] = plan.patientPoint;
    assert.equal(world.get(x, y - 1, z), BLOCK.WOOD);
    const path = plan.course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
    const forward = traverseRetainedDescent(world, path);
    const reverse = traverseRetainedDescent(world, path.toReversed());
    assert.ok(forward.ok && reverse.ok);
    const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
    assert.ok(plan.course.every(point => query.grounded(point, species.body)));
    const [home] = plan.course;
    const workday = createCitizenWorkday([plan.course.slice(1), plan.course.slice(0, -1).reverse()], home, intents, null, 0);
    const actor = { species, position: [...home], velocity: [0, 0, 0], grounded: true };
    let treatmentTick = null, waitingTick = null;
    for (let tick = 1; tick <= 2100 && waitingTick === null; tick++) {
      const command = workday.command(actor, 1 / 30, () => true);
      moveBody(query, actor, command?.direction ?? [0, 0], 1 / 30, command);
      if (workday.intent === 'staff-treatment') treatmentTick ??= tick;
      if (workday.intent === 'staff-waiting') waitingTick ??= tick;
    }
    assert.ok(treatmentTick > 0 && waitingTick > treatmentTick && actor.grounded);
    return { fixtures, forward, reverse, treatmentTick, waitingTick };
  });
  wards.push({ source, scope, placementSha256, pavedStageSha256, plan, ...result });
}
await writeFile(output, JSON.stringify({ sourceId, footprint: overlay.original.footprint, wards }, null, 2) + '\n');
console.log(wards.length + ' original Garden-Court wards authenticated with both native movement controllers');
