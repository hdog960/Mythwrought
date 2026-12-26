import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UPPER_CPU_COMPOSITION_BYTES, OWNED_UPPER_STYLED_SECTION_BYTES, OWNED_GROUND_STYLED_SECTION_BYTES, markOwnedUpperStyledPacket, markOwnedGroundStyledRoofPacket, UpperTerrainBudgetExceeded } from './world-height-budget.mjs';

const positionFields = 3;
const styleFields = 6;
const textureWidth = 1024;
const styleWords = 8;
const texelsPerStyle = 2;
const componentsPerTexel = 4;
const floatBytes = Float32Array.BYTES_PER_ELEMENT;

function checkBytes(residentBytes, stagedBytes,cpuLimit,limit,subphase='style-scratch') {
  if (residentBytes > limit) {
    const error=new UpperTerrainBudgetExceeded(limit>UPPER_SECTION_BYTES?'Owned indexed style section exceeds the '+(limit/1048576)+' MiB budget':'Exact indexed style section exceeds the inherited 864 KiB budget');
    error.renderBudget={phase:'section-resident',bytes:residentBytes,cap:limit};throw error;
  }
  if (stagedBytes > cpuLimit) {
    const error=new UpperTerrainBudgetExceeded('Exact indexed style section exceeds the inherited staging budget');
    error.renderBudget={phase:'indexed-staging',bytes:stagedBytes,cap:cpuLimit,subphase};throw error;
  }
}

// Only the first (terrain) span owns this buffer. Copy its style words before
// packing positions leftward into space whose vertices have already been read.
export function encodeIndexedTerrainStyles(plan, original, { residentCompanions, retainedSourceBytes, allowSeparatePositions = false,cpuLimit=UPPER_STAGE_BYTES, expandedResident=cpuLimit===UPPER_CPU_COMPOSITION_BYTES, ownedGroundRoof=false, arena }) {
  if((ownedGroundRoof&&!expandedResident)||(expandedResident&&cpuLimit!==UPPER_CPU_COMPOSITION_BYTES)||(cpuLimit!==UPPER_STAGE_BYTES&&cpuLimit!==UPPER_CPU_COMPOSITION_BYTES))throw new RangeError('Invalid upper CPU composition limit');
  const limit=ownedGroundRoof?OWNED_GROUND_STYLED_SECTION_BYTES:expandedResident?OWNED_UPPER_STYLED_SECTION_BYTES:UPPER_SECTION_BYTES;
  const { indices, vertexCount, visitVertexWords, indexRanges } = plan;
  if(indexRanges&&!expandedResident)throw new RangeError('Segmented styles require owned expanded composition');
  const separate = vertexCount * positionFields > original.length;
  if (!vertexCount || !indices.length || original.byteOffset || original.byteLength !== original.buffer.byteLength ||
      (separate && !allowSeparatePositions)) throw new UpperTerrainBudgetExceeded('No exclusive storage for exact indexed terrain styles');
  const positionBytes = vertexCount * positionFields * floatBytes;
  const styleIdBytes = vertexCount * Uint16Array.BYTES_PER_ELEMENT;
  const minimumResident = residentCompanions + positionBytes + styleIdBytes + indices.byteLength;
  // An upper section can consist mostly of authored geometry. If its terrain
  // span is too short, charge a separate exact position buffer before allocating
  // it. Retain every original source byte in the staging calculation.
  // An in-place surface arena already charges every backing store, including
  // its index stream, recycled raw elements and the unused texture tail.
  if (arena && (separate || cpuLimit !== UPPER_STAGE_BYTES || indices.buffer !== original.buffer ||
      indices.byteOffset < positionBytes || !(arena.elements instanceof Uint16Array) ||
      arena.elements.length !== vertexCount || arena.elements.buffer !== original.buffer ||
      arena.elements.byteOffset < indices.byteOffset + indices.byteLength ||
      !(arena.textureSpace instanceof Float32Array) || arena.textureSpace.buffer === original.buffer ||
      retainedSourceBytes < original.buffer.byteLength + arena.textureSpace.buffer.byteLength))
    throw new UpperTerrainBudgetExceeded('Invalid indexed terrain style arena');
  const minimumStaged = arena ? retainedSourceBytes :
    retainedSourceBytes + styleIdBytes + indices.byteLength + (separate ? positionBytes : 0);
  const rowBytes = textureWidth * componentsPerTexel * floatBytes;
  const checkRows = rows => checkBytes(minimumResident + rows * rowBytes,
    minimumStaged + (arena ? 0 : rows * rowBytes),cpuLimit,limit);
  checkRows(1);
  const styleIds = arena ? arena.elements : new Uint16Array(vertexCount);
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
      if(style>0xffff)throw new RangeError('Indexed style lookup exceeds addressable styles');
      const rows = Math.ceil((style + 1) * texelsPerStyle / textureWidth);
      if (rows > textureHeight) {
        checkRows(rows);
        textureHeight = rows;
      }
      known.set(key, style);
      sources.push({ words, start });
    }
    styleIds[vertex] = style;
  });
  const compactBacking=minimumStaged+textureHeight*rowBytes>UPPER_STAGE_BYTES&&cpuLimit>UPPER_STAGE_BYTES&&!separate&&original.buffer.byteLength!==positionBytes;
  // Charge possible transfer/copy coexistence before touching the original.
  if(compactBacking)checkBytes(minimumResident+textureHeight*rowBytes,minimumStaged+textureHeight*rowBytes+positionBytes,cpuLimit,limit,'style-transfer-copy');
  const length = textureHeight * textureWidth * componentsPerTexel;
  if (arena && length > arena.textureSpace.length)
    throw new UpperTerrainBudgetExceeded('Insufficient staging space for indexed terrain style texture');
  const texels = arena ? arena.textureSpace.subarray(0, length).fill(0) : new Float32Array(length);
  const textureWords = new Uint32Array(texels.buffer, texels.byteOffset, texels.length);
  for (const [style, { words, start }] of sources.entries())
    textureWords.set(words.subarray(start, start + styleFields), style * styleWords);

  let positions = separate ? new Float32Array(vertexCount * positionFields) : original.subarray(0, vertexCount * positionFields);
  const output = new Uint32Array(positions.buffer, positions.byteOffset, positions.length);
  visitVertexWords((source, offset, vertex) => {
    const target = vertex * positionFields;
    if (source.buffer === output.buffer && output.byteOffset + target*4 > source.byteOffset + offset*4)
      throw new Error('Indexed terrain style output would overwrite unread positions');
    output.set(source.subarray(offset, offset + positionFields), target);
  });
  const geometryBytes = positionBytes + styleIdBytes + indices.byteLength + texels.byteLength;
  // The wider CPU allowance is transient, not a retained oversized backing
  // store. Compact exclusive reused positions before returning them to the
  // upload batch. Charge fallback copy coexistence before allocating it.
  if(compactBacking){
    if(typeof original.buffer.transferToFixedLength==='function') {
      positions=new Float32Array(original.buffer.transferToFixedLength(positionBytes));
    } else positions=positions.slice();
  }
  const packet={ positions, indices, styleIds, texels, textureWidth, textureHeight, styleCount: sources.length, geometryBytes, ...(indexRanges&&{indexRanges}) };
  return ownedGroundRoof?markOwnedGroundStyledRoofPacket(packet):expandedResident?markOwnedUpperStyledPacket(packet):packet;
}
