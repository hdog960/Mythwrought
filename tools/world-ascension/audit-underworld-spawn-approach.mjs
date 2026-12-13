import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { newPlayer, stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { BLOCK, terrainHeight } from '../../src/voxel.mjs';

const [output, fixture, entranceFixture] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh surface approach report path');
const defaultInput = new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v906-native-underworld-spawn-approach.json', import.meta.url);
const input = fixture ?? defaultInput;
const { seed, generator, spawn, routeSha256, fixtureCells, timing } = JSON.parse(await readFile(input, 'utf8'));
const entrance = JSON.parse(await readFile(entranceFixture ?? new URL('v902-original-underworld-surface-to-lowest.json', defaultInput), 'utf8'));
assert.deepEqual([seed, generator, fixtureCells.at(-1)], [entrance.seed, entrance.generator, entrance.route[0]]);
const route = fixtureCells.map(([x, feet, z]) => [x + .5, feet, z + .5]);
assert.equal(createHash('sha256').update(JSON.stringify(route)).digest('hex'), routeSha256);

const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const live = new Pack2LiveWorld(base);
const before = JSON.stringify(live.save());
const deny = () => { throw Error('Surface route audit cannot write'); };
const storage = { getItem: () => null, setItem: deny, removeItem: deny };
const world = mountClosedV41Entrance(live, storage);
assert.deepEqual(newPlayer(world), spawn);
const scenes = new Map();
const occupied = (...cell) => Boolean(world.getPack2State(...cell));
const deps = { storage, voxelPick: () => null,
  blockAt(...cell) { const block = world.get(...cell); return block !== BLOCK.AIR && block !== 76; },
  editedAt: (...cell) => world.edits.has(cell.join(',')) || occupied(...cell) };
let scene;
world.stagedNonblockCollision = body => scene?.bodyIntersects(body) ?? false;
function selectScenery(player) {
  const { x, feet, z } = player, cx = Math.floor(x / 16), cz = Math.floor(z / 16);
  const caveSection = feet < terrainHeight(Math.floor(x), Math.floor(z), seed) - 2 ? Math.floor(feet / 8) : null;
  const key = [cx, cz, caveSection].join(',');
  if (!scenes.has(key)) {
    const layout = planEnvironmentalScenery(base, cx, cz, { occupied, caveSection });
    scenes.set(key, createCandidateScene(seed, generator, layout, deps));
  }
  scene = scenes.get(key);
}

function browserTargets(track) {
  let anchor = 0;
  return track.filter((point, index) => {
    if (!index) return true;
    const prior = track[index - 1], next = track[index + 1];
    const straight = next && prior[1] === point[1] && point[1] === next[1] &&
      [0, 2].every(axis => point[axis] - prior[axis] === next[axis] - point[axis]);
    if (straight && index - anchor < 12) return false;
    anchor = index;
    return true;
  });
}

function replay(track, start, { name, dtProfile, coast = 0 }, direction) {
  const player = { ...start };
  let frames = 0, peakWater = 0, totalSeconds = 0;
  function step(forward) {
    const dt = dtProfile[frames % dtProfile.length];
    stepPlayer(world, player, { forward, strafe: 0, jump: false }, dt);
    totalSeconds += dt;
    frames++;
    return dt;
  }
  for (const [x, feet, z] of track.slice(1)) {
    let elapsed = 0;
    while (true) {
      selectScenery(player);
      peakWater = Math.max(peakWater, waterImmersion(world, player));
      const dx = x - player.x, dz = z - player.z, distance = Math.hypot(dx, dz);
      if (player.onGround && Math.abs(player.feet - feet) < .05 && distance < .12) break;
      assert.ok(elapsed < 15, JSON.stringify({ name, direction, target: [x, feet, z], player }));
      if (distance > .085) player.yaw = Math.atan2(dx, dz);
      elapsed += step(distance > .085 ? 1 : 0);
    }
    for (let frame = 0; frame < coast; frame++) {
      selectScenery(player);
      step(0);
    }
  }
  assert.equal(peakWater, 0);
  return { name, direction, reached: track.length, frames, peakWater, totalSeconds,
    actual: [player.x, player.feet, player.z] };
}

const [x, feet, z] = route.at(-1);
const exit = { x, feet, z, yaw: 0, pitch: 0, vX: 0, vZ: 0, vY: 0, onGround: true, coyote: .09, jumpBuffer: 0 };
const reports = timing.profiles.flatMap(profile => [
  replay(browserTargets(route), spawn, profile, 'spawn-to-entrance'),
  replay(browserTargets(route.toReversed()), exit, profile, 'entrance-to-spawn'),
]);
assert.equal(JSON.stringify(live.save()), before);
assert.deepEqual(live.pack2Snapshot().cells, []);
await writeFile(output, JSON.stringify({ seed, generator, routeSha256, reports, unchanged: true }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, routeSha256, cases: reports.map(({ name, direction, reached, frames }) =>
  ({ name, direction, reached, frames })) }));
