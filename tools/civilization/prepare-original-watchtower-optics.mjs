import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openManual14ExpandedStore } from '../../src/builder-assets/manual14-expanded-store.mjs';
import { openManual14ConstructionWorldStorage } from '../../src/civilization/manual14-construction-world-storage.mjs';
import { draftVillagePlacementStorage } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { calculateGripWidth } from '../../src/layout.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK, collides, raycast } from '../../src/voxel.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output, mode, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length && (mode === undefined || ['--detail', '--medium', '--medium-detail'].includes(mode)),
  'Pass PINNED_BUILDER FRESH_OPTICAL_PLAN.json.gz [--detail | --medium | --medium-detail]');
const started = performance.now();
const medium = mode === '--medium' || mode === '--medium-detail';
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const packed = await readFile(new URL(medium ? 'original-temperate-medium-watchtower-native-v12-fixture.json.gz' :
  'original-temperate-watchtower-expanded-stock-fixture.json.gz', evidence));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const fixtureSha256 = medium ? '1f180c161a2752cd33f632e5e90bffe40dc7c8ac09bd85d55a7c302a64fec1e8' :
  '36920441f16aca3c26637ba9dfb14505c1e34a0941cd4490ec8c5ce19ed94f4e';
assert.equal(hash(packed), fixtureSha256);
const fixture = JSON.parse(gunzipSync(packed));
const { identity, paving } = fixture;
const { stage } = openVillagePlacementStage(paving, identity);
const tower = medium ? stage.plots.find(({ canonicalId }) => canonicalId === 'r3:watchtower:temperate:medium:1') : fixture.tower;
assert.ok(tower && tower.turns === 0);
const expected = medium ? [fixture.result.placement, fixture.result.paving] : fixture.expected;
const { seed } = identity;
const storage = draftVillagePlacementStorage(seed, stage.staged);
const construction = await openManual14ExpandedStore(storage, identity);
assert.equal(construction.state, 'current');
const port = openManual14ConstructionWorldStorage(storage, { ...identity,
  constructionFence: stage.staged.constructionFence[0], manual14: stage.staged.manual14 });
const { source, world } = openM2World(port, planM2WorldChoice(String(seed)));
assert.equal(source, 'primary');
mountSettlementConstruction(world, port, { includePack3: true, allowCompactPack1: true, expandedManual14Store: construction });
const { sources, inherited, builderHead, builderTree } = await openPinnedBuilderSources(builder);
const pin = sources.get(tower.canonicalId);
assert.equal(pin.version, tower.sourceVersion);
const { blueprint } = await readPinnedBlueprint(inherited, pin);
const geometry = blueprint.modules.flatMap(({ cells, role }) => cells.map(([x, y, z, asset]) => ({ local: [x, y, z], asset, role })));
const at = point => point.map((value, axis) => value + tower.origin[axis]);
const center = point => point.map(value => value + .5);
const eyeOf = ([x, feet, z]) => [x, feet + 1.55, z];
const minus = (a, b) => a.map((value, axis) => value - b[axis]);
const dot = (a, b) => a.reduce((total, value, axis) => total + value * b[axis], 0);
const same = (a, b) => a?.join(',') === b.join(',');
const viewport = { width: 932, height: 430 };
const framebuffer = [viewport.width - calculateGripWidth(viewport.width, viewport.height, 'regular') * 2, viewport.height - 61];
const halfFov = Math.tan(Math.PI / 5);
const look = medium ? fixture.result.navigation.route.map(({ x, feet, z }) => [x + .5, feet, z + .5]) :
  fixture.walk.slice(-fixture.native.originalObservationStops);

function inFrame(stance, aim, point, margin = .84) {
  const eye = eyeOf(stance), direction = minus(aim, eye), length = Math.hypot(...direction);
  const [x, y, z] = direction.map(value => value / length), horizontal = Math.hypot(x, z);
  const right = [z / horizontal, 0, -x / horizontal], up = [-x * y / horizontal, horizontal, -z * y / horizontal];
  const local = minus(point, eye), depth = dot(local, [x, y, z]);
  return depth > 0 && Math.abs(dot(local, right)) < depth * halfFov * framebuffer[0] / framebuffer[1] * margin &&
    Math.abs(dot(local, up)) < depth * halfFov * margin;
}
function cast(stance, aim, margin = .05) {
  const eye = eyeOf(stance), direction = minus(aim, eye);
  return raycast(world, eye, direction, Math.hypot(...direction) + margin);
}
function grounded([x, feet, z]) {
  return !collides(world, x, feet, z) && collides(world, x, feet - .002, z) &&
    !collides(world, x, Math.ceil(feet - .002) + .01, z);
}
function natural(x, z) {
  const [wx, , wz] = at([x, 0, z]);
  const bearing = readSettlementPlotBearing(world, wx, wz, 'temperate');
  if (!bearing || bearing.water) return null;
  return [wx + .5, bearing.topY + 1, wz + .5];
}
const supported = point => world.manual14Layer.get(point)?.numericId ?? world.pack3Runtime.get(point)?.id ?? world.get(...point);
function targetsInFrame(stance, aim, rows) {
  return rows.flatMap(({ local, asset, role }) => {
    const point = at(local), [x, y, z] = point;
    const sample = [[x + .5, y + .42, z + .5], [x + .25, y + .24, z + .75], [x + .75, y + .75, z + .25]]
      .find(sample => inFrame(stance, aim, sample) && same(cast(stance, sample)?.hit, point));
    return sample ? [{ point, sample, asset, role, numericId: supported(point), sourceY: local[1] }] : [];
  });
}

const min = geometry[0].local.slice(), max = min.slice();
for (const { local } of geometry) for (let axis = 0; axis < 3; axis++) {
  min[axis] = Math.min(min[axis], local[axis]);
  max[axis] = Math.max(max[axis], local[axis]);
}
const corners = [min[0], max[0] + 1].flatMap(x =>
  [min[1], max[1] + 1].flatMap(y => [min[2], max[2] + 1].map(z => at([x, y, z]))));
function pickExterior(id, side) {
  const cross = side < 0 ? [11, 3, 19, -4, -12] : [11, 5, 18, 25, 30];
  const ground = [24, 29, 34, 39, 44].flatMap(distance =>
    cross.map(x => natural(x, side > 0 ? max[2] + distance : min[2] - distance)));
  const aim = at([11.5, 7.75, 13.5]), roles = new Set(['foundation', 'wall', 'battlement']);
  const samples = geometry.filter(({ local: [x, y, z], role }) => roles.has(role) &&
    (side > 0 ? z >= max[2] - 1 : z <= 1 || x <= 1) && x % 4 === 0 && [0, 2, 6, 10, 13, 15].includes(y));
  for (const stance of ground) {
    if (!stance || !grounded(stance) || !corners.every(point => inFrame(stance, aim, point))) continue;
    const targets = targetsInFrame(stance, aim, samples);
    if (targets.length >= 8 && targets.some(marker => marker.sourceY <= 2) && targets.some(marker => marker.sourceY >= 13))
      return { id, stance, aim, targets };
  }
  assert.fail('No full grounded original exterior with low and high source markers: ' + id);
}

function pickStair() {
  const rows = geometry.filter(({ role }) => role === 'stair');
  const stances = look.filter(([x, feet, z]) => x <= tower.origin[0] + 11 && feet <= tower.origin[1] + 9 &&
    z <= tower.origin[2] + 11 && grounded([x, feet, z]));
  for (const stance of stances) for (const local of [[3.7, 4, 6.5], [3.7, 6, 8], [3.7, 8, 10]]) {
    const aim = at(local);
    if (Math.hypot(...minus(aim, eyeOf(stance))) < 2.5) continue;
    const targets = targetsInFrame(stance, aim, rows);
    const levels = new Set(targets.map(marker => marker.sourceY));
    if (targets.length >= 4 && levels.size >= 3) return { id: 'original-stair', stance, aim, targets };
  }
  assert.fail('No grounded stair view covers original treads on three levels');
}

function pickSignal() {
  const original = blueprint.features.find(row => row.name === 'static observation signal mount');
  assert.equal(original.assetRef, null);
  const anchor = at(original.position);
  assert.equal(supported(anchor), BLOCK.AIR);
  const floor = geometry.find(({ local }) => same(local, [20, 14, 3]));
  assert.equal(floor?.asset, 'pack1:007');
  const markers = [floor, ...geometry.filter(({ local: [x, y, z], role }) =>
    role === 'battlement' && x === 22 && y === 15 && z >= 1 && z <= 5)];
  const stances = [16, 17, 18, 14, 12, 10].flatMap(x =>
    [3, 4, 5, 2, 6].flatMap(z => [at([x + .5, 15, z + .5]), at([x + .5, 14.5, z + .5])]));
  const aim = at([20.5, 15.25, 3.5]);
  for (const stance of stances) {
    if (!grounded(stance) || cast(stance, aim, -.02)) continue;
    const targets = targetsInFrame(stance, aim, markers);
    if (targets.length >= 2 && targets.some(marker => same(marker.point, at(floor.local))))
      return { id: 'static-signal-anchor', stance, aim, targets, emptyAnchor: anchor, originalDependency: original.unresolvedDependency };
  }
  assert.fail('No grounded view of the empty original signal anchor with its authored floor and parapet');
}

function pickRearDetail() {
  const lowest = [1, 4, 7, 10, 13, 16, 19, 21].map(x => {
    const point = at([x, 0, 0]), sample = at([x + .5, .48, .035]);
    assert.equal(supported(point), BLOCK.STONE);
    return { point, sample, asset: 'builtin:stone', role: 'foundation', numericId: BLOCK.STONE, sourceY: 0 };
  });
  const aim = at([11, 7.8, 8.5]);
  const stances = [17, 21, 25, 29, 33, 37, 41].flatMap(distance =>
    [-18, -13, -8, -3, 3, 7, 11, 16, 21, 25, 29, 34, 39].map(x => natural(x, -distance))).filter(Boolean)
    .sort((a, b) => b[1] - a[1] || Math.hypot(...minus(a, aim)) - Math.hypot(...minus(b, aim)));
  const wall = geometry.filter(({ local: [x, y, z], role }) => ['wall', 'battlement'].includes(role) && z <= 1 &&
    x % 4 === 0 && [2, 6, 10, 13, 15].includes(y));
  for (const stance of stances) {
    if (!grounded(stance) || !corners.every(point => inFrame(stance, aim, point))) continue;
    if (!lowest.every(({ point, sample }) => inFrame(stance, aim, sample) && same(cast(stance, sample)?.hit, point))) continue;
    const upper = targetsInFrame(stance, aim, wall);
    if (upper.length >= 6 && upper.some(marker => marker.sourceY >= 13))
      return { id: 'rear-foundation', stance, aim, targets: [...lowest, ...upper] };
  }
  assert.fail('No grounded rear view shows all eight original north foundation markers');
}

function pickStairDetail() {
  const rows = geometry.filter(({ role }) => role === 'stair');
  const [x0, y0, z0] = tower.origin;
  const stances = look.filter(([x, y, z]) => x >= x0 + 3.25 && x <= x0 + 9.5 && y <= y0 + 15 &&
    z >= z0 + 2 && z <= z0 + 19).filter(grounded);
  const details = [];
  for (const stance of stances) {
    const eye = eyeOf(stance);
    const near = rows.filter(({ local }) => Math.hypot(...minus(center(at(local)), eye)) <= 9);
    const aims = near.filter(({ local }) => local[0] === 3).map(({ local: [, y, z] }) => at([4, y + .55, z + .5]))
      .filter(aim => Math.hypot(...minus(aim, eye)) > 2.25);
    for (const aim of aims) {
      const targets = targetsInFrame(stance, aim, near);
      const levels = new Set(targets.map(marker => marker.sourceY));
      if (targets.length < 4 || levels.size < 3) continue;
      const distance = targets.reduce((sum, { sample }) => sum + Math.hypot(...minus(sample, eye)), 0) / targets.length;
      details.push({ id: 'stair-treads', stance, aim, targets, distance, levels: levels.size });
    }
  }
  const best = details.sort((a, b) => a.distance - b.distance || b.targets.length - a.targets.length)[0];
  assert.ok(best, 'No isolated grounded stair detail shows three nearby original tread levels');
  return best;
}

function pickMediumExterior(id, side) {
  const xMid = (max[0] + min[0] + 1) / 2, zMid = (max[2] + min[2] + 1) / 2;
  const face = side > 0 ? max[2] : min[2];
  const aim = at([xMid, (max[1] + 1) / 2, zMid]);
  const roles = new Set(['foundation', 'entry-frame', 'wall', 'battlement']);
  const markers = geometry.filter(({ local: [x, y, z], role }) => roles.has(role) &&
    Math.abs(z - face) <= 1 && x % 3 === 0 &&
    (y % 3 === 0 || y === max[1]));
  const offsets = [[0, 18], [-7, 18], [7, 18], [0, 27], [-10, 27], [10, 27], [0, 36], [-14, 36], [14, 36]];
  for (const [dx, distance] of offsets) {
    const stance = natural(Math.floor(xMid + dx), face + side * distance);
    if (!stance || !grounded(stance) || !corners.every(point => inFrame(stance, aim, point))) continue;
    const targets = targetsInFrame(stance, aim, markers);
    const low = targets.filter(marker => marker.sourceY <= 2).length;
    const high = targets.filter(marker => marker.sourceY >= max[1] - 2).length;
    if (low >= 3 && high >= 2 && targets.length >= 12) return { id, stance, aim, targets, low, high };
  }
  assert.fail('No full medium exterior with grounded lower and upper original markers: ' + id);
}

function pickMediumEntrance() {
  const face = max[2], portal = at([8.5, 2.4, face + 1.1]);
  const aim = at([8.5, 5.25, face + .9]);
  const markers = geometry.filter(({ local: [x, y, z], role }) => z >= face - 1 && x >= 3 && x <= 15 &&
    (role === 'entry-frame' || (role === 'wall' || role === 'foundation') && x % 2 === 0 && y % 2 === 0));
  const road = [...fixture.exterior, ...fixture.originalRoad]
    .map(([x, feet, z]) => [x + .5, feet, z + .5]);
  const adjacent = [[0, 11], [6, 9], [-6, 9], [0, 14], [8, 14], [-8, 14]]
    .map(([dx, distance]) => natural(8 + dx, face + distance)).filter(Boolean);
  for (const stance of [...adjacent, ...road.toReversed()]) {
    if (!grounded(stance) || !inFrame(stance, aim, portal) || cast(stance, portal, -.08)) continue;
    const targets = targetsInFrame(stance, aim, markers);
    const frame = targets.filter(marker => marker.role === 'entry-frame').length;
    const low = targets.filter(marker => marker.sourceY <= 1).length;
    if (frame >= 4 && low >= 2 && targets.some(marker => marker.sourceY >= 6))
      return { id: 'entrance-frame-and-footing', stance, aim, targets, frame, low };
  }
  assert.fail('No grounded medium Watchtower approach shows the original portal, frame and adjacent footing');
}

function pickMediumCloseStair() {
  const [x0, y0, z0] = tower.origin;
  const stairs = geometry.filter(({ role }) => role === 'stair');
  const originalStairs = look.filter(([x, y]) => x === x0 + 3.5 && y >= y0 + 3 && y <= y0 + 10);
  for (const [x, feet, z] of originalStairs) {
    const near = stairs.filter(({ local }) => z0 + local[2] > z && z0 + local[2] < z + 6);
    for (const stance of [[x + .55, feet, z], [x, feet, z + .12], [x + .25, feet, z]]) {
      if (!grounded(stance)) continue;
      for (const y of [2, 3, 4]) {
        const aim = [x + .15, feet + y, z + 3.65];
        const targets = targetsInFrame(stance, aim, near);
        const levels = new Set(targets.map(marker => marker.sourceY)).size;
        if (targets.length >= 3 && levels >= 2) return { id: 'stair-close-ascent', stance, aim, targets, levels };
      }
    }
  }
  assert.fail('No grounded close ascent supplements the earlier three-level stair coverage');
}

function pickMediumStair() {
  const rows = geometry.filter(({ role }) => role === 'stair');
  for (const [y, z] of [[4, 6], [6, 8], [8, 10], [10, 12]]) {
    const aim = at([3.9, y + .4, z + .5]);
    const near = rows.filter(({ local }) => Math.abs(local[2] - z) <= 4);
    const stances = look.filter(stance => stance[0] >= tower.origin[0] + 3.25 && stance[0] <= tower.origin[0] + 8.75 &&
      Math.hypot(...minus(stance, aim)) < 8 && Math.hypot(...minus(eyeOf(stance), aim)) > 2.5);
    for (const stance of stances.slice(0, 8)) {
      if (!grounded(stance)) continue;
      const targets = targetsInFrame(stance, aim, near);
      const levels = new Set(targets.map(marker => marker.sourceY)).size;
      if (targets.length >= 4 && levels >= 3) return { id: 'stair-treads', stance, aim, targets, levels };
    }
  }
  assert.fail('No grounded medium Watchtower view shows the three original stair levels');
}

function pickMediumLookout() {
  const original = blueprint.features.find(row => row.name === 'static observation signal mount');
  assert.equal(original.assetRef, null);
  const anchor = at(original.position);
  assert.equal(supported(anchor), BLOCK.AIR);
  const [ax, ay, az] = original.position;
  const aim = at([ax + .5, ay + .2, az + .5]);
  const floor = geometry.find(({ local }) => same(local, [ax, ay - 1, az]));
  assert.equal(floor?.asset, 'pack1:007');
  const markers = [floor, ...geometry.filter(({ local: [x, , z], role }) =>
    role === 'battlement' && x >= ax && z >= az - 2 && z <= az + 4)];
  const stances = [ax - 3, ax - 4, ax - 2, ax - 5, ax - 6].flatMap(x =>
    [az, az + 1, az + 2, az - 1, az + 3].flatMap(z => [at([x + .5, ay, z + .5]), at([x + .5, ay - .5, z + .5])]));
  for (const stance of stances) {
    if (!grounded(stance) || cast(stance, aim, -.02)) continue;
    const targets = targetsInFrame(stance, aim, markers);
    if (targets.length >= 2 && targets.some(marker => same(marker.point, at(floor.local))))
      return { id: 'lookout-and-static-signal', stance, aim, targets, emptyAnchor: anchor, originalDependency: original.unresolvedDependency };
  }
  assert.fail('No grounded medium lookout view reaches the original signal anchor, local floor and parapet');
}

const captures = mode === '--medium-detail' ? [pickMediumEntrance(), pickMediumCloseStair()] :
  medium ? [pickMediumExterior('front-south', 1), pickMediumExterior('rear-foundation', -1),
  pickMediumStair(), pickMediumLookout()] : mode === '--detail' ? [pickRearDetail(), pickStairDetail()] :
  [pickExterior('front-south', 1), pickExterior('back-north', -1), pickStair(), pickSignal()];
const elapsedMs = Math.round(performance.now() - started);
const plan = { identity, tower, receipts: expected, fixtureSha256, builderHead, builderTree, viewport, framebuffer, captures,
  sourceScope: 'Grounded visual evidence only on the prior exact native and stock scope' };
await writeFile(output, gzipSync(JSON.stringify(plan)), { flag: 'wx' });
console.log(JSON.stringify({ captures: captures.map(({ id, stance, aim, targets }) => ({ id, stance, aim, targets: targets.length })),
  framebuffer, elapsedMs }));
