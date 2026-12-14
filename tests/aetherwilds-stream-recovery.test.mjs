import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR as generator } from '../src/environment-ground.mjs';
import { stageEditedChunkBuffers } from '../src/gpu-recovery.mjs';
import { BLOCK, BODY_HEIGHT, collides } from '../src/voxel.mjs';
import { admitUpperGpuBatch } from '../src/world-height-budget.mjs';
import { physicalBodyRegions, physicalRegionAt } from '../src/world-height.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsStream } from '../src/world-ascension/aetherwilds-stream.mjs';

const fixture = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v580-dreadmire-shadow-native.json', import.meta.url);

test('an original Aetherwilds gallery upload retry does not stall its healthy physical neighbors', () => {
  const bytes = readFileSync(fixture);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '21ec3ed7679fa09ebfa58b110ddbe5dc300b9d260a46919acb8bacc133624366');
  const original = JSON.parse(bytes);
  const terrain = createAetherwildsArrival(original.seed, { generator });
  const trial = terrain.regionalTrials.trials.shadow;
  assert.equal(trial.definition.site, original.site);
  trial.openTrial();
  assert.notEqual(terrain.world.get(...original.galleryGate), BLOCK.AIR);

  const first = original.chamberRoutes[0].rows[0];
  const last = original.chamberRoutes[0].rows.at(-1);
  const at = ([x, feet, z]) => ({ x: x + .5, feet, z: z + .5 });
  const ownerAt = ([x, y, z]) => physicalRegionAt(x, y, z);
  const failed = ownerAt(first).key;
  const adjacent = ownerAt(last).key;
  const supportedOwners = cell => {
    const pose = at(cell);
    return physicalBodyRegions({ ...pose, feet: pose.feet - .05, height: BODY_HEIGHT + .05 });
  };
  const regions = new Map(original.chamberRoutes[0].rows.flatMap(supportedOwners).map(region => [region.key, region]));
  assert.deepEqual([failed, adjacent], ['-95,67,-3', '-94,67,-2']);
  const water = new Float32Array();
  const mainResidents = new Map();
  const initial = [...regions.values()].map(({ key, cx, cz, section }) =>
    ({ key, cx, cz, section, water, vertices: terrain.meshChunk(cx, cz, section) }));
  assert.ok(initial.find(item => item.key === failed).vertices.length > 0);

  let nextId = 0, uploadFault = false, pendingError = 0, activeOwner;
  const submitted = [], removed = new Set();
  const gl = {
    NO_ERROR: 0, OUT_OF_MEMORY: 1285, ARRAY_BUFFER: 34962, STATIC_DRAW: 35044,
    createBuffer: () => ({ id: ++nextId }), bindBuffer() {}, isContextLost: () => false,
    getError() { const code = pendingError; pendingError = 0; return code; },
    bufferData() {
      submitted.push(activeOwner);
      if (uploadFault && activeOwner === failed) pendingError = gl.OUT_OF_MEMORY;
    },
    deleteBuffer(buffer) { removed.add(buffer); },
  };
  const resident = stageEditedChunkBuffers(gl, initial);
  const budget = admitUpperGpuBatch(mainResidents, initial);
  const stream = createAetherwildsStream(gl, (cx, cz, section, key) => {
    activeOwner = key;
    return terrain.meshChunk(cx, cz, section);
  }, mainResidents, resident, budget, new Set());
  const old = new Map(resident.map(({ key, buffer }) => [key, buffer]));
  submitted.length = 0;

  const changed = trial.openGallery(original.activations.at(-1).state, 5);
  assert.equal(changed.length, original.changed[0]);
  assert.equal(terrain.world.get(...original.galleryGate), BLOCK.AIR);
  const queued = [...new Set(changed.map(cell => ownerAt(cell).key))].filter(key => stream.owners.has(key));
  assert.equal(queued[0], failed);
  assert.ok(queued.length > 1);
  assert.ok(queued.includes(adjacent));
  for (const cell of [first, last]) {
    const { x, feet, z } = at(cell);
    assert.ok(!collides(terrain.world, x, feet, z) && collides(terrain.world, x, feet - .05, z));
    assert.ok(stream.contains(at(cell)));
  }
  stream.requestRefresh(changed, { blockMotion: true });
  assert.equal(stream.contains(at(first)), false);
  assert.equal(stream.contains(at(last)), false);

  uploadFault = true;
  stream.refresh(0);
  assert.deepEqual(submitted, [failed]);
  assert.equal(stream.owners.get(failed).buffer, old.get(failed));
  assert.equal(removed.has(old.get(failed)), false);
  for (let index = 1; index < queued.length; index++) {
    stream.refresh(index * 16);
    assert.deepEqual(submitted, queued.slice(0, index + 1), 'Each ready owner receives at most one upload per frame');
  }
  assert.equal(stream.contains(at(last)), true);
  assert.equal(stream.contains(at(first)), false);
  assert.equal(removed.has(old.get(adjacent)), true);
  assert.equal(stream.stats().refreshed, queued.length - 1);

  stream.refresh(249);
  assert.deepEqual(submitted, queued, 'The failing owner retains its retry delay');
  stream.refresh(250);
  assert.deepEqual(submitted, [...queued, failed]);
  assert.equal(stream.owners.get(failed).buffer, old.get(failed));
  assert.equal(stream.contains(at(first)), false);
  uploadFault = false;
  stream.refresh(749);
  assert.equal(submitted.length, queued.length + 1, 'The second fault retains exponential backoff');
  stream.refresh(750);
  assert.deepEqual(submitted, [...queued, failed, failed]);
  assert.equal(stream.contains(at(first)), true);
  assert.equal(removed.has(old.get(failed)), true);
  assert.deepEqual([stream.stats().owners, stream.stats().refreshed], [regions.size, queued.length]);
});
