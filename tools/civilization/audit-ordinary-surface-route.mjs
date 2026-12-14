import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementRegionAt } from '../../src/civilization/site-discovery.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { newPlayer, stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { BLOCK, chunkCoord, collides, terrainHeight } from '../../src/voxel.mjs';

const [output, source, siteId, bootstrap, ...extra] = process.argv.slice(2);
assert.ok(output && source && siteId && !extra.length,
  'Pass OUTPUT NATIVE_DRAFT SITE_ID [PRIOR_ROUTE] or OUTPUT --generator=ID SITE_ID ALTERNATE_INDEX.');
const read = async path => {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
};
const digest = route => createHash('sha256').update(JSON.stringify(route)).digest('hex');
const surveyOnly = source.startsWith('--generator=');
const [native, earlier] = surveyOnly ? [] : await Promise.all([read(source), bootstrap && read(bootstrap)]);
const production = native?.rows.find(row => row.site.id === siteId && row.state === 'native-draft');
const coordinates = /^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/.exec(siteId)?.slice(1).map(Number);
assert.ok(coordinates?.every(Number.isSafeInteger));
const [seed, regionX, regionZ] = coordinates;
assert.equal(seed, seed | 0);
const generator = surveyOnly ? source.slice('--generator='.length) : production?.generator;
assert.ok(surveyOnly ? /^\d+$/.test(bootstrap ?? '') && Number.isSafeInteger(Number(bootstrap)) :
  native.qualifiedVersions > 0 && production?.verifiedServices?.ok && production.seed === seed);
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const live = new Pack2LiveWorld(base);
const initial = JSON.stringify(live.save());
const initialPack2 = JSON.stringify(live.pack2Snapshot());
const deny = () => { throw Error('Read-only original surface survey'); };
const storage = { getItem: () => null, setItem: deny, removeItem: deny };
const world = mountClosedV41Entrance(live, storage);
const primary = discoverProceduralSettlementSite(world, regionX, regionZ);
const site = surveyOnly ? discoverProceduralSettlementSite(world, regionX, regionZ, Number(bootstrap)) : production.site;
assert.equal(primary?.id, siteId);
assert.equal(site?.id, siteId);
const qualification = `ordinary-${site.biome}-${site.classification}-native-approach`;
const spawn = newPlayer(world);
const start = [Math.floor(spawn.x), spawn.feet, Math.floor(spawn.z)];
// Stock exploration starts the survey near the first available regional center.
const [centerX, , centerZ] = primary.center;
const regionId = (x, z) => {
  const { regionX, regionZ } = settlementRegionAt(x, z);
  return `civ:surface-v1:${seed}:${regionX}:${regionZ}`;
};
const heading = Math.atan2(start[2] - centerZ, start[0] - centerX);
let goal;
for (const angle of [0, .15, -.15, .3, -.3, .45, -.45]) {
  for (const distance of [172, 164, 156]) {
    const x = Math.round(centerX + Math.cos(heading + angle) * distance);
    const z = Math.round(centerZ + Math.sin(heading + angle) * distance);
    if (regionId(x, z) !== siteId) continue;
    const bearing = readSettlementPlotBearing(world, x, z, site.biome);
    if (!bearing || bearing.water) continue;
    const feet = bearing.topY + 1;
    if (collides(world, x + .5, feet, z + .5) || !collides(world, x + .5, feet - .002, z + .5) ||
        waterImmersion(world, { x: x + .5, feet, z: z + .5 })) continue;
    goal = [x, feet, z];
    break;
  }
  if (goal) break;
}
assert.ok(goal, 'Original region has no dry stock discovery approach');
const approach = { x: goal[0] + .5, z: goal[2] + .5, lower: goal[1], site: siteId };
const pointKey = point => point.join(',');
const beginKey = pointKey(start), endKey = pointKey(goal);
const edge = (a, b) => [pointKey(a), pointKey(b)].sort().join('/');
const regionalSites = new Map(), checked = new Map(), excluded = new Set();
const occupied = (x, y, z) => Boolean(world.getPack2State(x, y, z));
const scenery = new Map();
const sceneryPorts = { storage, voxelPick: () => null,
  blockAt(...cell) { const block = world.get(...cell); return block !== BLOCK.AIR && block !== 76; },
  editedAt: (...cell) => world.edits.has(pointKey(cell)) || occupied(...cell) };
let scene;
world.stagedNonblockCollision = body => scene?.bodyIntersects(body) ?? false;
function selectScene(x, feet, z) {
  const cx = chunkCoord(x), cz = chunkCoord(z);
  const caveSection = feet < terrainHeight(Math.floor(x), Math.floor(z), seed) - 2 ? Math.floor(feet / 8) : null;
  const key = [cx, cz, caveSection].join(',');
  if (!scenery.has(key)) {
    scenery.set(key, createCandidateScene(seed, generator,
      planEnvironmentalScenery(base, cx, cz, { occupied, caveSection }), sceneryPorts));
  }
  scene = scenery.get(key);
}
function blockedByOtherSite(x, z) {
  const id = regionId(x, z);
  if (id === siteId) return false;
  if (!regionalSites.has(id)) {
    const { regionX, regionZ } = settlementRegionAt(x, z);
    regionalSites.set(id, discoverProceduralSettlementSite(world, regionX, regionZ));
  }
  const other = regionalSites.get(id);
  return other && Math.hypot(x - other.center[0], z - other.center[2]) < 190;
}
function dry(point) {
  const key = pointKey(point);
  if (checked.has(key)) return checked.get(key);
  const [cellX, feet, cellZ] = point;
  const x = cellX + .5, z = cellZ + .5;
  const endpoint = key === beginKey || key === endKey;
  let usable = endpoint || feet >= terrainHeight(cellX, cellZ, seed) - 2 && !blockedByOtherSite(x, z);
  if (usable) {
    selectScene(x, feet, z);
    usable = !collides(world, x, feet, z) && collides(world, x, feet - .002, z) && waterImmersion(world, { x, feet, z }) === 0;
  }
  checked.set(key, usable);
  return usable;
}

const moves = [[1,0], [0,1], [-1,0], [0,-1], [1,1], [-1,1], [-1,-1], [1,-1]];
const priority = ([x, , z]) => Math.hypot(x - goal[0], z - goal[2]);
function push(heap, row) {
  let index = heap.length;
  heap.push(row);
  while (index > 0) {
    const parent = (index - 1) >> 1;
    if (heap[parent].score <= row.score) break;
    heap[index] = heap[parent];
    index = parent;
  }
  heap[index] = row;
}
function pop(heap) {
  const first = heap[0], last = heap.pop();
  if (!heap.length) return first;
  let index = 0;
  while (index * 2 + 1 < heap.length) {
    let child = index * 2 + 1;
    if (child + 1 < heap.length && heap[child + 1].score < heap[child].score) child++;
    if (heap[child].score >= last.score) break;
    heap[index] = heap[child];
    index = child;
  }
  heap[index] = last;
  return first;
}
function search() {
  const first = { point: start, cost: 0, score: priority(start), prior: null };
  const heap = [first], best = new Map([[beginKey, first]]);
  const west = Math.min(start[0], goal[0]) - 280, east = Math.max(start[0], goal[0]) + 280;
  const north = Math.min(start[2], goal[2]) - 280, south = Math.max(start[2], goal[2]) + 280;
  while (heap.length && best.size < 400000) {
    const row = pop(heap), key = pointKey(row.point);
    if (best.get(key) !== row) continue;
    if (key === endKey) {
      const route = [];
      for (let next = row; next; next = next.prior) route.push(next.point);
      return route.reverse();
    }
    const [x, feet, z] = row.point;
    for (const [dx, dz] of moves) {
      const nextX = x + dx, nextZ = z + dz;
      if (nextX < west || nextX > east || nextZ < north || nextZ > south) continue;
      for (const dy of [0, 1, -1]) {
        const point = [nextX, feet + dy, nextZ], nextKey = pointKey(point);
        const cost = row.cost + Math.hypot(dx, dz) + .11 * Math.abs(dy);
        if ((best.get(nextKey)?.cost ?? Infinity) <= cost || excluded.has(edge(point, row.point)) || !dry(point)) continue;
        const next = { point, cost, score: cost + 1.65 * priority(point), prior: row };
        best.set(nextKey, next);
        push(heap, next);
      }
    }
  }
  return null;
}

const controller = { collides, stepPlayer(world, pose, input, seconds) {
  selectScene(pose.x, pose.feet, pose.z);
  return stepPlayer(world, pose, input, seconds);
} };
function replay(route) {
  const [x, feet, z] = route[0];
  selectScene(x + .5, feet, z + .5);
  return traverseRetainedDescent(world, route.map(([x, feet, z]) => ({ x, feet, z })), controller);
}

assert.ok(dry(start) && dry(goal));
const began = performance.now(), cpu = process.cpuUsage();
let route, forward, reverse, reused = false;
if (earlier) {
  assert.deepEqual([earlier.seed, earlier.generator, earlier.approach, earlier.spawn], [seed, generator, approach, spawn]);
  assert.equal(digest(earlier.route), earlier.routeSha256);
  assert.deepEqual([earlier.route[0], earlier.route.at(-1)], [start, goal]);
  // Reopen current terrain and verify the old path with current collision and
  // real movement in both directions before skipping its expensive search.
  forward = replay(earlier.route);
  reverse = replay(earlier.route.toReversed());
  if (forward.ok && reverse.ok) {
    route = earlier.route;
    reused = true;
  }
}
const rejected = [];
for (let attempt = 0; !route && attempt < 24; attempt++) {
  const candidate = search();
  assert.ok(candidate, JSON.stringify({ start, goal, checked: checked.size, rejected }));
  forward = replay(candidate);
  reverse = replay(candidate.toReversed());
  if (forward.ok && reverse.ok) {
    route = candidate;
    break;
  }
  const failed = forward.ok ? reverse : forward;
  const oriented = forward.ok ? candidate.toReversed() : candidate;
  assert.ok(failed.reached > 0 && failed.reached < oriented.length);
  const banned = edge(oriented[failed.reached - 1], oriented[failed.reached]);
  assert.ok(!excluded.has(banned));
  excluded.add(banned);
  rejected.push({ banned, forward, backward: reverse });
}
assert.ok(route, JSON.stringify({ start, goal, checked: checked.size, rejected }));
assert.equal(JSON.stringify(live.save()), initial);
assert.equal(JSON.stringify(world.pack2Snapshot()), initialPack2);
const used = process.cpuUsage(cpu);
const report = { seed, generator, qualification, approach, spawn, route, routeSha256: digest(route), checked: checked.size,
  surveyedCenter: site.center, ...(surveyOnly && { terrainOnly: true }),
  activationCenter: primary.center,
  rejected, forward, reverse, terrainAndPack2Exact: true, reused, milliseconds: Math.round(performance.now() - began),
  cpuMilliseconds: Math.round((used.user + used.system) / 1000) };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ siteId, positions: route.length, checked: checked.size, reused,
  milliseconds: report.milliseconds, cpuMilliseconds: report.cpuMilliseconds }));
