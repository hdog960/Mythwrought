import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { calculateGripWidth } from '../../src/layout.mjs';
import { BLOCK, collides, raycast } from '../../src/voxel.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output, ...options] = process.argv.slice(2);
const signalOnly = options.includes('--signal-only'), footingDetail = options.includes('--footing-detail');
const [transfer, ...extra] = options.filter(value => !['--signal-only', '--footing-detail'].includes(value));
assert.ok(builder && output && !extra.length && !(signalOnly && footingDetail) &&
  options.length === Number(Boolean(transfer)) + Number(signalOnly) + Number(footingDetail),
  'Pass PINNED_BUILDER OUTPUT [authenticated source transfer directory] [--signal-only or --footing-detail]');
const sha = input => createHash('sha256').update(input).digest('hex');
const file = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-temperate-small1-watchtower-v1272-town-road-fixture.json.gz', import.meta.url);
const [fixture, { sources, inherited, builderHead, builderTree }] = await Promise.all([readFile(file), openPinnedBuilderSources(builder)]);
assert.equal(sha(fixture), '1422e9ce8ddd14ca045bc2c88f0d9d1fc0dae9fd67da25674ee0b54438e81a6a');
const { identity, tower, placement, paving, expected, walk, native } = JSON.parse(gunzipSync(fixture));
assert.deepEqual(expected, [sha(placement), sha(paving)]);
const firstPlan = signalOnly && await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-temperate-small1-watchtower-v1272-optics-native-first.json.gz', import.meta.url));
const first = firstPlan && JSON.parse(gunzipSync(firstPlan));
if (first) {
  assert.equal(sha(firstPlan), '178f3959eed3739de422b17b95d217feaf815fe0fce349532ed0d1aa69567e3d');
  assert.deepEqual([first.identity, first.tower, first.expected, first.refusedViews],
    [identity, tower, expected, ['static-original-signal-and-lookout']]);
}
const pin = sources.get(tower.canonicalId);
assert.equal(pin.version, tower.sourceVersion);
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, pin, transfer);
const geometry = blueprint.modules.flatMap(({ cells, role }) => cells.map(([x, y, z, asset]) => ({ local: [x, y, z], asset, role })));
assert.deepEqual([geometry.length, blueprint.envelope.width, blueprint.envelope.height, blueprint.envelope.depth], [1564, 15, 20, 20]);
const firstInstalled = footingDetail && await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-temperate-small1-watchtower-v1272-stock-cold-and-first-optics.json.gz', import.meta.url));
if (firstInstalled) {
  assert.equal(sha(firstInstalled), 'f6c42e343324c35b92428616b5f63a6def3bcc599fec9e664c85ce27a34b38d9');
  const initial = JSON.parse(gunzipSync(firstInstalled));
  assert.deepEqual([initial.identity, initial.tower, initial.receipts, initial.optics.frames.length], [identity, tower, expected, 5]);
}
const { stage } = openVillagePlacementStage(paving, identity);
assert.deepEqual(stage.plots, [tower]);
const at = coordinates => coordinates.map((value, axis) => value + tower.origin[axis]);
const viewport = { width: 932, height: 430 };
const framebuffer = [viewport.width - calculateGripWidth(viewport.width, viewport.height, 'regular') * 2, viewport.height - 61];
const fov = Math.tan(Math.PI / 5);
const eye = ([x, feet, z]) => [x, feet + 1.55, z];
const minus = (a, b) => a.map((value, i) => value - b[i]);
const same = (a, b) => a?.join(',') === b.join(',');
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const look = walk.slice(-native.originalObservationStops);
const views = await inspectSavedVillageStage(paving, world => {
  const stoneOrFixture = point => world.manual14Layer.get(point)?.numericId ?? world.pack3Runtime.get(point)?.id ?? world.get(...point);
  const grounded = ([x, y, z]) => !collides(world, x, y, z) && collides(world, x, y - .002, z);
  const natural = (x, z) => {
    const [wx, , wz] = at([x, 0, z]);
    const column = readSettlementPlotBearing(world, wx, wz, 'temperate');
    return column && !column.water ? [wx + .5, column.topY + 1, wz + .5] : null;
  };
  function sample(stance, aim, target) {
    const direction = minus(aim, eye(stance));
    const [x, y, z] = direction.map(value => value / Math.hypot(...direction));
    const pitch = Math.hypot(x, z), relative = minus(target, eye(stance)), depth = dot(relative, [x, y, z]);
    const h = depth * fov * (framebuffer[0] / framebuffer[1]);
    const v = depth * fov;
    return [dot(relative, [z / pitch, 0, -x / pitch]) / h, dot(relative, [-x * y / pitch, pitch, -z * y / pitch]) / v, depth];
  }
  function within(stance, aim, target, margin = .84) {
    const [x, y, depth] = sample(stance, aim, target);
    return depth > 0 && Math.abs(x) < margin && Math.abs(y) < margin;
  }
  function cast(stance, target, extra = .05) {
    const origin = eye(stance), vector = minus(target, origin);
    return raycast(world, origin, vector, Math.hypot(...vector) + extra)?.hit;
  }
  function targets(stance, aim, candidates) {
    return candidates.flatMap(({ local, asset, role }) => {
      const point = at(local);
      const hit = [[.5,.55,.5], [.5,.92,.5], [.22,.45,.74], [.78,.26,.22]].map(offset =>
        point.map((n, i) => n + offset[i])).find(target => within(stance, aim, target) && same(cast(stance, target), point));
      return hit ? [{ point, sample: hit, asset, role, numericId: stoneOrFixture(point), sourceY: local[1] }] : [];
    });
  }
  const corners = [0, 15].flatMap(x => [0, 20].flatMap(y => [0, 20].map(z => at([x, y, z]))));
  function exterior(front) {
    const zface = front ? 19 : 0;
    const aimed = at([7.5, 9, front ? 11 : 8]);
    const candidates = geometry.filter(({ role, local: [x, y, z] }) =>
      ['foundation', 'wall', 'entry-frame', 'battlement'].includes(role) &&
      Math.abs(z - zface) < 2 && x % 2 === 0 && [0, 1, 2, 5, 8, 11, 15, 18, 19].includes(y));
    let best;
    for (const lateral of [0, -4, 4, -8, 8, -12, 12, -16, 16]) for (const depth of [13, 16, 19, 22, 25, 28, 32]) {
      const stance = natural(7 + lateral, zface + (front ? depth : -depth));
      if (!stance || !grounded(stance) || !corners.every(point => within(stance, aimed, point))) continue;
      const visible = targets(stance, aimed, candidates);
      const low = new Set(visible.filter(row => row.sourceY <= 2).map(row => row.point[0])).size;
      const high = new Set(visible.filter(row => row.sourceY >= 11).map(row => row.point[0])).size;
      if (low < 5 || high < 3 || visible.length < 14) continue;
      const score = low * 7 + high * 5 + visible.length - depth;
      if (!best || score > best.score) best = { id: front ? 'front-south' : 'rear-north', stance, aim: aimed, targets: visible, low, high, score };
    }
    return best;
  }
  function entrance() {
    const [portal] = blueprint.openings;
    assert.deepEqual([portal.x, portal.y, portal.z, portal.facing, portal.width], [6, 2, 19, 'south', 2]);
    const aperture = [6.25, 6.65, 7.05, 7.45, 7.75].flatMap(x => [2.2, 2.8, 3.3, 3.8].map(y => at([x,y,19.75])));
    const aim = at([7, 2.3, 20]);
    const supportedRoad = stage.road.map(({ at: [x, y, z] }) => {
      assert.equal(world.get(x, y, z), VILLAGE_ROAD_PAVING_ID);
      const { feet } = pavedRoadPosition(world, x, y + 1, z);
      return { cell: [x, y, z], point: [x + .5, feet + .025, z + .5] };
    });
    let best;
    for (const x of [4, 5, 6, 7, 8, 9, 10, 11]) for (const z of [23, 25, 27, 29, 31]) {
      const stance = natural(x, z);
      if (!stance || !grounded(stance)) continue;
      const clearAperture = aperture.filter(point => within(stance, aim, point) && !cast(stance, point, -.025)).length;
      const visiblePaving = supportedRoad.filter(({ point }) => within(stance, aim, point) && !cast(stance, point, -.025)).map(({ cell }) => cell);
      const visible = targets(stance, aim, geometry.filter(({ local: [, , z], role }) =>
        z === 19 && (role === 'entry-frame' || role === 'foundation')));
      const lower = visible.filter(row => row.sourceY === 0).length;
      if (clearAperture < 15 || visiblePaving.length < 2 || lower < 4) continue;
      const score = clearAperture + visible.length + visiblePaving.length * 5 - Math.hypot(...minus(stance, aim));
      if (!best || score > best.score) best = { id: 'paved-open-entrance', stance, aim, targets: visible, visiblePaving, clearAperture, score };
    }
    return best;
  }
  function stair() {
    const rows = geometry.filter(({ role }) => role === 'stair');
    const candidates = [...look, ...[4.5, 5.5, 6.5, 7.5].flatMap(x =>
      [4.5, 5.5, 6.5, 7.5, 8.5, 9.5].map(z => at([x, 2, z])))].filter(grounded);
    let best;
    for (const stance of candidates) for (const { local: [x, y, z] } of rows.filter(({ local }) => local[0] === 3)) {
      const aim = at([x + .5, y + .55, z + .5]);
      const range = Math.hypot(...minus(aim, eye(stance)));
      if (range < 2.2 || range > 6.75) continue;
      const visible = targets(stance, aim, rows);
      const levels = new Set(visible.map(({sourceY}) => sourceY)).size;
      const projected = visible.map(({sample: point}) => sample(stance, aim, point)[1]);
      const relief = Math.max(...projected) - Math.min(...projected);
      if (levels < 3 || visible.length < 4 || relief < .24) continue;
      const score = relief * 12 + levels + visible.length / 2 - range;
      if (!best || score > best.score) best = { id: 'original-tread-relief', stance, aim, targets: visible,
        levels, viewHeightSpan: relief, headRange: range, score };
    }
    return best;
  }
  function signal() {
    const feature = blueprint.features.find(({ name }) => name === 'static observation signal mount');
    assert.equal(feature.assetRef, null);
    const anchor = at(feature.position);
    assert.equal(stoneOrFixture(anchor), BLOCK.AIR);
    const under = [feature.position[0], feature.position[1] - 1, feature.position[2]];
    assert.equal(geometry.find(({ local }) => same(local, under))?.asset, 'pack1:007');
    const marked = geometry.filter(({ role, local: [x, y, z] }) => same([x,y,z],under) ||
      role === 'battlement' && x >= 11 && z <= 8 && y >= 11);
    const aim = at([12.5, 11.17, 3.5]);
    for (const x of [10, 9, 8, 7, 6]) for (const z of [3, 4, 5, 2, 6]) for (const feet of [11, 10.5]) {
      const stance = at([x + .5, feet, z + .5]);
      if (!grounded(stance) || cast(stance, aim, -.025)) continue;
      const visible = targets(stance, aim, marked);
      if (visible.length >= 3 && visible.some(({ point }) => same(point, at(under))))
        return { id: 'static-original-signal-and-lookout', stance, aim, targets: visible, emptyAnchor: anchor,
          sourceDependency: feature.unresolvedDependency, originalFloor: at(under) };
    }
  }
  function thresholdSill() {
    const aim = at([7, 2.2, 19.96]);
    const left = at([6, 1, 19]), right = at([7, 1, 19]);
    const candidates = [
      ...walk.slice(7, 13), ...[4, 5, 6, 7, 8, 9, 10].flatMap(x => [21, 22, 23, 24, 25].map(z => natural(x, z))).filter(Boolean),
    ];
    const source = geometry.filter(({ role, local: [x, y, z] }) => z === 19 && x >= 4 && x <= 9 && y <= 4 &&
      ['foundation', 'floor', 'entry-frame'].includes(role));
    let best;
    for (const stance of candidates) {
      if (!grounded(stance) || stance[2] <= tower.origin[2] + 20.2) continue;
      const visible = targets(stance, aim, source);
      const threshold = visible.filter(({ point }) => same(point, left) || same(point, right));
      const clear = [6.25, 6.75, 7.25, 7.75].flatMap(x => [1.55, 2.05, 2.65, 3.1].map(y => at([x, y, 19.94])))
        .filter(point => within(stance, aim, point) && !cast(stance, point, -.02)).length;
      const frames = visible.filter(({ role }) => role === 'entry-frame').length;
      if (threshold.length !== 2 || clear < 12 || frames < 3) continue;
      const score = 4 * frames + clear + visible.length - Math.hypot(...minus(stance, aim));
      if (!best || score > best.score) best = { id: 'threshold-sill', stance, aim, targets: visible,
        originalSill: [left, right], clearAperture: clear, frameMarkers: frames, score };
    }
    return best;
  }
  function lowestFoundation(front) {
    const face = front ? 19 : 0, faceOffset = front ? .985 : .015;
    const aim = at([7.5, 1.25, face + faceOffset]);
    const baseCandidates = geometry.filter(({ role, local: [, y, z] }) => role === 'foundation' && y === 0 && z === face);
    assert.equal(baseCandidates.length, 15);
    const frames = geometry.filter(({ role, local: [x, y, z] }) =>
      z === face && ['floor', 'entry-frame', 'wall'].includes(role) && x % 2 === 0 && y <= 4);
    let best;
    for (const x of [-5, -2, 1, 3, 5, 7, 9, 11, 13, 16, 19]) for (const distance of [5, 7, 9, 11, 14, 17]) {
      const stance = natural(x, face + (front ? distance : -distance));
      if (!stance || !grounded(stance)) continue;
      const lowest = baseCandidates.flatMap(({ local: [lx, , lz], asset, role }) => {
        const point = at([lx, 0, lz]);
        const target = [.27, .49, .74].map(y => at([lx + .5, y, lz + faceOffset]))
          .find(target => within(stance, aim, target) && same(cast(stance, target), point));
        return target ? [{ point, sample: target, asset, role, numericId: stoneOrFixture(point), sourceY: 0 }] : [];
      });
      if (lowest.length < 6) continue;
      const visible = targets(stance, aim, frames);
      const span = Math.max(...lowest.map(row => row.point[0])) - Math.min(...lowest.map(row => row.point[0]));
      if (span < 7 || visible.length < 4) continue;
      const score = lowest.length * 8 + span * 2 + visible.length - distance;
      if (!best || score > best.score) best = { id: front ? 'south-lowest-footing' : 'north-lowest-footing', stance, aim,
        targets: [...lowest, ...visible], availableOriginalFoundationCells: lowest.length, sourceFoundationWidth: 15, score };
    }
    return best;
  }
  if (footingDetail) return [['threshold-sill', thresholdSill()], ['south-lowest-footing', lowestFoundation(true)],
    ['north-lowest-footing', lowestFoundation(false)]];
  const lookouts = signalOnly ? first.views.map(row => [row.id, row]) :
    [['front-south', exterior(true)], ['rear-north', exterior(false)], ['paved-open-entrance', entrance()],
      ['original-tread-relief', stair()]];
  return [...lookouts, ['static-original-signal-and-lookout', signal()]];
}, { allowCompactPack1: true });
const plan = { identity, tower, fixtureSha256: sha(fixture), expected, builderHead, builderTree, sourceBlob: pin.sourceBlob, viewport, framebuffer,
  archiveReads: Number(archiveRead), transferReads: Number(!archiveRead), pendingCanonicalReview: true, productionQualified: false,
  views: views.flatMap(([,record]) => record ? [record] : []), refusedViews: views.flatMap(([id,record]) => record ? [] : [id]),
  ...(firstPlan && { reusedNativeVisualPlanSha256: sha(firstPlan), reusedPhysicalViews: first.views.length }),
  ...(firstInstalled && { firstInstalledOpticsSha256: sha(firstInstalled), retainedInitialInstalledViews: 5 }) };
const zipped = gzipSync(JSON.stringify(plan) + '\n');
await writeFile(output, zipped, { flag: 'wx' });
console.log(JSON.stringify({ ...plan, views: plan.views.map(({targets,...row}) => ({...row, targets: targets.length})), sha256: sha(zipped) }));
assert.deepEqual(plan.refusedViews, []);
