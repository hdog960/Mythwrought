import { MAX_INDEXED_TERRAIN_VERTICES } from './indexed-terrain-geometry.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from './world-height-budget.mjs';

const sourceFields = 9;
const vertexBytes = 24;
const maxParts = 6;
const paletteCapacity = 256;
const rgbStride = 4;
const untouchedFields = [0, 1, 2, 6, 7];
const rgbOffset = 20;
const materialOffset = 22;
const indexBytes = Uint16Array.BYTES_PER_ELEMENT;
const wordBytes = Uint32Array.BYTES_PER_ELEMENT;
const paletteBackingBytes = paletteCapacity * (rgbStride + 1) * wordBytes;

const budget = (value, maximum) => Number.isSafeInteger(value) && value > 0 && value <= maximum;
const storage = view => view.buffer instanceof ArrayBuffer;
const encodedSections = new WeakSet();

export const UPPER_SECTION_PALETTE_LAYOUT = Object.freeze({
  stride: vertexBytes, position: 0, uv: 3 * wordBytes, ids: rgbOffset,
});

function sameVertex(bits, a, b) {
  for (let field = 0; field < sourceFields; field++) {
    if (bits[a + field] !== bits[b + field]) return false;
  }
  return true;
}

// Preserve the current compositor's triangle-pair boundary and first match.
function priorEqualVertex(bits, vertex) {
  const current = vertex * sourceFields;
  for (let previous = vertex - vertex % 6; previous < vertex; previous++) {
    if (sameVertex(bits, previous * sourceFields, current)) return previous;
  }
  return vertex;
}

function paletteIndex(table, stride, size, bits, at, fields) {
  let id = 0;
  for (; id < size; id++) {
    let matching = true;
    for (let field = 0; field < fields; field++) matching &&= table[id * stride + field] === bits[at + field];
    if (matching) return id;
  }
  return id;
}

function writePaletteEntry(table, stride, id, bits, at, fields) {
  if (id >= paletteCapacity) throw new RangeError('Upper terrain palette exceeds its bounded dictionary');
  for (let field = 0; field < fields; field++) table[id * stride + field] = bits[at + field];
}

/** Pack one ordinary triangle section straight into the final vertex, element and palette buffers. */
export function encodeUpperSectionPalette(parts, {
  uploadLimit = UPPER_SECTION_BYTES, stagingLimit = UPPER_STAGE_BYTES,
} = {}) {
  if (!Array.isArray(parts) || !parts.length || parts.length > maxParts ||
      !parts.every(part => part instanceof Float32Array && storage(part) && part.length % (3 * sourceFields) === 0) ||
      !budget(uploadLimit, UPPER_SECTION_BYTES) || !budget(stagingLimit, UPPER_STAGE_BYTES))
    throw new TypeError('Invalid upper terrain palette input or bounds');

  const inputBuffers = new Set(parts.map(part => part.buffer));
  const retainedInputBytes = [...inputBuffers].reduce((sum, buffer) => sum + buffer.byteLength, 0);
  const elementCount = parts.reduce((sum, part) => sum + part.length / sourceFields, 0);
  if (!elementCount) throw new TypeError('Upper terrain palette requires triangles');
  const elementSize = elementCount * indexBytes;
  if (elementSize > uploadLimit) throw new UpperTerrainBudgetExceeded('Upper terrain palette exceeds the section upload budget');
  if (retainedInputBytes + paletteBackingBytes + elementSize > stagingLimit)
    throw new UpperTerrainBudgetExceeded('Upper terrain palette exceeds the staging budget');

  const views = parts.map(part => new Uint32Array(part.buffer, part.byteOffset, part.length));
  const rgb = new Uint32Array(paletteCapacity * rgbStride);
  const material = new Uint32Array(paletteCapacity);
  let rgbEntries = 0, materialEntries = 0, vertexCount = 0;
  for (const bits of views) {
    for (let vertex = 0; vertex < bits.length / sourceFields; vertex++) {
      if (priorEqualVertex(bits, vertex) !== vertex) continue;
      if (++vertexCount > MAX_INDEXED_TERRAIN_VERTICES) throw new RangeError('Upper terrain palette exceeds addressable vertices');
      const at = vertex * sourceFields;
      const color = paletteIndex(rgb, rgbStride, rgbEntries, bits, at + 3, 3);
      if (color === rgbEntries) {
        writePaletteEntry(rgb, rgbStride, color, bits, at + 3, 3);
        rgbEntries++;
      }
      const flag = paletteIndex(material, 1, materialEntries, bits, at + 8, 1);
      if (flag === materialEntries) {
        writePaletteEntry(material, 1, flag, bits, at + 8, 1);
        materialEntries++;
      }
    }
  }

  const rowSize = vertexCount * vertexBytes;
  const rgbPalette = rgb.subarray(0, rgbEntries * rgbStride);
  const materialPalette = material.subarray(0, materialEntries);
  const uploadBytes = rowSize + elementSize + rgbPalette.byteLength + materialPalette.byteLength;
  const stagingBytes = retainedInputBytes + rowSize + elementSize + paletteBackingBytes;
  if (uploadBytes > uploadLimit) throw new UpperTerrainBudgetExceeded('Upper terrain palette exceeds the section upload budget');
  if (stagingBytes > stagingLimit) throw new UpperTerrainBudgetExceeded('Upper terrain palette exceeds the staging budget');

  const rows = new Uint8Array(rowSize), elements = new Uint16Array(elementCount);
  const packed = new DataView(rows.buffer);
  let written = 0, elementOffset = 0;
  for (const bits of views) {
    const count = bits.length / sourceFields;
    for (let vertex = 0; vertex < count; vertex++) {
      const previous = priorEqualVertex(bits, vertex);
      if (previous < vertex) {
        elements[elementOffset + vertex] = elements[elementOffset + previous];
        continue;
      }
      const at = vertex * sourceFields, output = written * vertexBytes;
      for (const [index, field] of untouchedFields.entries())
        packed.setUint32(output + index * wordBytes, bits[at + field], true);
      packed.setUint16(output + rgbOffset, paletteIndex(rgb, rgbStride, rgbEntries, bits, at + 3, 3), true);
      packed.setUint16(output + materialOffset, paletteIndex(material, 1, materialEntries, bits, at + 8, 1), true);
      elements[elementOffset + vertex] = written++;
    }
    elementOffset += count;
  }
  const section = Object.freeze({ rows, elements, rgbPalette, materialPalette,
    stats: Object.freeze({ vertexCount, elementCount, rgbEntries, materialEntries, retainedInputBytes, paletteBackingBytes,
      uploadBytes, stagingBytes }) });
  encodedSections.add(section);
  return section;
}

/** Budget direct encoder output without repeatedly walking the same vertex and element tables. */
export function upperSectionPaletteBudget(section) {
  if (!encodedSections.has(section)) throw new TypeError('Invalid direct upper terrain palette section');
  return section.stats;
}

/** Validate the full payload before allocating graphics objects. */
export function upperSectionPaletteUploadInfo(section) {
  const stats = upperSectionPaletteBudget(section);
  readUpperSectionPalette(section);
  return stats;
}

/** Verify the compact dimensions and decode individual nine-field bit rows into caller-owned scratch. */
export function readUpperSectionPalette({ rows, elements, rgbPalette, materialPalette } = {}) {
  if (!(rows instanceof Uint8Array) || !storage(rows) || !rows.length || rows.byteLength % vertexBytes ||
      !(elements instanceof Uint16Array) || !storage(elements) || !elements.length || elements.length % 3 ||
      !(rgbPalette instanceof Uint32Array) || !storage(rgbPalette) || !rgbPalette.length || rgbPalette.length % rgbStride ||
      !(materialPalette instanceof Uint32Array) || !storage(materialPalette) || !materialPalette.length ||
      rgbPalette.length > paletteCapacity * rgbStride || materialPalette.length > paletteCapacity ||
      rows.byteLength + elements.byteLength + rgbPalette.byteLength + materialPalette.byteLength > UPPER_SECTION_BYTES)
    throw new TypeError('Invalid upper terrain palette dimensions');

  const rowCount = rows.byteLength / vertexBytes;
  if (rowCount > MAX_INDEXED_TERRAIN_VERTICES || elements.some(index => index >= rowCount))
    throw new RangeError('Upper terrain palette has an invalid element');
  const packed = new DataView(rows.buffer, rows.byteOffset, rows.byteLength);
  for (let at = 0; at < rows.byteLength; at += vertexBytes) {
    if (packed.getUint16(at + rgbOffset, true) >= rgbPalette.length / rgbStride ||
        packed.getUint16(at + materialOffset, true) >= materialPalette.length)
      throw new RangeError('Upper terrain palette has an invalid dictionary index');
  }
  function readBits(index, target) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= rowCount ||
        !(target instanceof Uint32Array) || !storage(target) || target.length !== sourceFields)
      throw new TypeError('Invalid upper terrain palette row request');
    const at = index * vertexBytes;
    const rgb = packed.getUint16(at + rgbOffset, true) * rgbStride, material = packed.getUint16(at + materialOffset, true);
    if (rgb >= rgbPalette.length || material >= materialPalette.length)
      throw new RangeError('Upper terrain palette has an invalid dictionary index');
    for (const [output, field] of untouchedFields.entries())
      target[field] = packed.getUint32(at + output * wordBytes, true);
    for (let channel = 0; channel < 3; channel++) target[channel + 3] = rgbPalette[rgb + channel];
    target[8] = materialPalette[material];
    return target;
  }
  return Object.freeze({ rowCount, readBits });
}
