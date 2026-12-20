import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from './world-height-budget.mjs';

const positionFields = 3;
const styleFields = 6;
const textureWidth = 1024;
const styleWords = 8;
const texelsPerStyle = 2;
const componentsPerTexel = 4;
const floatBytes = Float32Array.BYTES_PER_ELEMENT;

function checkBytes(residentBytes, stagedBytes) {
  if (residentBytes > UPPER_SECTION_BYTES)
    throw new UpperTerrainBudgetExceeded('Exact indexed style section exceeds the inherited 864 KiB budget');
  if (stagedBytes > UPPER_STAGE_BYTES)
    throw new UpperTerrainBudgetExceeded('Exact indexed style section exceeds the inherited staging budget');
}

// Only the first (terrain) span owns this buffer. Copy its style words before
// packing positions leftward into space whose vertices have already been read.
export function encodeIndexedTerrainStyles(plan, original, { residentCompanions, retainedSourceBytes, allowSeparatePositions = false }) {
  const { indices, vertexCount, visitVertexWords } = plan;
  const separate = vertexCount * positionFields > original.length;
  if (!vertexCount || !indices.length || original.byteOffset || original.byteLength !== original.buffer.byteLength ||
      (separate && !allowSeparatePositions)) throw new UpperTerrainBudgetExceeded('No exclusive storage for exact indexed terrain styles');
  const positionBytes = vertexCount * positionFields * floatBytes;
  const styleIdBytes = vertexCount * Uint16Array.BYTES_PER_ELEMENT;
  const minimumResident = residentCompanions + positionBytes + styleIdBytes + indices.byteLength;
  // An upper section can consist mostly of authored geometry. If its terrain
  // span is too short, charge a separate exact position buffer before allocating
  // it. Retain every original source byte in the staging calculation.
  const minimumStaged = retainedSourceBytes + styleIdBytes + indices.byteLength + (separate ? positionBytes : 0);
  const rowBytes = textureWidth * componentsPerTexel * floatBytes;
  checkBytes(minimumResident + rowBytes, minimumStaged + rowBytes);
  const styleIds = new Uint16Array(vertexCount);
  const known = new Map(), sources = [];
  let textureHeight = 1;
  visitVertexWords((words, offset, vertex) => {
    for (let field = offset; field < offset + positionFields + styleFields; field++)
      if ((words[field] & 0x7f800000) === 0x7f800000) throw Error('Non-finite indexed terrain attribute');
    const start = offset + positionFields;
    const key = [words[start], words[start + 1], words[start + 2], words[start + 3], words[start + 4], words[start + 5]].join('/');
    let style = known.get(key);
    if (style === undefined) {
      style = sources.length;
      const rows = Math.ceil((style + 1) * texelsPerStyle / textureWidth);
      if (rows > textureHeight) {
        checkBytes(minimumResident + rows * rowBytes, minimumStaged + rows * rowBytes);
        textureHeight = rows;
      }
      known.set(key, style);
      sources.push({ words, start });
    }
    styleIds[vertex] = style;
  });
  const texels = new Float32Array(textureHeight * textureWidth * componentsPerTexel);
  const textureWords = new Uint32Array(texels.buffer);
  for (const [style, { words, start }] of sources.entries())
    textureWords.set(words.subarray(start, start + styleFields), style * styleWords);

  const positions = separate ? new Float32Array(vertexCount * positionFields) : original.subarray(0, vertexCount * positionFields);
  const output = new Uint32Array(positions.buffer, positions.byteOffset, positions.length);
  visitVertexWords((source, offset, vertex) => {
    const target = vertex * positionFields;
    if (source.buffer === output.buffer && target > offset)
      throw new Error('Indexed terrain style output would overwrite unread positions');
    output.set(source.subarray(offset, offset + positionFields), target);
  });
  const geometryBytes = positionBytes + styleIdBytes + indices.byteLength + texels.byteLength;
  return { positions, indices, styleIds, texels, textureWidth, textureHeight, styleCount: sources.length, geometryBytes };
}
