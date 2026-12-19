import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { meshPack3PhysicalAsset, pack3CompactAssetBudget, pack3HasFullRoofUnderlay,
  PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { resolvePack3BuilderAsset } from '../../src/builder-assets/pack3.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output, ...ids] = process.argv.slice(2);
assert.ok(builder && output && ids.length > 0 && ids.length <= 16 && new Set(ids).size === ids.length,
  'Pass the pinned Builder checkout, a new report path and up to sixteen distinct original source IDs.');
const start = performance.now();
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const directions = [[0, -1], [0, 1], [2, -1], [2, 1], [1, -1], [1, 1]];
const knownOpaqueCubes = new Set(['live:stone', 'live:wood', 'live:dirt', 'live:deepstone', 'builtin:stone', 'builtin:wood']);
const bounds = [4, 22];
const rawLimit = PACK3_RUNTIME_INDEX_INPUT_LIMIT;
const definitions = new Map();

// A neighboring box union must enclose every rectangle of the original face.
// The coordinates of the box edges partition the face into invariant regions.
function fullyCovered(parts, axis, side, [min, max]) {
  const [u, v] = [0, 1, 2].filter(index => index !== axis);
  const touching = parts.map(({ box }) => box).filter(box => box[axis + side * 3] === side &&
    box[u] < max[u] && box[u + 3] > min[u] && box[v] < max[v] && box[v + 3] > min[v]);
  if (!touching.length) return false;
  const edges = (axis) => {
    const inner = touching.flatMap(box => [box[axis], box[axis + 3]]).filter(point => point > min[axis] && point < max[axis]);
    return [...new Set([min[axis], ...inner, max[axis]])].sort((a, b) => a - b);
  };
  const columns = edges(u), rows = edges(v);
  return columns.slice(1).every((right, column) => rows.slice(1).every((top, row) => touching.some(box =>
    box[u] <= columns[column] && box[u + 3] >= right && box[v] <= rows[row] && box[v + 3] >= top)));
}

function shapeDefinition({ asset, yaw }) {
  const key = asset + ':' + yaw;
  if (definitions.has(key)) return definitions.get(key);
  const shape = resolvePack3BuilderAsset(asset, yaw);
  const { vertices, vertexCount } = meshPack3PhysicalAsset(asset, yaw);
  const boundaryFaces = directions.map(() => []);
  for (let quad = 0; quad < vertices.length; quad += 54) {
    const points = Array.from({ length: 6 }, (_, index) => vertices.subarray(quad + index * 9, quad + index * 9 + 3));
    const limits = [Math.min, Math.max].map(combine => [0, 1, 2].map(axis => combine(...points.map(point => point[axis]))));
    if (limits[0].some((min, axis) => min < 0 || limits[1][axis] > 1)) continue;
    for (const [index, [axis, direction]] of directions.entries()) {
      const edge = direction < 0 ? 0 : 1;
      if (points.every(point => point[axis] === edge)) boundaryFaces[index].push(limits);
    }
  }
  const definition = { boundaryFaces, raw: vertexCount, parts: shape.parts, opaqueRoof: shape.kind === 'roof-surface',
    contactCosts: Array.from({ length: 16 }, (_, mask) => pack3CompactAssetBudget(asset, yaw, false, mask).raw) };
  definitions.set(key, definition);
  return definition;
}

function boundaryCoverage(entry, direction, index, authoredCells, packedRoofs) {
  const [axis, step] = direction;
  const point = entry.at.map((value, index) => index === axis ? value + step : value);
  const key = point.join(',');
  const target = authoredCells.get(key);
  const other = packedRoofs.get(key);
  const otherShape = other && shapeDefinition(other);
  const policyContact = index < 4 && other && pack3HasFullRoofUnderlay(entry) && pack3HasFullRoofUnderlay(other);
  const faces = shapeDefinition(entry).boundaryFaces[index];
  const ideal = target ? faces.length * 6 : 0;
  const enclosed = otherShape?.opaqueRoof
    ? faces.filter(face => fullyCovered(otherShape.parts, axis, step < 0 ? 1 : 0, face)).length * 6
    : 0;
  const knownCube = knownOpaqueCubes.has(target?.asset) ? ideal : 0;
  return { point, policyContact, enclosed, knownCube, ideal };
}

function compareAlignments(entries) {
  const heights = [...new Set(entries.flatMap(({ at, neighbors }) => [at[1], ...neighbors.map(({ point }) => point[1])]))]
    .sort((a, b) => a - b);
  const partitions = new Map();
  for (let y = bounds[0]; y <= bounds[1]; y++) {
    const sections = heights.map(height => runtimeSectionForY(height + y));
    const key = sections.join(',');
    if (!partitions.has(key)) partitions.set(key, { y, sectionAt: new Map(heights.map((height, i) => [height, sections[i]])) });
  }
  const names = ['current', 'fullyCoveredPack3', 'knownOpaqueCubeBacking', 'optimisticAllAuthoredNeighbors'];
  const results = Object.fromEntries(names.map(name => [name, { minimum: Infinity, alignmentsWithinRawLimit: 0 }]));
  for (const { y, sectionAt } of partitions.values()) for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) {
    const buckets = new Map();
    const owner = ([dx, dy, dz]) => [Math.floor((dx + x) / 16), sectionAt.get(dy), Math.floor((dz + z) / 16)].join(',');
    for (const { at, shape, neighbors } of entries) {
      const key = owner(at);
      if (!buckets.has(key)) buckets.set(key, [0, 0, 0, 0]);
      let mask = 0, enclosed = 0, scalarCovered = 0, ideal = 0;
      for (const [index, neighbor] of neighbors.entries()) {
        if (!neighbor.ideal || owner(neighbor.point) !== key) continue;
        if (neighbor.policyContact) mask |= 1 << index;
        enclosed += neighbor.enclosed;
        scalarCovered += neighbor.enclosed + neighbor.knownCube;
        ideal += neighbor.ideal;
      }
      const totals = buckets.get(key);
      totals[0] += shape.contactCosts[mask];
      totals[1] += shape.raw - enclosed;
      totals[2] += shape.raw - scalarCovered;
      totals[3] += shape.raw - ideal;
    }
    for (const [index, name] of names.entries()) {
      const peak = Math.max(...Array.from(buckets.values(), totals => totals[index]));
      const result = results[name];
      if (peak < result.minimum) Object.assign(result, { minimum: peak, alignment: [x, y, z] });
      if (peak <= rawLimit) result.alignmentsWithinRawLimit++;
    }
  }
  return { uniquePhysicalHeightPartitions: partitions.size, evaluatedCombinations: partitions.size * 256, metrics: results };
}

const results = [];
for (const id of ids) {
  const source = sources.get(id);
  assert.ok(source, 'Unknown frozen original source ' + id);
  const blueprint = await inherited.inspectBlueprint(id, source.version);
  const payload = authenticatePinnedBlueprint(blueprint, source);
  const authored = (blueprint.placements ?? blueprint.voxels).map(row => ({
    at: row.at ?? [row.x, row.y, row.z], asset: row.asset ?? row.material,
    yaw: row.orientation === undefined || row.orientation === 'none' ? 'north' : row.orientation,
  }));
  const roofs = authored.filter(({ asset }) => asset.startsWith('pack3:'));
  assert.ok(roofs.length, 'No authored Pack 3 cells for ' + id);
  const authoredCells = new Map(authored.map(entry => [entry.at.join(','), entry]));
  const packedRoofs = new Map(roofs.map(entry => [entry.at.join(','), entry]));
  assert.equal(authoredCells.size, authored.length);
  const entries = roofs.map(entry => ({ at: entry.at, shape: shapeDefinition(entry),
    neighbors: directions.map((direction, index) => boundaryCoverage(entry, direction, index, authoredCells, packedRoofs)) }));
  results.push({ id, version: source.version, payload, originalRoofCells: roofs.length, ...compareAlignments(entries) });
}
await writeFile(output, JSON.stringify({
  scope: 'Whole coplanar original roof faces and raw ordered inputs. Physical support, indexed bytes, edits and production admission are separate.',
  builderHead, builderTree, bounds, rawLimit, knownOpaqueCubes: [...knownOpaqueCubes], results,
  elapsedMs: Math.round(performance.now() - start),
}, null, 2) + '\n', { flag: 'wx' });
