import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { DIMENSION } from '../src/aetherwilds/provider.mjs';
import { WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR as generator,
  WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR as previousGenerator } from '../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsSporeTrialOwner } from '../src/world-ascension/aetherwilds-spore-trial-owner.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);

test('the surveyed Fungal trial and both rooms reconstruct through the original progression', () => {
  const proof = JSON.parse(readFileSync(new URL('v553-surveyed-fungal-native.json', evidence)));
  const { samples: [{ route: approach }] } = JSON.parse(gunzipSync(readFileSync(
    new URL('v553-surveyed-fungal-approach.json.gz', evidence))));
  const { seed, site, gate, devices, galleryRoute, bloomRoute, portal, gallery, bloom } = proof;
  const terrain = createAetherwildsArrival(seed, { generator });
  const { world, sporeTrial: trial } = terrain;
  const previous = createAetherwildsArrival(seed, { generator: previousGenerator });
  assert.equal(previous.sporeTrial, null);
  assert.equal(previous.trial.site, terrain.trial.site);
  assert.deepEqual(previous.arrival, terrain.arrival);
  assert.equal(trial.site, site);

  function walk(route, count) {
    const points = route.map(([x, feet, z]) => ({ x, feet, z }));
    for (const direction of [points, points.toReversed()]) {
      const result = traverseRetainedDescent(world, direction);
      assert.equal(result.ok, true, JSON.stringify(result));
      assert.equal(result.reached, count);
    }
  }

  walk(approach, 1201);
  const crossing = 'native-surveyed-fungal-qualification';
  let observation, revision = 0;
  let state = { crossing: { player: { dimension: DIMENSION }, pending: false, lastCrossingId: crossing } };
  const owner = createAetherwildsSporeTrialOwner('world:' + seed, { observe: () => observation, trial });

  function commit({ x, y, z }, kind, target) {
    const player = { x: x + .5, feet: y, z: z + .5, onGround: true };
    const eye = [player.x, player.feet + 1.55, player.z];
    const ray = target ? [target.x + .5 - eye[0], target.y + .5 - eye[1], target.z + .5 - eye[2]] : [1, 0, 0];
    const facing = ray.map(value => value / Math.hypot(...ray));
    assert.equal(trial.observe(player, eye, facing, () => false, terrain), null);
    observation = trial.observe(player, eye, facing, () => true, terrain);
    assert.equal(observation?.kind, kind);
    const next = owner.plan({ source: 'aetherwilds:spore-lantern', sourceRevision: crossing,
      expectedRevision: revision, attemptId: String(revision + 1), evidence: JSON.stringify(observation) }, state);
    assert.ok(next);
    state = JSON.parse(next.state);
    revision++;
    assert.equal(owner.validate(state.sporeTrial), true);
  }

  const [door] = gate;
  commit({ x: door.x - 1, y: door.y, z: door.z }, 'spore-entry', gate[1]);
  const gateCells = trial.openTrial();
  assert.equal(trial.prepareGallery(state.sporeTrial.relays, revision), false);
  for (const { approach, interaction } of devices.slice(0, 2)) commit(approach, 'spore-toggle', interaction);

  commit({ x: portal.x, y: door.y, z: portal.fromZ }, 'spore-gallery', { x: portal.x, y: door.y + 1, z: portal.z });
  const galleryCells = trial.openGallery(state.sporeTrial.relays, revision);
  assert.equal(galleryCells.length, 6822);
  walk(galleryRoute, 51);

  commit({ x: gallery.x, y: gallery.y + 1, z: gallery.z }, 'spore-sanctum');
  const bloomCells = trial.openSanctum(revision);
  assert.equal(bloomCells.length, 6604);
  walk(bloomRoute, 75);
  assert.equal(terrain.nearbyLandmark({ x: bloom.x + .5, feet: bloom.y + 1, z: bloom.z + .5, onGround: true }), 'Bloom sanctum');
  assert.deepEqual(state.sporeTrial, proof.record);

  const reopened = createAetherwildsArrival(seed, { generator });
  assert.deepEqual(reopened.sporeTrial.openTrial(), gateCells);
  assert.deepEqual(reopened.sporeTrial.openGallery(state.sporeTrial.relays, revision - 1), galleryCells);
  assert.deepEqual(reopened.sporeTrial.openSanctum(revision), bloomCells);
  for (const cell of [...gateCells, ...galleryCells, ...bloomCells]) assert.equal(reopened.world.get(...cell), world.get(...cell));
});
