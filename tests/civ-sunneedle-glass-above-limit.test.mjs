import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import {
  MANUAL14_VERTICES_PER_CHUNK, Manual14ChunkBudgetExceeded, manual14ChunkKey,
  meshManual14Chunk, validateManual14ChunkBudgets,
} from '../src/builder-assets/manual14-mesh.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { indexTerrainTriangles } from '../src/indexed-terrain-geometry.mjs';

const SHA = value => createHash('sha256').update(value).digest('hex');
const repo = new URL('../', import.meta.url);
const sourceVersion = 'c24c7a2ea6acf8a02daf4b4673da7fc83bdfb9654b6847e1e0a4103b118f3ce0';
const sourcePath = 'assets/civilization/seed42/' + sourceVersion + '.json.gz';
const archivePath = 'docs/developer-checkpoints/evidence/2026-12-17/saffroncup-ordinary-town/native-stages.json.gz';
const scope = Object.freeze({
  seed: 2131249359, site: 'civ:surface-v1:2131249359:-3:-2', generator: 'mythwrought-world-ascension-v120',
});
const section = '-117,-66,1';
// Above-limit counterpart of civ-sunneedle-glass-diagnostic (which pins the base refusal).
// Exact source-local Sunneedle pose from the stock refusal. This is an
// accounting fixture only: it neither places a building nor issues a receipt.
const origin = [-1885, 13, -1066], turns = 0;
const positions = 9, byteLimit = 432000, orderedLimit = 24000;
const stockOptions = { allowCompactPack1: true };

function resolveRow(row) {
  const shape = resolveHearthCell(row);
  return { ...row, sourcePack: shape.sourcePack, numericId: shape.numericId, orientation: shape.orientation,
    ...(shape.variant != null && { variant: shape.variant }), shape };
}

function meshOne(row) {
  // Stock native geometry/ABI. Each source row is measured in its actual
  // world section, then grouped in the original owner order without sorting.
  const [cx, cz, cy] = manual14ChunkKey(row.at).split(',').map(Number);
  return meshManual14Chunk({ entries: () => [row], ...stockOptions }, cx, cz, cy);
}

function buffer(array) {
  return Buffer.from(array.buffer, array.byteOffset, array.byteLength);
}

function exactIndex(parts) {
  const ordered = Buffer.concat(parts.map(buffer));
  const { vertices, indices } = indexTerrainTriangles(parts);
  assert.ok(indices instanceof Uint16Array);
  assert.equal(indices.length % 3, 0);
  const stored = new Uint32Array(vertices.buffer, vertices.byteOffset, vertices.length);
  const expanded = new Uint32Array(indices.length * positions);
  for (let vertex = 0; vertex < indices.length; vertex++) {
    const at = indices[vertex] * positions;
    assert.ok(at + positions <= stored.length);
    expanded.set(stored.subarray(at, at + positions), vertex * positions);
  }
  // Bit-exact, full attribute stream in original triangle and corner order;
  // no approximate float comparisons, triangle sets, or sorting.
  assert.ok(buffer(expanded).equals(ordered));
  return {
    orderedSha256: SHA(ordered), expandedSha256: SHA(buffer(expanded)),
    verticesSha256: SHA(buffer(vertices)), indexSha256: SHA(buffer(indices)),
    storedVertices: vertices.length / positions, orderedVertices: indices.length,
    triangles: indices.length / 3, bytes: vertices.byteLength + indices.byteLength,
  };
}

test('nonshipping Sunneedle Pack 4 glass above-limit diagnostic, pinned v120 inputs', async t => {
  const begin = performance.now();
  const [sourceCompressed, archive] = await Promise.all([
    readFile(new URL(sourcePath, repo)), readFile(new URL(archivePath, repo)),
  ]);
  const source = gunzipSync(sourceCompressed);
  assert.equal(SHA(source), sourceVersion);
  assert.equal(SHA(archive), 'df0c9d024ad75852448f30cee8da7f59e45166e8ecbe3b7c63dfab5307982942');
  const blueprint = JSON.parse(source);
  assert.equal(blueprint.id, 'r1:greenhouse:desert:medium:001');
  const { placement, paving } = JSON.parse(gunzipSync(archive));
  assert.deepEqual([SHA(placement), SHA(paving)], [
    'b357ba3391f567679315d865c4d631cca9eed6837845c4d97a8390faa08c0f13',
    '14e88e28dc3ffcbf07cf207c978173558e30165827b99ca3d869beabcab29735',
  ]);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage } = openVillagePlacementStage(paving, scope);
  const resident = JSON.parse(stage.staged.manual14[0]).entries;
  assert.equal(resident.length, 1490);
  assert.equal(resident.filter(row => manual14ChunkKey(row.at) === section).length, 0);
  assert.equal(turns, 0);
  const rows = blueprint.placements
    .filter(row => /^pack[14]:/.test(row.asset))
    .map(row => ({ ...row, at: row.at.map((value, axis) => origin[axis] + value) }))
    .filter(row => manual14ChunkKey(row.at) === section)
    .map(resolveRow);
  assert.equal(rows.length, 88);
  assert.equal(new Set(rows.map(row => row.at.join(','))).size, 88);
  assert.ok(rows.every(row => row.asset === 'pack4:030' && row.sourcePack === 4 && row.orientation === 0));

  await t.test('stock 12,000-vertex/432,000-byte section: 66 legacy, 67 and 88 indexed within the same ceilings', () => {
    assert.equal(MANUAL14_VERTICES_PER_CHUNK, 12000);
    assert.equal(MANUAL14_VERTICES_PER_CHUNK * positions * Float32Array.BYTES_PER_ELEMENT, byteLimit);
    const ok = validateManual14ChunkBudgets(rows.slice(0, 66), stockOptions);
    assert.equal(ok.busiestVertices, 11880);
    assert.equal(ok.chunkSections, 1);
    const [cx, cz, cy] = section.split(',').map(Number);
    const legacy = meshManual14Chunk({ entries: () => rows.slice(0, 66), ...stockOptions }, cx, cz, cy);
    assert.equal(legacy.indexedTransparent, undefined);
    assert.equal(legacy.transparent.length, 11880 * positions);
    for (const [count, stored] of [[67, 8040], [88, 10560]]) {
      assert.equal(validateManual14ChunkBudgets(rows.slice(0, count), stockOptions).busiestVertices, stored);
      const mesh = meshManual14Chunk({ entries: () => rows.slice(0, count), ...stockOptions }, cx, cz, cy);
      const { vertices, indices } = mesh.indexedTransparent;
      assert.deepEqual([mesh.transparent.length, vertices.length / positions, indices.length], [0, stored, count * 180]);
      assert.ok(vertices.length / positions <= MANUAL14_VERTICES_PER_CHUNK && indices.length <= orderedLimit &&
        vertices.byteLength + indices.byteLength <= byteLimit);
      const expanded = new Uint32Array(indices.length * positions), stored32 = new Uint32Array(vertices.buffer, vertices.byteOffset, vertices.length);
      for (let i = 0; i < indices.length; i++) expanded.set(stored32.subarray(indices[i] * positions, indices[i] * positions + positions), i * positions);
      const ordered = Buffer.concat(rows.slice(0, count).map(row => buffer(meshOne(row).transparent)));
      assert.ok(buffer(expanded).equals(ordered), 'indexed stream must expand to the exact ordered stream');
      if (count === 88) assert.equal(SHA(buffer(expanded)), 'd665b630b27b97e54b5f8758802fb78259ad994b2679a70fa578e8808a8828eb');
    }
  });

  await t.test('all 5,280 alpha primitives and nine attributes are retained in exact ordered expansion', () => {
    const parts = rows.map(row => {
      const one = meshOne(row);
      assert.equal(one.opaque.length, 0);
      assert.equal(one.transparent.length, 180 * positions);
      return one.transparent;
    });
    assert.equal(rawBytes(parts), 570240);
    const measured = exactIndex(parts);
    assert.deepEqual(measured, {
      orderedSha256: 'd665b630b27b97e54b5f8758802fb78259ad994b2679a70fa578e8808a8828eb',
      expandedSha256: 'd665b630b27b97e54b5f8758802fb78259ad994b2679a70fa578e8808a8828eb',
      verticesSha256: '298dc93f8e2aef92df2c76f3cbe58f686233dca2a5a99726b8df3cbe98c6f8f2',
      indexSha256: '2f8a0746759d7814af655b02d247199ab428eb78d21a5d0d98f957d1bf78e5c2',
      storedVertices: 10560, orderedVertices: 15840, triangles: 5280, bytes: 411840,
    });
    assert.ok(measured.storedVertices <= MANUAL14_VERTICES_PER_CHUNK);
    assert.ok(measured.orderedVertices <= orderedLimit && measured.bytes <= byteLimit);
    // This exact-attribute calculation is not acceptance by the stock draw
    // path, combined upper budget proof, blending parity, or an FPS result.
  });

  await t.test('actual different translucent and opaque archived Pack 4 controls', () => {
    const checks = [
      { id: 'pack4:035', at: [-1905, 9, -1195], kind: 'transparent', rawCount: 108, stored: 72, bytes: 2808,
        pin: '5dedf801da1fb57f59184dfc4350f1641523f070cb0d52bf340f2b7632f51b5f' },
      { id: 'pack4:059', at: [-1909, 9, -1208], kind: 'opaque', rawCount: 684, stored: 456, bytes: 17784,
        pin: '9c14501d17f31b6828050e4ea01b48e9a5edacd094296476463441c9c80bd4d0' },
    ];
    for (const sample of checks) {
      const row = resident.find(value => value.asset === sample.id &&
        value.at.every((coord, axis) => coord === sample.at[axis]));
      assert.ok(row);
      assert.equal(row.orientation, 3);
      const measured = exactIndex([meshOne(resolveRow(row))[sample.kind]]);
      assert.deepEqual([measured.orderedVertices, measured.storedVertices, measured.bytes, measured.orderedSha256],
        [sample.rawCount, sample.stored, sample.bytes, sample.pin]);
    }
  });
  t.diagnostic('CPU-only diagnostic, including tracked archive decode: ' + Math.round(performance.now() - begin) + ' ms');
});

function rawBytes(parts) {
  return parts.reduce((sum, part) => sum + part.byteLength, 0);
}
