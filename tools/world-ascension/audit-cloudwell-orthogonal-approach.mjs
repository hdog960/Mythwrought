import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { newPlayer, stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { hasCloudwellRimCircuit } from '../../src/veilreach-expansion/frontier-commissions.mjs';
import { BLOCK, chunkCoord, collides, terrainHeight } from '../../src/voxel.mjs';
import { overlandStops } from '../../tests/helpers/aetherwilds-stock-walk.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output?.endsWith('.json.gz') && !extra.length, 'Pass a fresh Cloudwell native route .json.gz path');
const started = performance.now();
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const [originalBytes, firstBytes] = await Promise.all([
  'cloudwell-v85-rim-circuit-stock-approach-native.json.gz',
  'cloudwell-v1232-first-installed-refusal/report.json.gz',
].map(async file => gunzipSync(await readFile(new URL(file, evidence)))));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const original = JSON.parse(originalBytes), first = JSON.parse(firstBytes);
assert.equal(digest(firstBytes), '841a04da11f51d7d9a7e28af53a093cd0765b8c1967b899d2e609075d47b2422');
assert.equal(digest(JSON.stringify(original.route)), original.routeSha256);
assert.equal(first.routeSha256, original.routeSha256);
assert.equal(first.surfaceStops.length, 286);
assert.deepEqual(first.directedSpans, []);
const refusal = JSON.parse(first.failure.split('\n')[0]);
const originalStops = overlandStops(original.route, [], true);
const retained = first.surfaceStops.map(({ point }) => point);
assert.deepEqual(retained, originalStops.slice(0, retained.length));
assert.deepEqual(retained.at(-1), [284.5, 5, 286.5]);
assert.deepEqual(refusal.point, [285.5, 5, 287.5]);
assert.deepEqual(originalStops[retained.length], refusal.point);
const route = original.route.map(point => [...point]);
assert.deepEqual(route.slice(286, 288), [[284, 5, 286], [285, 5, 287]]);
const waypoint = [285, 5, 286];
route.splice(287, 0, waypoint);
assert.deepEqual([route[0], route.at(-1)], [original.route[0], original.route.at(-1)]);
assert.deepEqual(overlandStops(route, [], true), [
  ...retained, [waypoint[0] + .5, waypoint[1], waypoint[2] + .5], ...originalStops.slice(retained.length),
]);

const { seed, generator, sourceVersion, spawn, approach } = original;
assert.deepEqual([first.seed, first.generator, first.sourceVersion], [seed, generator, sourceVersion]);
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
assert.ok(hasCloudwellRimCircuit(base));
assert.equal(base.upperSourceProfile.sourceVersion, sourceVersion);
assert.deepEqual(newPlayer(world), spawn);
assert.deepEqual(base.celestialFrontierArchipelago.approach, approach);
const save = world.save(), pack2 = world.pack2Snapshot();
const deny = () => { throw Error('Cloudwell native verification is read-only'); };
const storage = { getItem: () => null, setItem: deny, removeItem: deny };
const occupied = (x, y, z) => Boolean(world.getPack2State(x, y, z));
const ports = {
  storage, voxelPick: () => null,
  blockAt(...cell) {
    const block = world.get(...cell);
    return block !== BLOCK.AIR && block !== 76;
  },
  editedAt: (...cell) => world.edits.has(cell.join(',')) || occupied(...cell),
};
const scenes = new Map();
let activeScene;
world.stagedNonblockCollision = body => activeScene?.bodyIntersects(body) ?? false;
function selectScene({ x, feet, z }) {
  const cx = chunkCoord(x), cz = chunkCoord(z), roof = terrainHeight(Math.floor(x), Math.floor(z), seed) - 2;
  const caveSection = feet < roof ? Math.floor(feet / 8) : null;
  const key = [cx, cz, caveSection].join(',');
  if (!scenes.has(key)) scenes.set(key, createCandidateScene(seed, generator,
    planEnvironmentalScenery(base, cx, cz, { occupied, caveSection }), ports));
  activeScene = scenes.get(key);
}
const controller = {
  collides,
  stepPlayer(world, pose, input, dt) {
    selectScene(pose);
    assert.equal(waterImmersion(world, pose), 0, 'The original approach must remain dry');
    return stepPlayer(world, pose, input, dt);
  },
};
function traverse(cells) {
  const points = cells.map(([x, feet, z]) => ({ x, feet, z }));
  const start = points[0];
  selectScene({ x: start.x + .5, feet: start.feet, z: start.z + .5 });
  return traverseRetainedDescent(world, points, controller);
}
const { x, feet, z } = refusal.pose;
const start = { ...refusal.pose, yaw: Math.atan2(refusal.point[0] - x, refusal.point[2] - z), vX: 0, vY: 0, vZ: 0 };
for (let frame = 0; frame < 120 && Math.hypot(refusal.point[0] - start.x, refusal.point[2] - start.z) >= .14; frame++) {
  const step = controller.stepPlayer(world, start, { forward: 1, strafe: 0, jump: false }, 1 / 60);
  assert.equal(step.hitWall, false);
}
const reversal = Math.hypot(refusal.point[0] - start.x, refusal.point[2] - start.z);
assert.ok(reversal < .14 && Math.abs(start.feet - feet) < .045 && start.onGround);
const forward = traverse(route), reverse = traverse(route.toReversed());
assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
assert.deepEqual(world.save(), save);
assert.deepEqual(world.pack2Snapshot(), pack2);
const result = {
  ...original, route, routeSha256: digest(JSON.stringify(route)), forward, reverse, sceneryChunks: scenes.size,
  elapsedMs: Math.round(performance.now() - started),
  detour: {
    firstInstalledReportSha256: digest(firstBytes), originalProofSha256: digest(originalBytes),
    originalRouteSha256: original.routeSha256, reusedAscentAtSameEndpoint: true,
    retainedStops: retained.length, waypoint: [waypoint[0] + .5, waypoint[1], waypoint[2] + .5],
    originalTarget: refusal.point, nativeDirectCheck: { grounded: start.onGround, distanceXZ: reversal, tolerance: .14 },
  },
};
await writeFile(output, gzipSync(JSON.stringify(result, null, 2) + '\n', { level: 9 }), { flag: 'wx' });
console.log(JSON.stringify({ routeSha256: result.routeSha256, positions: route.length, forward, reverse,
  preservedPrefix: retained.length, originalTarget: refusal.point, addedWaypoint: result.detour.waypoint,
  nativeDirectCheck: result.detour.nativeDirectCheck, sceneryChunks: scenes.size, terrainAndPack2Exact: true }));
