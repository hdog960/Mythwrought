import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openStockDuplicativeWorld } from '../src/duplicative-rpg/stock-world.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, surveyCombinedRandomSeed } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { readFrontierLift } from '../src/veilreach-expansion/windcut-lift.mjs';
import { collides } from '../src/voxel.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';
import { overlandStops } from './helpers/aetherwilds-stock-walk.mjs';

const [output, variant, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length && (!variant || variant === '--outside-guard'));
const guarded = variant === '--outside-guard';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const archived = new URL('../docs/developer-checkpoints/evidence/2026-12-14/cloudwell-v85-rim-circuit-orthogonal-approach-native.json.gz',
  import.meta.url);
const bytes = await readFile(archived);
assert.equal(sha(bytes), '88f23d744f17712774f5d63fbcd348a16b62048117e52996c61fcc84093f4be8');
const prior = JSON.parse(gunzipSync(bytes));
assert.equal(sha(JSON.stringify(prior.route)), prior.routeSha256);
const { seed } = prior;
const generator = 'mythwrought-world-ascension-v92-cloudwell-ring';
const began = performance.now();
assert.deepEqual(surveyCombinedRandomSeed(seed, generator,
  { allowRotatedStairFallback: true, allowSurveyedFrontierFallback: false }), { seed, generator });
const { indexedDB } = nativeJournalDatabases();
const openNative = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const slot = await openStockDuplicativeWorld({ indexedDB, seed, openNative, create: true });
const physical = () => JSON.stringify([slot.world.save(), slot.world.pack2Snapshot()]);
const original = physical();
const base = slot.world.base;
const { approach: vent, islands } = base.celestialFrontierArchipelago;
assert.deepEqual(vent, prior.approach);
const position = () => {
  const { x, y, z } = slot.session.player.pose;
  return [x, y, z];
};
const spawn = position();
assert.deepEqual(spawn, [prior.spawn.x, prior.spawn.feet, prior.spawn.z]);
const step = move => slot.step(move, { readWind: pose => readFrontierLift(slot.world, pose) });
const center = ([x,y,z]) => [x + .5, y, z + .5];

function walk(target, maxFrames) {
  for (let frame = 0; frame < maxFrames; frame++) {
    const [x, y, z] = position();
    const dx = target[0] - x, dz = target[2] - z;
    const range = Math.hypot(dx, dz);
    if (Math.abs(y - target[1]) < .045 && range < .14 && slot.movementState().onGround)
      return { ok: true, frames: frame, pose: [x,y,z] };
    assert.ok(step(range > .085 ? { forward: 1, yaw: Math.atan2(dx, dz) } : {}));
  }
  return { ok: false, target, pose: position() };
}

function findLocalRoute(endpoint, initial) {
  const geometry = { get: (...point) => base.naturalAndLandmarkBlock(...point), getPack2State: () => null };
  const supported = new Map();
  const standing = point => {
    const key = point.join(), [x,y,z] = center(point);
    if (!supported.has(key))
      supported.set(key, !collides(geometry, x, y, z) && collides(geometry, x, y - .025, z));
    return supported.get(key);
  };
  assert.ok(standing(endpoint));
  const directions = [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  const back = new Map([[initial.join(), null]]), frontier = [initial];
  const end = endpoint.join();
  const cells = points => points.map(([x,feet,z]) => ({ x, feet, z }));
  for (let cursor = 0; cursor < frontier.length && frontier.length < 2000 && !back.has(end); cursor++) {
    const current = frontier[cursor], [x,y,z] = current;
    for (const [dx,dz] of directions) {
      for (const dy of [0,1,-1]) {
        const next = [x + dx, y + dy, z + dz], key = next.join();
        if (next[0] < 556 || next[0] > 584 || next[2] < 505 || next[2] > 531 || next[1] < 144 || next[1] > 157 ||
            back.has(key) || !standing(next)) continue;
        if (guarded && key !== end && Math.hypot(next[0] + .5 - 577.5, next[1] - 152, next[2] + .5 - 521.5) < 2.49) continue;
        if (!traverseRetainedDescent(geometry, cells([current, next])).ok) continue;
        back.set(key, current);
        frontier.push(next);
      }
    }
  }
  if (!back.has(end)) return { refused: true, target: endpoint, admitted: frontier.length };
  const route = [endpoint];
  for (let last = back.get(end); last !== null; last = back.get(last.join())) route.unshift(last);
  const course = cells(route);
  return { route, forward: traverseRetainedDescent(geometry, course),
    reverse: traverseRetainedDescent(geometry, course.toReversed()), checked: frontier.length };
}

try {
  const surface = overlandStops(prior.route, [], true);
  const report = { seed, generator, sourceVersion: base.upperSourceProfile.sourceVersion, spawn, vent,
    legacyRouteSha: sha(bytes), legacyRoutePlanSha: prior.routeSha256,
    mountedScenery: false, stockTemporalPhysics: true, surfaceStops: surface.length };
  assert.ok(step({}));
  for (const point of surface) assert.ok(walk(point, 280).ok, 'Original surface stop ' + point.join());
  assert.ok(walk([vent.x, vent.lower, vent.z], 120).ok);
  assert.ok(step({ jump: true, yaw: Math.PI / 2 }));
  let frames = 1;
  while (frames < 2200 && position()[1] < vent.upper - .015) {
    assert.ok(step({}));
    frames++;
  }
  assert.ok(Math.abs(position()[1] - vent.upper) < .015);
  report.ascent = { frames, pose: position() };
  const islandCenter = ({x,floor,z}) => center([x, floor + 1, z]);
  report.shelf = walk(islandCenter(islands[0]), 5200);
  report.terraces = walk(islandCenter(islands[1]), 8500);
  assert.ok(report.shelf.ok && report.terraces.ok);
  report.arrivalWorldTimeMs = slot.readWorldTimeMs();
  report.local = findLocalRoute([575,152,521], [568,147,516]);
  if (guarded) {
    assert.ok(report.local.refused);
  } else {
    assert.ok(report.local.forward.ok && report.local.reverse.ok);
    report.local.temporal = report.local.route.slice(1).map(point => walk(center(point), 300));
    assert.ok(report.local.temporal.every(stop => stop.ok));
  }
  assert.equal(physical(), original);
  report.exactNoPhysicalEdits = true;
  report.milliseconds = Math.round(performance.now() - began);
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
} finally {
  slot.close();
}
