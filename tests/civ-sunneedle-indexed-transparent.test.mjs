import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import {
  MANUAL14_VERTICES_PER_CHUNK, Manual14ChunkBudgetExceeded, manual14ChunkKey, meshManual14Chunk, validateManual14ChunkBudgets,
} from '../src/builder-assets/manual14-mesh.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { combineTerrainVertices } from '../src/terrain-mesh-composition.mjs';
import {
  composeIndexedTransparentStream, expandIndexedTransparentStream, transparentStreamBytes,
} from '../src/indexed-transparent-stream.mjs';
import { UPPER_SECTION_BYTES, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';

const SHA = array => createHash('sha256').update(Buffer.from(array.buffer, array.byteOffset, array.byteLength)).digest('hex');
const sourceVersion = 'c24c7a2ea6acf8a02daf4b4673da7fc83bdfb9654b6847e1e0a4103b118f3ce0';
const origin = [-1885, 13, -1066], section = '-117,-66,1', [cx, cz, cy] = section.split(',').map(Number);
const orderedPin = 'd665b630b27b97e54b5f8758802fb78259ad994b2679a70fa578e8808a8828eb';
const resolveRow = row => {
  const shape = resolveHearthCell(row);
  return { ...row, sourcePack: shape.sourcePack, numericId: shape.numericId, orientation: shape.orientation, shape };
};
const layerOf = rows => ({ entries: () => rows, allowCompactPack1: true });
const ordered = rows => {
  const parts = rows.map(row => {
    const [x, z, y] = manual14ChunkKey(row.at).split(',').map(Number);
    return meshManual14Chunk(layerOf([row]), x, z, y).transparent;
  });
  const out = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out;
};
async function sunneedle() {
  const bytes = gunzipSync(await readFile(new URL('../assets/civilization/seed42/' + sourceVersion + '.json.gz', import.meta.url)));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sourceVersion);
  return JSON.parse(bytes).placements.filter(row => /^pack[14]:/.test(row.asset))
    .map(row => ({ ...row, at: row.at.map((value, axis) => origin[axis] + value) }))
    .filter(row => manual14ChunkKey(row.at) === section).map(resolveRow);
}
// Synthetic held-out rows on free cells of the same section, never a change to the authored shape.
function freeCells(rows, count, asset, orientation = 'north') {
  const taken = new Set(rows.map(row => row.at.join(','))), out = [];
  for (let y = 20; y < 36 && out.length < count; y++) for (let x = cx * 16; x < cx * 16 + 16 && out.length < count; x++)
    for (let z = cz * 16; z < cz * 16 + 16 && out.length < count; z++) {
      const at = [x, y, z];
      if (manual14ChunkKey(at) !== section || taken.has(at.join(','))) continue;
      taken.add(at.join(','));
      out.push(asset === 'pack4:031' ? { asset, at, orientation } : resolveRow({ asset, at, orientation }));
    }
  assert.equal(out.length, count);
  return out;
}

test('88 authored Sunneedle panes render as one exact indexed transparent stream within the inherited ceilings', async () => {
  const rows = await sunneedle();
  assert.equal(rows.length, 88);
  assert.equal(validateManual14ChunkBudgets(rows, { allowCompactPack1: true }).busiestVertices, 10560);
  const mesh = meshManual14Chunk(layerOf(rows), cx, cz, cy);
  const stream = mesh.indexedTransparent;
  assert.deepEqual([mesh.vertices, mesh.opaque.length, mesh.transparent.length, stream.vertices.length / 9, stream.indices.length,
    stream.vertices.byteLength + stream.indices.byteLength], [10560, 0, 0, 10560, 15840, 411840]);
  assert.ok(stream.vertices.length / 9 <= MANUAL14_VERTICES_PER_CHUNK && stream.indices.length <= 24000 &&
    stream.vertices.byteLength + stream.indices.byteLength <= MANUAL14_VERTICES_PER_CHUNK * 36);
  const expanded = expandIndexedTransparentStream(stream);
  assert.equal(SHA(expanded), orderedPin);
  assert.ok(Buffer.from(expanded.buffer).equals(Buffer.from(ordered(rows).buffer)));
});

test('at or under the raw cap the legacy stream is unchanged; the indexed ceilings refuse at 93 panes', async () => {
  const rows = await sunneedle();
  const legacy = meshManual14Chunk(layerOf(rows.slice(0, 66)), cx, cz, cy);
  assert.equal(legacy.indexedTransparent, undefined);
  assert.equal(legacy.transparent.length / 9, 11880);
  assert.ok(Buffer.from(legacy.transparent.buffer).equals(Buffer.from(ordered(rows.slice(0, 66)).buffer)));
  const more = [...rows, ...freeCells(rows, 5, 'pack4:030')];
  assert.equal(validateManual14ChunkBudgets(more.slice(0, 92), { allowCompactPack1: true }).busiestVertices, 11040);
  assert.throws(() => validateManual14ChunkBudgets(more.slice(0, 93), { allowCompactPack1: true }),
    error => error instanceof Manual14ChunkBudgetExceeded && error.sectionKey === section);
  assert.throws(() => meshManual14Chunk(layerOf(more.slice(0, 93)), cx, cz, cy), /budget/);
});

test('scope guards: opaque Pack 4, Pack 1 or depth sections never take the transparent stream', async () => {
  const rows = await sunneedle();
  const opaque = [...rows, ...freeCells(rows, 1, 'pack4:059')];
  assert.throws(() => validateManual14ChunkBudgets(opaque, { allowCompactPack1: true }), Manual14ChunkBudgetExceeded);
  const masonry = [...rows, ...freeCells(rows, 1, 'pack1:009')];
  assert.throws(() => validateManual14ChunkBudgets(masonry, { allowCompactPack1: true }), Manual14ChunkBudgetExceeded);
  const depth = rows.map(row => ({ ...row, at: [row.at[0], row.at[1] - 40, row.at[2]] }));
  const key = manual14ChunkKey(depth[0].at), sectionIndex = Number(key.split(',')[2]);
  assert.ok(sectionIndex < 0);
  assert.throws(() => validateManual14ChunkBudgets(depth, { allowCompactPack1: true }), Manual14ChunkBudgetExceeded);
});

test('held-out alpha: rotated clear glass is indexed exactly; framed (035) and stained (031) glass stay refused', async () => {
  const facings = ['east', 'south', 'west'];
  const rotated = freeCells([], 89, 'pack4:030').map((row, index) => resolveRow({ asset: row.asset, at: row.at,
    orientation: facings[index % 3] }));
  assert.ok(rotated.every(row => row.orientation !== 0));
  const mesh = meshManual14Chunk(layerOf(rotated), cx, cz, cy);
  assert.ok(mesh.indexedTransparent, 'expected an indexed stream past the raw cap');
  assert.ok(Buffer.from(expandIndexedTransparentStream(mesh.indexedTransparent).buffer).equals(Buffer.from(ordered(rotated).buffer)));
  for (const [asset, numericId, count] of [['pack4:035', undefined, 19], ['pack4:031', 160, 28]]) {
    const rows = freeCells([], count, asset).map(row => resolveRow({ ...row, shape: undefined, ...(numericId && { numericId }) }));
    assert.throws(() => validateManual14ChunkBudgets(rows, { allowCompactPack1: true }), Manual14ChunkBudgetExceeded, asset);
  }
});

test('water-first: natural water triangles stay first and the expansion equals the legacy concatenation', async () => {
  const rows = await sunneedle();
  const manual = meshManual14Chunk(layerOf(rows), cx, cz, cy).indexedTransparent;
  const natural = new Float32Array(6 * 9 * 3);
  for (let quad = 0; quad < 3; quad++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([a, b], corner) =>
    natural.set([cx * 16 + quad + a, 24, cz * 16 + b, .2, .4, .8, a, b, 20.62], (quad * 6 + corner) * 9));
  const stream = composeIndexedTransparentStream(natural, manual);
  assert.equal(stream.naturalInputs, 18);
  const legacy = combineTerrainVertices(natural, expandIndexedTransparentStream(manual));
  assert.ok(Buffer.from(expandIndexedTransparentStream(stream).buffer).equals(Buffer.from(legacy.buffer)));
  assert.equal(transparentStreamBytes(stream), (12 + 10560) * 36 + (18 + 15840) * 2);
  assert.throws(() => composeIndexedTransparentStream(natural, { vertices: manual.vertices, indices: Uint16Array.of(10560, 0, 1) }),
    /outside its vertices/);
});

test('upper ceilings count stored attributes and elements, and refuse malformed or oversize indexed streams', async () => {
  const rows = await sunneedle();
  const stream = composeIndexedTransparentStream(new Float32Array(0), meshManual14Chunk(layerOf(rows), cx, cz, cy).indexedTransparent);
  assert.equal(validateUpperSectionGeometry(new Float32Array(0), stream), 411840);
  const raw = expandIndexedTransparentStream(stream);
  assert.equal(validateUpperSectionGeometry(new Float32Array(0), raw), 570240);
  assert.throws(() => validateUpperSectionGeometry(new Float32Array(0), { ...stream, indices: stream.indices.subarray(1) }), /Expected complete/);
  const filler = new Float32Array(Math.floor((UPPER_SECTION_BYTES - 411840) / 4 / 27) * 27 + 27);
  assert.throws(() => validateUpperSectionGeometry(filler, stream), /864 KiB/);
});
