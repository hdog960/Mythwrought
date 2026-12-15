import assert from 'node:assert/strict';
import test from 'node:test';
import { indexTerrainTrianglesInFinalBuffers } from '../src/indexed-terrain-geometry.mjs';
import { encodeUpperSectionPalette, readUpperSectionPalette } from '../src/terrain-section-palette.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES } from '../src/world-height-budget.mjs';

function sourceParts() {
  const a = [0x80000000, 0x3f800000, 0, 0x7fc00011, 0x3e800000, 0x80000000, 0, 0x3f800000, 0x41a80000];
  const b = [...a];
  b[3] = 0x7fc00012;
  b[6] = 0x80000000;
  const c = [...a];
  c[8] = 0x40400000;
  const d = [...a];
  d[0] = 0;
  const pool = new Uint32Array(150);
  pool.set([...a, ...b, ...c, ...a, ...c, ...d, ...a, ...b, ...d]);
  const all = new Float32Array(pool.buffer);
  return [all.subarray(0, 54), all.subarray(54, 81)];
}

test('direct palette retains stock element order and each of the original nine field bits', () => {
  const inputs = sourceParts(), issuer = indexTerrainTrianglesInFinalBuffers(inputs, null, () => {});
  const stock = new Uint32Array(issuer.vertices.buffer, issuer.vertices.byteOffset, issuer.vertices.length);
  const encoded = encodeUpperSectionPalette(inputs);
  assert.deepEqual(encoded.elements, issuer.indices);
  assert.equal(encoded.rows.byteLength, stock.length / 9 * 24);
  assert.equal(encoded.stats.retainedInputBytes, inputs[0].buffer.byteLength);
  assert.equal(encoded.stats.uploadBytes, encoded.rows.byteLength + encoded.elements.byteLength +
    encoded.rgbPalette.byteLength + encoded.materialPalette.byteLength);
  assert.equal(encoded.stats.stagingBytes, encoded.stats.retainedInputBytes + encoded.rows.byteLength + encoded.elements.byteLength +
    encoded.rgbPalette.buffer.byteLength + encoded.materialPalette.buffer.byteLength);
  assert.deepEqual([...encoded.rgbPalette.filter((_, i) => i % 4 === 3)], [0, 0]);
  const decoded = readUpperSectionPalette(encoded), target = new Uint32Array(9);
  for (let index = 0; index < decoded.rowCount; index++)
    assert.deepEqual(decoded.readBits(index, target), stock.subarray(9 * index, 9 * index + 9));
});

test('the palette refuses malformed inputs, excessive dictionaries and a one-byte budget deficit', () => {
  const inputs = sourceParts(), { stats } = encodeUpperSectionPalette(inputs);
  assert.throws(() => encodeUpperSectionPalette([new Float32Array(28)]), /Invalid upper terrain palette input/);
  assert.throws(() => encodeUpperSectionPalette([new Uint32Array(27)]), /Invalid upper terrain palette input/);
  assert.throws(() => encodeUpperSectionPalette(inputs, { uploadLimit: UPPER_SECTION_BYTES + 1 }), /Invalid upper terrain palette input/);
  assert.throws(() => encodeUpperSectionPalette(inputs, { stagingLimit: UPPER_STAGE_BYTES + 1 }), /Invalid upper terrain palette input/);
  assert.throws(() => encodeUpperSectionPalette(inputs, { uploadLimit: stats.uploadBytes - 1 }), /section upload budget/);
  assert.throws(() => encodeUpperSectionPalette(inputs, { stagingLimit: stats.stagingBytes - 1 }), /staging budget/);
  assert.doesNotThrow(() => encodeUpperSectionPalette(inputs, { uploadLimit: stats.uploadBytes, stagingLimit: stats.stagingBytes }));
  for (const field of [3, 8]) {
    const distinct = new Float32Array(258 * 9);
    for (let vertex = 0; vertex < 258; vertex++) distinct[vertex * 9 + field] = vertex;
    assert.throws(() => encodeUpperSectionPalette([distinct]), /bounded dictionary/);
  }
});

test('the palette reader refuses malformed bank lengths, elements, dictionary IDs and row requests', () => {
  const encoded = encodeUpperSectionPalette(sourceParts());
  const reader = readUpperSectionPalette(encoded);
  assert.throws(() => reader.readBits(reader.rowCount, new Uint32Array(9)), /Invalid upper terrain palette row request/);
  assert.throws(() => reader.readBits(0, new Uint32Array(8)), /Invalid upper terrain palette row request/);
  assert.throws(() => readUpperSectionPalette({ ...encoded, rows: encoded.rows.subarray(1) }), /palette dimensions/);
  assert.throws(() => readUpperSectionPalette({ ...encoded, elements: encoded.elements.subarray(1) }), /palette dimensions/);
  assert.throws(() => readUpperSectionPalette({ ...encoded, rgbPalette: encoded.rgbPalette.subarray(1) }), /palette dimensions/);
  const elements = encoded.elements.slice();
  elements[0] = reader.rowCount;
  assert.throws(() => readUpperSectionPalette({ ...encoded, elements }), /invalid element/);
  const rows = encoded.rows.slice();
  const fields = new DataView(rows.buffer);
  fields.setUint16(20, encoded.stats.rgbEntries, true);
  assert.throws(() => readUpperSectionPalette({ ...encoded, rows }), /invalid dictionary index/);
  fields.setUint16(20, 0, true);
  fields.setUint16(22, encoded.stats.materialEntries, true);
  assert.throws(() => readUpperSectionPalette({ ...encoded, rows }), /invalid dictionary index/);
});
