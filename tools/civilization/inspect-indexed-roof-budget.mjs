import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { measureNorthRoofCost } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output, ...ids] = process.argv.slice(2);
assert.ok(builder && output && ids.length > 0 && ids.length <= 24 && new Set(ids).size === ids.length);
const started = performance.now();
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const vertexBytes = 9 * Float32Array.BYTES_PER_ELEMENT;
const byteLimit = PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * vertexBytes;
const pieces = new Map();

function inspectPiece(asset, orientation) {
  const key = JSON.stringify([asset, orientation]);
  if (pieces.has(key)) return pieces.get(key);
  const { vertices, vertexCount } = meshPack3PhysicalAsset(asset, orientation);
  const bits = new Uint32Array(vertices.buffer, vertices.byteOffset, vertices.length);
  const unique = new Map(), full = [], indexes = new Uint16Array(vertexCount);
  for (let offset = 0; offset < bits.length; offset += 9) {
    const vertex = bits.subarray(offset, offset + 9);
    const value = vertex.join(',');
    if (!unique.has(value)) {
      unique.set(value, unique.size);
      full.push(...vertex);
    }
    indexes[offset / 9] = unique.get(value);
  }
  const reconstructed = new Uint32Array(bits.length);
  for (const [position, index] of indexes.entries()) reconstructed.set(full.slice(index * 9, index * 9 + 9), position * 9);
  const originalDigest = sha(Buffer.from(bits.buffer, bits.byteOffset, bits.byteLength));
  assert.equal(sha(Buffer.from(reconstructed.buffer)), originalDigest);
  const result = { asset, orientation, vertexCount, indexedVertices: unique.size,
    indexedBytes: unique.size * vertexBytes + indexes.byteLength, originalDigest };
  pieces.set(key, result);
  return result;
}

const results = [];
for (const id of ids) {
  const original = sources.get(id), entry = inherited.get(id);
  assert.ok(original && entry?.sourceVersion === original.version);
  const blueprint = await inherited.inspectBlueprint(id, original.version);
  assert.equal(sha(JSON.stringify(blueprint)), original.version);
  const roofCells = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:'));
  assert.ok(roofCells.length > 0);
  const roof = roofCells.map(cell => ({ at: cell.at, piece: inspectPiece(cell.asset, cell.orientation) }));
  const measure = (property, limit) => measureNorthRoofCost(roof.map(({ at, piece }) => ({ at, vertices: piece[property] })), limit);
  const originalMesh = measure('vertexCount', PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
  const indexedMesh = measure('indexedVertices', PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
  const bytes = measure('indexedBytes', byteLimit);
  const poses = new Set(bytes.viable.map(({ x, y, z }) => `${x},${y},${z}`));
  const common = indexedMesh.viable.filter(({ x, y, z }) => poses.has(`${x},${y},${z}`));
  results.push({ id, sourceVersion: original.version, dimensions: entry.dimensions, roofCells: roof.length,
    originalPeakVertices: originalMesh.smallestPeak, indexedPeakVertices: indexedMesh.smallestPeak,
    indexedPeakBytes: bytes.smallestPeak, alignments: originalMesh.poseCount,
    eligibleIndexedAlignments: roof.length <= PACK3_RUNTIME_LIMIT ? common.length : 0,
    originalEligibleAlignments: originalMesh.viable.length, firstIndexedAlignment: common[0] ?? null });
}
const report = { builderHead, builderTree, scope: 'Exact indexed roof topology and buffer feasibility',
  geometryReads: ids.length, vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, byteLimit,
  topologyReconstructedExactly: true, monotonicCostUnderRemoval: true, milliseconds: Math.round(performance.now() - started),
  pieces: [...pieces.values()], results };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ originals: ids.length, eligible: results.filter(row => row.eligibleIndexedAlignments > 0).length,
  milliseconds: report.milliseconds }));
