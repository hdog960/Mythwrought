import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { observeIcetrailRoof } from '../../src/civilization/icetrail-animal-shelter.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [stagePath, option, ...extra] = process.argv.slice(2);
assert.ok(stagePath && !extra.length && (!option || option === '--alternate-snow'),
  'Pass the exact reviewed v55 Snow stage and optionally --alternate-snow.');
const { review } = await (option === '--alternate-snow' ? import('../../assets/civilization/seed38612-v55-snow/review.mjs')
  : import('../../assets/civilization/seed27193-v55-snow/procedural-review.mjs'));
const bytes = await readFile(stagePath);
const { placement, paved } = JSON.parse(stagePath.endsWith('.gz') ? gunzipSync(bytes) : bytes);
const sha = body => createHash('sha256').update(body).digest('hex');
assert.equal(sha(placement), review.placementSha256);
assert.equal(sha(paved), review.pavedStageSha256);
const { stage } = openVillagePlacementStage(paved, review.scope);
const stable = stage.plots.find(plot => plot.canonicalId === 'r1:stable:snow:small:004');
assert.deepEqual(stable, review.selection.find(plot => plot.canonicalId === 'r1:stable:snow:small:004'));
assert.equal(stable.turns, 0);
const [originX, floor, originZ] = stable.origin;

const observations = await inspectSavedVillageStage(paved, world => {
  const original = world.save();
  const sourceRevision = createMobSourceRevision(world);
  const results = [];
  const pens = [[5, 5, 9], [5, 13, 9], [15, 5, 8], [15, 13, 8]];
  const observeRoof = (mob, query) => observeIcetrailRoof(world, stable.origin, mob, query);
  for (const [px, pz, roofHeight] of pens) {
    const position = [originX + px + .5, floor + 1, originZ + pz + .5];
    const roof = [originX + px, floor + roofHeight, originZ + pz];
    const player = [position[0], position[1], position[2] + 1.5];
    const eye = [player[0], player[1] + 1.55, player[2]];
    const aim = [0, -.9, -1.5];
    const direction = aim.map(value => value / Math.hypot(...aim));
    const storage = storageForVillageImage(review.scope.seed, stage.staged);
    const ports = { world, seed: review.scope.seed, storage, resident: () => true, biomeAt: () => 'snow',
      skyAt: () => ({ light: .8, dayPhase: 'day' }), caveAt: () => ({ underground: false }), playerAt: () => player, sourceRevision };
    const open = () => createLiveMobSession(ports);
    const live = open();
    let id, saved;
    try {
      id = live.engine.spawn('cow', position);
      assert.ok(id);
      assert.equal(live.ownedAnimalShelter(eye, direction, observeRoof), null);
      assert.equal(live.interact(), 'Cow tamed', JSON.stringify({ position, player,
        state: live.engine.get(id)?.state, environment: live.query.environment(position) }));
      saved = live.ownedAnimalShelter(eye, direction, observeRoof);
      assert.ok(saved?.shelter.includes('Windbreak Stable'));
      assert.equal(world.get(...roof), BLOCK.WOOD);
      assert.equal(world.set(...roof, BLOCK.AIR), true);
      try { assert.equal(live.ownedAnimalShelter(eye, direction, observeRoof), null); }
      finally { assert.equal(world.set(...roof, BLOCK.WOOD), true); }
      assert.deepEqual(live.ownedAnimalShelter(eye, direction, observeRoof), saved);
      assert.equal(live.save(), true);
    } finally { live.dispose(); }
    const reopened = open();
    try {
      assert.ok(reopened.engine.get(id));
      assert.deepEqual(reopened.ownedAnimalShelter(eye, direction, observeRoof), saved);
    } finally { reopened.dispose(); }
    results.push({ position, roof, animal: saved.animal, shelter: saved.shelter,
      refusedUntamed: true, revokedMissingRoof: true, exactOwnedReopen: true });
  }
  assert.deepEqual(world.save(), original);
  return results;
});
console.log(JSON.stringify({ scope: review.scope, placement: review.placementSha256, paving: review.pavedStageSha256,
  stable: stable.canonicalId, sourceVersion: stable.sourceVersion, observations, exactWorldAfterRestore: true }, null, 2));
