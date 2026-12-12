import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import {
  WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR as previousGenerator,
  WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR as generator,
} from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsWindTrialOwner } from '../src/world-ascension/aetherwilds-wind-trial-owner.mjs';

const survey = JSON.parse(gunzipSync(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-11/v544-native-wind-reliquary-route.json.gz', import.meta.url))));

function walkRoute(world, points) {
  for (const stations of [points, points.toReversed()]) {
    const route = stations.map(([x, feet, z]) => ({ x, feet, z }));
    const result = traverseRetainedDescent(world, route);
    assert.equal(result.ok, true, JSON.stringify(result));
  }
}

function straightSections(corners) {
  const result = [corners[0]];
  for (const [x, y, z] of corners.slice(1)) {
    const [beforeX, , beforeZ] = result.at(-1);
    const dx = x - beforeX, dz = z - beforeZ;
    assert.ok(!dx || !dz);
    for (let step = 1; step <= Math.abs(dx || dz); step++) {
      result.push([beforeX + step * Math.sign(dx), y, beforeZ + step * Math.sign(dz)]);
    }
  }
  return result;
}

test('surveyed Wind Reliquary settles physical observations and restores its complete return', () => {
  const terrain = createAetherwildsArrival(survey.seed, { generator });
  const earlier = createAetherwildsArrival(survey.seed, { generator: previousGenerator });
  const { trial, world } = terrain;
  assert.equal(trial.site, survey.site);
  assert.equal(earlier.trial, null);
  assert.deepEqual(terrain.arrival, earlier.arrival);
  walkRoute(world, survey.approach);

  function observe([x, feet, z], [tx, ty, tz], resident = () => true) {
    const player = { x: x + .5, feet, z: z + .5, onGround: true };
    const eye = [player.x, feet + 1.55, player.z];
    const offset = [tx + .5, ty + .5, tz + .5].map((value, axis) => value - eye[axis]);
    return trial.observe(player, eye, offset.map(value => value / Math.hypot(...offset)), resident, terrain);
  }
  let target, revision = 0;
  let state = { crossing: { player: { dimension: 'aetherwilds_v1' }, lastCrossingId: 'crossing' } };
  const owner = createAetherwildsWindTrialOwner('ordinary-player', { trial, observe: () => target });
  function settle(kind, position, aim) {
    target = observe(position, aim);
    assert.equal(target?.kind, kind);
    const request = { actorId: 'ordinary-player', source: 'aetherwilds:wind-reliquary', sourceRevision: 'crossing',
      attemptId: String(revision + 1), expectedRevision: revision, evidence: JSON.stringify(target) };
    assert.equal(owner.plan({ ...request, sourceRevision: 'other-crossing' }, state), null);
    const settled = owner.plan(request, state);
    assert.ok(settled);
    state = JSON.parse(settled.state);
    assert.equal(JSON.parse(settled.outcome).action, kind);
    assert.ok(owner.validate(state.windReliquary));
    trial.restoreProgress(state.windReliquary, ++revision);
  }

  const [threshold, gate] = survey.gate;
  const start = [threshold.x - 1, threshold.y, threshold.z], hit = [gate.x, gate.y, gate.z];
  assert.equal(observe(start, hit, () => false), null);
  assert.notEqual(world.get(threshold.x, threshold.y, threshold.z), BLOCK.AIR);
  settle('entry', start, hit);
  for (const ordinal of [2, 0, 1]) {
    const { approach, interaction } = survey.devices[ordinal];
    settle('bell', [approach.x, approach.y, approach.z], [interaction.x, interaction.y, interaction.z]);
  }

  const gallery = [1586, -39, 1335];
  walkRoute(world, straightSections([survey.anchor, gallery]));
  settle('gallery', gallery, gallery);
  const sanctum = [gallery, [1587,-39,1335], [1587,-39,1326], [1586,-39,1326], [1586,-39,1320],
    [1599,-39,1320], [1599,-39,1301]];
  walkRoute(world, straightSections(sanctum));
  settle('bridge', [1586,-39,1345], [1586,-38,1346]);
  settle('archive', [1586,-39,1389], [1586,-38,1390]);
  settle('return', [1586,-39,1408], [1586,-38,1409]);

  const returnPath = straightSections([[1586,-39,1408],[1586,-39,1410],[1597,-39,1410],[1597,-39,1364],
    [1593,-39,1364],[1593,-39,1357],[1594,-39,1357],[1594,-39,1356],[1598,-39,1356],[1598,-39,1355],
    [1601,-39,1355],[1601,-39,1335],[1599,-39,1335]]);
  walkRoute(world, returnPath);
  const cold = createAetherwildsArrival(survey.seed, { generator });
  const changed = cold.trial.restoreProgress(state.windReliquary, revision);
  assert.equal(changed.length, 20918);
  assert.ok(changed.every(cell => cold.world.get(...cell) === world.get(...cell)));
  assert.equal(state.windReliquary.returnGate, 'return-verified');
  walkRoute(cold.world, returnPath);
});
