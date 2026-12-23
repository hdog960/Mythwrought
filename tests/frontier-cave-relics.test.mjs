import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { forwardVector, MAX_PITCH } from '../src/camera.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { frontierCaveRelics, inspectMountedFrontierCaveRelic, mountedFrontierCaveRelic } from '../src/veilreach-expansion/frontier-cave-relics.mjs';
import { worldGeneratorForFrontierCavern } from '../src/veilreach-expansion/frontier-cavern-catalog.mjs';

const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-12/v874-frontier-native-cavern-cohort.json.gz', import.meta.url);
const { accepted } = JSON.parse(gunzipSync(await readFile(archive)));
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

for (const { id, cavern } of frontierCaveRelics) {
  test(`the original ${cavern} roof authorizes only its signed relic inspection`, () => {
    const expected = accepted.find(row => row.id === cavern);
    assert.ok(expected);
    const { seed, generator, sourceVersion, cutSha256, landmark } = expected;
    assert.equal(generator, worldGeneratorForFrontierCavern(cavern));
    const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
    const world = new Pack2LiveWorld(base);
    const saved = world.save(), pack2 = world.pack2Snapshot();
    assert.equal(base.upperSourceProfile.sourceVersion, sourceVersion);
    assert.equal(digest(base.celestialFrontierCavern.cuts), cutSha256);
    assert.deepEqual(base.celestialFrontierCavern.landmark, landmark);
    const relic = mountedFrontierCaveRelic(world);
    assert.equal(relic?.id, id);
    const [x, feet, z] = landmark.point;
    const cell = [x, landmark.roof, z];
    assert.deepEqual(relic.cell, cell);
    const player = { x: x + .5, feet, z: z + .5, onGround: true };
    const sight = { eye: [player.x, feet + 1.55, player.z], direction: forwardVector(0, MAX_PITCH) };
    const inspect = (pose = player, visible = () => true, aim = sight) =>
      inspectMountedFrontierCaveRelic(relic, world, pose, visible, aim);
    assert.deepEqual(inspect(), { id, cavern, cell });
    assert.equal(inspect({ ...player, onGround: false }), null);
    assert.equal(inspect(player, (_x, y) => y !== landmark.roof), null);
    assert.equal(inspect(player, undefined, { ...sight, direction: [0, -1, 0] }), null);
    const key = cell.join(',');
    world.edits.set(key, world.get(...cell));
    assert.equal(inspect(), null);
    world.edits.delete(key);
    assert.deepEqual(world.save(), saved);
    assert.deepEqual(world.pack2Snapshot(), pack2);
  });
}

test('the ordinary Skyroot cavern keeps its observation without a Frontier cave relic', () => {
  const { seed, generator } = accepted.find(row => row.id === 'skyroot-throat');
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  assert.equal(world.base.celestialFrontierCavern.id, 'skyroot-throat');
  assert.equal(mountedFrontierCaveRelic(world), null);
});
