import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { originalSnowHearthWorkplaces } from '../../src/civilization/original-snow-hearth-workplaces.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { BLOCK, chunkCoord, chunkWindow, collides, raycast } from '../../src/voxel.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass BUILDER OUTPUT [verified original geometry transfer directory]');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const original = originalSnowHearthWorkplaces.find(({ canonicalId }) => canonicalId === 'r1:farm-barn:snow:small:003');
const [fixture, originalProof, { builderHead, builderTree, inherited, sources }] = await Promise.all([
  readFile(new URL('original-whitehook-v1268-frostfold-stage-pair.json.gz', evidence)),
  readFile(new URL('original-six-snow-v1214-final-owner-native.json.gz', evidence)),
  openPinnedBuilderSources(builder),
]);
assert.equal(sha(fixture), '5dd2ca040767c6bbfbe23cd5c5ea9dd37c3640d86feddc6529d90ac76b4c8dfb');
assert.equal(sha(originalProof), 'a719c588b45157992cd29655b383e51a966c11e9a7909f03337014d23f4d24a8');
const prior = JSON.parse(gunzipSync(originalProof));
const source = sources.get(original.canonicalId);
const historical = prior.results.find(({ canonicalId }) => canonicalId === original.canonicalId);
assert.deepEqual([builderHead, builderTree, source.version], [prior.builderHead, prior.builderTree, original.sourceVersion]);
assert.deepEqual([source.sourcePath, source.sourceBlob, historical.fixtureOverrides], [historical.producer.path, historical.producer.blob, []]);
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
assert.deepEqual([blueprint.id, sha(JSON.stringify(blueprint)), blueprint.footprint], [
  original.canonicalId, original.sourceVersion, { width: 43, height: 29, depth: 46 },
]);
const { scope, placement, paving } = JSON.parse(gunzipSync(fixture));
const { stage } = openVillagePlacementStage(paving, scope);
const [plot] = stage.plots;
assert.deepEqual(stage.plots, [{ canonicalId: original.canonicalId, sourceVersion: original.sourceVersion, origin: [-530, 10, 2795], turns: 0 }]);
const at = tradePlacementTransform(original, plot);
const sourceRows = new Map(blueprint.placements.map(cell => [at(cell.at).join(','), cell]));
const center = cell => cell.map(n => n + .5);
const eye = ([x, y, z]) => [x, y + 1.55, z];
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const meshKey = ([x, y, z]) => runtimeMeshKey(chunkCoord(x), chunkCoord(z), runtimeSectionForY(y));
const inFrame = (stance, aim, points) => {
  const camera = eye(stance);
  const v = aim.map((value, i) => value - camera[i]);
  const [fx, fy, fz] = v.map(n => n / Math.hypot(...v));
  const level = Math.hypot(fx, fz);
  const right = [fz / level, 0, -fx / level], up = [-fx * fy / level, level, -fz * fy / level];
  const tan = Math.tan(Math.PI / 5) * .86;
  return points.every(point => {
    const fromEye = point.map((value, i) => value - camera[i]);
    const depth = dot(fromEye, [fx, fy, fz]);
    return depth > 0 && Math.abs(dot(fromEye, right)) <= depth * tan * (594 / 370) &&
      Math.abs(dot(fromEye, up)) <= depth * tan;
  });
};
const visual = await inspectSavedVillageStage(paving, world => {
  const visibleSources = blueprint.placements.filter(({ role }) => ['roof', 'window', 'furnishing'].includes(role)).map(cell => {
    const point = at(cell.at);
    const base = { at: point, asset: cell.asset, role: cell.role, ...(cell.purpose && { purpose: cell.purpose }) };
    if (['live:wood', 'live:stone'].includes(cell.asset)) {
      const numericId = cell.asset === 'live:wood' ? BLOCK.WOOD : BLOCK.STONE;
      assert.equal(world.get(...point), numericId);
      return { ...base, owner: 'live', numericId };
    }
    const { numericId, orientation } = resolveHearthCell(cell);
    if (cell.asset.startsWith('pack3:')) {
      const received = world.pack3Runtime.get(point);
      assert.deepEqual([received?.asset, received?.yaw], [cell.asset, orientation]);
      return { ...base, owner: 'pack3', orientation };
    }
    const received = world.manual14Layer.get(point);
    assert.deepEqual([received?.asset, received?.numericId, received?.orientation], [cell.asset, numericId, orientation]);
    return { ...base, owner: 'manual14', numericId, orientation };
  });
  function trace(stance, aim, inset = -.035) {
    const from = eye(stance), vector = aim.map((value, i) => value - from[i]);
    return raycast(world, from, vector, Math.hypot(...vector) - inset)?.hit ?? null;
  }
  const baseEdits = new Set(JSON.parse(stage.staged.base[0]).edits.map(([x, , z]) => x + ',' + z));
  function beneath(x, z) {
    const bearing = readSettlementPlotBearing(world, Math.floor(x), Math.floor(z), 'snow');
    if (!bearing || bearing.water || baseEdits.has(Math.floor(x) + ',' + Math.floor(z))) return null;
    const feet = bearing.topY + 1;
    return !collides(world, x, feet, z) && collides(world, x, feet - .002, z) ? [x, feet, z] : null;
  }
  function owners(stance) {
    const [x, feet, z] = stance;
    return new Set(planHeightStream(world, { x, feet, z }, chunkWindow(x, z).map(row => ({ ...row, section: 0 })))
      .map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section)));
  }
  const points = blueprint.placements.map(cell => center(at(cell.at)));
  function facade(front) {
    const [x, , z] = plot.origin;
    const aim = at([21.5, 13.75, front ? 17 : 26], 0);
    const sample = [];
    const options = blueprint.placements.filter(cell => ['floor', 'wall', 'roof', 'foundation', 'window'].includes(cell.role) &&
      (front ? cell.at[2] <= 22 : cell.at[2] > 22));
    for (const level of [1, 4, 8, 13, 19, 24]) for (const column of [1, 5, 10, 15, 21, 27, 32, 37, 41]) {
      const distance = ({ at: [rx, ry, rz] }) => Math.abs(column - rx) * 4 + Math.abs(level - ry) * 3 +
        Math.abs((front ? 1 : 44) - rz);
      const found = options.reduce((best, cell) => distance(cell) < distance(best) ? cell : best);
      sample.push(center(at(found.at)));
    }
    let best;
    for (const lateral of [0, -6, 6, -12, 12]) for (const distance of [25, 30, 35, 40]) {
      const stance = beneath(x + 21.5 + lateral, z + (front ? -distance : 46 + distance));
      if (!stance || !inFrame(stance, aim, points)) continue;
      const resident = owners(stance);
      const hits = [...new Map(sample.map(point => trace(stance, point)).filter(point => point &&
        sourceRows.has(point.join(',')) && resident.has(meshKey(point))).map(point => [point.join(','), point])).values()];
      const span = hits.length ? (Math.max(...hits.map(([x]) => x)) - Math.min(...hits.map(([x]) => x))) / 42 : 0;
      const roof = hits.filter(point => sourceRows.get(point.join(',')).role === 'roof').length;
      const lower = new Set(hits.filter(point => point[1] < plot.origin[1] + 6).map(point => point[0])).size;
      if (span < .72 || roof < 3 || lower < 3) continue;
      const score = hits.length + roof + 12 * span;
      if (!best || score > best.score) best = { id: front ? 'front' : 'rear', stance, aim, span, roof, lower,
        leadingSourceHits: hits, residentOwners: [...new Set(hits.map(meshKey))].sort(), score };
    }
    return best;
  }
  function entrance() {
    const [local] = blueprint.portals.filter(row => row.from === 'outside' && row.passable);
    assert.deepEqual(local.at, [24, 1, 2]);
    const support = at([local.at[0], local.at[1] - 1, local.at[2]]);
    const threshold = at([24.5, 1.45, 2.18], 0);
    const pavers = stage.road.map(row => {
      assert.deepEqual(world.getPack2State(...row.at), row.state);
      const position = pavedRoadPosition(world, row.at[0], row.at[1] + 1, row.at[2]);
      assert.equal(world.get(...row.at), VILLAGE_ROAD_PAVING_ID);
      return { cell: row.at, top: [row.at[0] + .5, position.feet + .02, row.at[2] + .5] };
    });
    let best;
    for (let x = -513.5; x <= -500.5; x++) for (let z = 2782.5; z <= 2794.5; z++) {
      const stance = beneath(x, z);
      if (!stance || trace(stance, threshold, .02)) continue;
      const aim = [threshold[0], threshold[1] - .65, threshold[2] - 3];
      if (!inFrame(stance, aim, [threshold])) continue;
      const visiblePaving = pavers.filter(({ top }) => inFrame(stance, aim, [top]) && !trace(stance, top, .02)).map(({ cell }) => cell);
      if (visiblePaving.length < 3) continue;
      const supportEdge = at([24.5, .99, 1.985], 0);
      const supportClear = inFrame(stance, aim, [supportEdge]) && !trace(stance, supportEdge, .02);
      if (!supportClear) continue;
      const score = 10 * visiblePaving.length - Math.hypot(x - threshold[0], z - threshold[2]);
      if (!best || score > best.score) best = { id: 'paved-entrance', stance, aim, visiblePaving, support, supportEdge, threshold, score };
    }
    return best;
  }
  function fitting({ at: target, purpose }) {
    const aim = center(target);
    const candidates = blueprint.walkable.map(([x, y, z]) => at([x + .5, y, z + .5], 0)).map(stance =>
      ({ stance, range: Math.hypot(stance[0] - aim[0], stance[2] - aim[2]) }))
      .filter(({ range }) => range >= 2.75 && range <= 6).sort((a, b) => Math.abs(a.range - 3.75) - Math.abs(b.range - 3.75));
    const candidate = candidates.find(({ stance }) => !collides(world, ...stance) && collides(world, stance[0], stance[1] - .002, stance[2]) &&
      trace(stance, aim)?.join(',') === target.join(','));
    return candidate && { id: purpose, stance: candidate.stance, aim, firstHit: target };
  }
  const fittings = visibleSources.filter(({ role }) => role === 'furnishing');
  const options = [['front', facade(true)], ['rear', facade(false)], ['paved-entrance', entrance()],
    ...fittings.map(row => [row.purpose, fitting(row)])];
  return { visibleSources, views: options.flatMap(([, result]) => result ? [result] : []),
    refusedViews: options.flatMap(([id, result]) => result ? [] : [id]) };
}, { allowCompactPack1: true });
const plan = { scope, plot, fixtureSha256: sha(fixture), placementSha256: sha(placement), pavingSha256: sha(paving),
  builderHead, builderTree, sourceBlob: source.sourceBlob, geometryArchiveReads: Number(archiveRead),
  geometryTransferReads: Number(!archiveRead), pendingCanonicalReview: true, productionQualified: false, ...visual };
const raw = JSON.stringify(plan) + '\n';
const encoded = output.endsWith('.gz') ? gzipSync(raw) : raw;
await writeFile(output, encoded, { flag: 'wx' });
console.log(JSON.stringify({ ...plan, visibleSources: plan.visibleSources.length, reportSha256: sha(encoded) }));
assert.deepEqual(plan.refusedViews, [], 'Preserve the candidate report with any native unresolved optical views');
