import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, routesPath, ...extra] = process.argv.slice(2);
assert.ok(stagePath && routesPath && !extra.length, 'Pass the exact paved city bundle and its actor street route report.');
async function readRecord(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const [{ paved }, report] = await Promise.all([readRecord(stagePath), readRecord(routesPath)]);
assert.deepEqual(villagePlacementStageScope(paved), report.scope);
assert.equal(createHash('sha256').update(paved).digest('hex'), report.pavedStageSha256);
assert.ok(report.results.length === report.routes && Number.isFinite(report.streetStepHeight));

const stepInterval = .05;
const narrowInterval = .001;
const sampleRises = (interval, ceiling) => {
  const count = Math.floor(ceiling / interval);
  const samples = Array.from({ length: count }, (_, index) => (index + 1) * interval);
  if (samples.at(-1) < ceiling) samples.push(ceiling);
  return samples;
};
const ownerSamples = sampleRises(stepInterval, report.streetStepHeight);
const narrowSamples = sampleRises(narrowInterval, report.streetStepHeight);
const results = await inspectSavedVillageStage(paved, world => {
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  return report.results.flatMap(({ from, to, homeToDoor, doorToHome }) =>
    [['forward', homeToDoor], ['reverse', doorToHome]].flatMap(([direction, witness]) => {
      if (witness.ok || !witness.next) return [];
      const start = witness.position;
      const delta = witness.next.map((value, axis) => value - start[axis]);
      const axis = Math.abs(delta[0]) < 1e-10 ? 2 : 0;
      if (Math.abs(delta[axis]) < .03) return [];
      const candidate = [...start];
      candidate[axis] += Math.sign(delta[axis]) * .03;
      if (query.volume(candidate, report.body) !== 'solid' || !query.grounded(start, report.body)) return [];

      const riseTo = ([x, y, z], rise) => [x, y + rise, z];
      const fits = rise => query.volume(riseTo(start, rise), report.body) === 'clear' &&
        query.grounded(riseTo(candidate, rise), report.body);
      const ownerStepSamplesThatFit = ownerSamples.filter(fits);
      if (ownerStepSamplesThatFit.length) return [];
      const withinGap = narrowSamples.filter(fits);
      if (!withinGap.length) return [];
      return [{ from, to, direction, groundedStart: start, target: witness.next, nearbyBlockedDisplacement: candidate,
        supportingRiseInterval: [withinGap[0], withinGap.at(-1)], ownerStepSamplesThatFit }];
    }));
});
assert.ok(results.length, 'No stopped actor direction reproduced a gap between owner samples');
console.log(JSON.stringify({ scope: report.scope, pavedStageSha256: report.pavedStageSha256, body: report.body,
  streetLinks: report.routes, passedBothDirections: report.passedBothWays,
  blockedDirectionsWithSampleGaps: results.length, results }, null, 2));
