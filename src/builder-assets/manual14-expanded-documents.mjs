import {markSourceLocalView,sourceLocalCandidate,sourceLocalSource,sourceLocalProtect,verifySourceLocalRows} from '../civilization/combined-source-local-registry.mjs';
import { OPEN_FLUE_MASONRY } from '../block-packs/pack-4/hearth-civic.mjs';
import { INSET_STONE_BEARING, PAIRED_STONE_SLAB, STONE_SHAPE_IDS } from '../block-packs/pack-1/stone-shapes.mjs';
import{insetPilotFor,insetPilotSource,insetPilotRow}from'../civilization/inset-mason-pilot.mjs';
import { saveFingerprint } from '../persistence.mjs';
import { physicalCellY, runtimeSectionBounds } from '../world-height.mjs';
import { MANUAL14_EXPANDED_MAX_CELLS, MANUAL14_FORMAT, MANUAL14_MAX_CELLS } from './manual14-layer.mjs';
import { manual14ChunkKey } from './manual14-mesh.mjs';
import { MANUAL_FIVE_PACK_CATALOG } from './manual-five-pack.mjs';

export const MANUAL14_EXPANDED_FORMAT = 'mythwrought.manual-block-packs-1-and-4.v2';
export const MANUAL14_EXPANDED_MAX_RECORD = 500_000;
export const MANUAL14_EXPANDED_MAX_ROWS = MANUAL14_EXPANDED_MAX_CELLS;
export const MANUAL14_EXPANDED_MAX_PAGE_ROWS = 1024;
const fencePrefix = 'mythwrought.manual14.construction-fence.v2:';
const compactPageEncoding = 'cells-v1';
const documentFields = ['format', 'seed', 'generator', 'revision', 'sources', 'pages'];
const packetEnvelopeLength = '{"state":,"checksum":"00000000"}'.length;
const shaPattern = /^[a-f0-9]{64}$/;
const ascii = /^[ -~]+$/;
const integer = Number.isSafeInteger;
const byNumericId = new Map(MANUAL_FIVE_PACK_CATALOG
  .filter(({ pack }) => pack === 1 || pack === 4).map(row => [row.numericId, row]));
const empty = Object.freeze([]);
const exact = (row, fields) => row && typeof row === 'object' && !Array.isArray(row) &&
  Object.keys(row).length === fields.length && fields.every(field => Object.hasOwn(row, field));
const order = (a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0];
const orderText = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const turn = value => [0, 1, 2, 3].includes(value);
const sectionPattern = /^(-?(?:0|[1-9][0-9]*)),(-?(?:0|[1-9][0-9]*)),(-?(?:0|[1-9][0-9]*))$/;
const coordinate = at => Array.isArray(at) && at.length === 3 && at.every(integer) && physicalCellY(at[1]);
const recordText = raw => typeof raw === 'string' && raw.length <= MANUAL14_EXPANDED_MAX_RECORD && ascii.test(raw);

export function manual14ExpandedScope({ seed, generator } = {}) {
  if (!integer(seed) || seed !== (seed | 0) || typeof generator !== 'string' || !/^[a-z0-9:-]{1,128}$/.test(generator))
    throw TypeError('Invalid expanded Manual 1/4 world identity');
  return { seed, generator };
}

export function encodeManual14ConstructionFence(scope, legacyAuthoredTerrain) {
  if (legacyAuthoredTerrain !== null && !recordText(legacyAuthoredTerrain))
    throw TypeError('Invalid original authored terrain descriptor bytes');
  const body = JSON.stringify({ ...manual14ExpandedScope(scope), legacyAuthoredTerrain });
  const raw = fencePrefix + JSON.stringify({ body, checksum: saveFingerprint(body) });
  if (!recordText(raw)) throw RangeError('Expanded construction fence exceeds its record budget');
  return raw;
}

/** A disjoint tag in the existing whole-world compatibility slot. */
export function readManual14ConstructionFence(raw, expected) {
  if (typeof raw !== 'string' || !raw.startsWith(fencePrefix)) return null;
  if (!recordText(raw)) throw Error('Damaged expanded construction fence');
  const packet = JSON.parse(raw.slice(fencePrefix.length));
  if (!exact(packet, ['body', 'checksum']) || typeof packet.body !== 'string' ||
      packet.checksum !== saveFingerprint(packet.body)) throw Error('Damaged expanded construction fence');
  const value = JSON.parse(packet.body);
  if (!exact(value, ['seed', 'generator', 'legacyAuthoredTerrain']) ||
      encodeManual14ConstructionFence(value, value.legacyAuthoredTerrain) !== raw)
    throw Error('Invalid expanded construction fence');
  if (expected && (value.seed !== expected.seed || value.generator !== expected.generator))
    throw Error('Expanded construction fence belongs to a different world');
  return Object.freeze(value);
}

function shapeRow(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row) ||
      !Object.keys(row).every(field => ['asset', 'numericId', 'at', 'orientation', 'variant', 'supportAt'].includes(field)) ||
      !coordinate(row.at) || !integer(row.numericId)) throw TypeError('Invalid expanded Manual 1/4 row');
  const entry = byNumericId.get(row.numericId), orientation = row.orientation ?? 0;
  if (!entry || entry.symbol !== row.asset || !turn(orientation))
    throw TypeError('Unknown expanded Manual 1/4 asset or orientation');
  const variant = row.variant ?? (entry.pack === 1 ? 'lower' : null);
  if (entry.pack === 1 ?
    !(variant === 'lower' || variant === 'upper' && [STONE_SHAPE_IDS.SLAB, STONE_SHAPE_IDS.STAIR].includes(row.numericId) ||
      variant === PAIRED_STONE_SLAB && row.numericId === STONE_SHAPE_IDS.SLAB ||
      variant === INSET_STONE_BEARING && row.numericId === STONE_SHAPE_IDS.SLAB && orientation===0) :
    !(variant === null || variant === OPEN_FLUE_MASONRY))
    throw TypeError('Invalid expanded Manual 1/4 asset variant');
  if (row.supportAt != null && !coordinate(row.supportAt)) throw TypeError('Invalid expanded Manual 1/4 support coordinate');
  return Object.freeze({ asset: row.asset, numericId: row.numericId, at: Object.freeze([...row.at]), orientation,
    ...(variant !== null && { variant }), ...(row.supportAt != null && { supportAt: Object.freeze([...row.supportAt]) }) });
}

function sectionKey(key) {
  const match = typeof key === 'string' && sectionPattern.exec(key);
  if (!match) throw TypeError('Invalid expanded Manual 1/4 section key');
  const [x, z, section] = match.slice(1).map(Number);
  if (![x, z, section].every(integer) || [x, z, section].join(',') !== key ||
      !runtimeSectionBounds(section)) throw TypeError('Invalid expanded Manual 1/4 section key');
  return key;
}

// A single frozen original can be reconstructed from its verified recipe.
// This is not space for additional page edits, another plot or a free-form batch.
// Exact frozen stone-preserving mining directory cases, no global cap or edit policy change.
const miningLimits=Object.freeze([{"id":"r3:mining-workshop:desert:large:3","v":"f77ef4dad091b408ae3003befbb6e5bc5786cb2565312b6842d0da99a18b72eb","count":9365,"sha":"8edb23e57449db10f552b0104a9c3d363f3dc676ca1a5aea9f0ca8740081af3c"}].map(Object.freeze));
const miningLimit=s=>miningLimits.find(p=>p.id===s?.canonicalId&&p.v===s.sourceVersion);
export function manual14OriginalCount(source) {
  const limit=miningLimit(source);
  if(limit)return source.turns===0&&source.count===limit.count&&source.recipeSha256===limit.v?limit.count:0;
  return source?.canonicalId === 'r3:mining-workshop:desert:large:3' && source.turns === 0 &&
    source.sourceVersion === '7bae41ce0153e5280a78f851cbd34c9ed4020cea47d6642b9cdeae9e630dd1cc' ? 9336 : 0;
}

function normalizeRows(rows, source) {
  if (!Array.isArray(rows) || rows.length > MANUAL14_EXPANDED_MAX_ROWS && rows.length !== manual14OriginalCount(source))
    throw RangeError('Expanded Manual 1/4 directory row budget exceeded');
  const next = rows.map(shapeRow).sort((a, b) => order(a.at, b.at));
  verifySourceLocalRows(source,next);
  const insets=next.filter(row=>row.variant===INSET_STONE_BEARING);
  if(insets.some(row=>!insetPilotRow(source,row))||insetPilotSource(source)&&insets.length!==insetPilotFor(source).inset.length)throw Error('Unauthenticated inset masonry source rows');
  if (next.some((row, i) => i && order(row.at, next[i - 1].at) === 0))
    throw TypeError('Duplicate expanded Manual 1/4 cell');
  return next;
}

async function digest(bytes) {
  const raw = typeof bytes === 'string' ? new TextEncoder().encode(bytes) :
    bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes;
  if (!(raw instanceof Uint8Array)) throw TypeError('An authenticated Manual 1/4 recipe needs exact bytes');
  return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', raw)),
    byte => byte.toString(16).padStart(2, '0')).join('');
}

export function fingerprintManual14Rows(rows, source) {
  return digest(JSON.stringify(normalizeRows(rows, source)));
}

function normalizeSource(source) {
  if (!exact(source, ['canonicalId', 'sourceVersion', 'recipeSha256', 'rowsSha256', 'origin', 'turns', 'count']) ||
      typeof source.canonicalId !== 'string' || !/^r[1-4][a-z]?:[a-z0-9:-]{1,120}$/.test(source.canonicalId) ||
      ![source.sourceVersion, source.recipeSha256, source.rowsSha256].every(value => typeof value === 'string' && shaPattern.test(value)) ||
      !coordinate(source.origin) || !turn(source.turns) || !integer(source.count) || source.count < 1 ||
      source.count > MANUAL14_EXPANDED_MAX_ROWS &&
        (source.count !== manual14OriginalCount(source) || source.recipeSha256 !== source.sourceVersion)) throw TypeError('Invalid original Manual 1/4 source reference');
  const limit=miningLimit(source);
  if(limit&&(source.turns!==0||source.count!==limit.count||source.recipeSha256!==limit.v))throw Error('Invalid exact mining descriptor');
  if(sourceLocalCandidate(source)&&!sourceLocalSource(source))throw Error('Invalid source-local directory');
  const { canonicalId, sourceVersion, recipeSha256, rowsSha256, origin, turns, count } = source;
  return { canonicalId, sourceVersion, recipeSha256, rowsSha256, origin: [...origin], turns, count };
}

function normalizePages(pages) {
  if (!Array.isArray(pages) || pages.length > MANUAL14_EXPANDED_MAX_ROWS)
    throw RangeError('Expanded Manual 1/4 page directory budget exceeded');
  let changes = 0;
  const result = pages.map(page => {
    if (!exact(page, ['key', 'changes']) || !Array.isArray(page.changes) || !page.changes.length ||
        page.changes.length > MANUAL14_EXPANDED_MAX_PAGE_ROWS)
      throw TypeError('Invalid expanded Manual 1/4 page');
    const key = sectionKey(page.key);
    changes += page.changes.length;
    if (changes > MANUAL14_EXPANDED_MAX_ROWS) throw RangeError('Expanded Manual 1/4 edit budget exceeded');
    const rows = page.changes.map(change => {
      if (!exact(change, ['at', 'row']) || !coordinate(change.at) || manual14ChunkKey(change.at) !== key)
        throw TypeError('Expanded Manual 1/4 edit is outside its exact page');
      const row = change.row === null ? null : shapeRow(change.row);
      if(row?.variant===INSET_STONE_BEARING)throw Error('Inset masonry is not a free-form edit');
      if (row && order(row.at, change.at) !== 0) throw TypeError('Expanded Manual 1/4 edit moved a saved row');
      return { at: [...change.at], row };
    }).sort((a, b) => order(a.at, b.at));
    if (rows.some((row, i) => i && order(row.at, rows[i - 1].at) === 0))
      throw TypeError('Duplicate expanded Manual 1/4 edit');
    return { key, changes: rows };
  }).sort((a, b) => orderText(a.key, b.key));
  if (result.some((page, i) => i && page.key === result[i - 1].key))
    throw TypeError('Duplicate expanded Manual 1/4 page');
  return result;
}

function compactPage({ key, changes }) {
  return { key, changes: changes.map(({ at, row }) => row === null ? at :
    [...at, row.numericId, row.orientation, row.variant ?? null, ...(row.supportAt ?? [])]) };
}

function expandCompactPages(pages) {
  if (!Array.isArray(pages) || pages.length > MANUAL14_EXPANDED_MAX_ROWS)
    throw RangeError('Expanded Manual 1/4 compact page directory budget exceeded');
  let count = 0;
  return pages.map(page => {
    if (!exact(page, ['key', 'changes']) || !Array.isArray(page.changes) || !page.changes.length ||
        page.changes.length > MANUAL14_EXPANDED_MAX_PAGE_ROWS)
      throw TypeError('Invalid expanded Manual 1/4 compact page');
    count += page.changes.length;
    if (count > MANUAL14_EXPANDED_MAX_ROWS) throw RangeError('Expanded Manual 1/4 edit budget exceeded');
    return { key: page.key, changes: page.changes.map(cell => {
      if (!Array.isArray(cell) || ![3, 6, 9].includes(cell.length))
        throw TypeError('Invalid expanded Manual 1/4 compact cell');
      const at = cell.slice(0, 3);
      if (cell.length === 3) return { at, row: null };
      const [, , , numericId, orientation, variant] = cell;
      const asset = byNumericId.get(numericId)?.symbol;
      const row = { asset, numericId, at, orientation, ...(variant !== null && { variant }),
        ...(cell.length === 9 && { supportAt: cell.slice(6) }) };
      return { at, row };
    }) };
  });
}

function boundedJSONList(items, toWire, maxLength) {
  if (maxLength < 2) return null;
  const parts = [];
  let length = 2;
  for (const item of items) {
    const part = JSON.stringify(toWire(item));
    length += part.length + Number(parts.length > 0);
    if (length > maxLength) return null;
    parts.push(part);
  }
  return '[' + parts.join(',') + ']';
}

function encodeBoundedPacket(header, sourceText, pages, toWire) {
  const start = JSON.stringify(header).slice(0, -1) + ',"sources":' + sourceText + ',"pages":';
  const pageText = boundedJSONList(pages, toWire, MANUAL14_EXPANDED_MAX_RECORD - packetEnvelopeLength - start.length - 1);
  if (pageText === null) return null;
  const body = start + pageText + '}';
  return '{"state":' + body + ',"checksum":"' + saveFingerprint(body) + '"}';
}

export function encodeManual14ExpandedDocument(scope, revision, { sources, pages }) {
  if (!integer(revision) || revision < 0 || !Array.isArray(sources) || sources.length > MANUAL14_EXPANDED_MAX_ROWS)
    throw TypeError('Invalid expanded Manual 1/4 revision or source directory');
  const sourceRows = sources.map(normalizeSource).sort((a, b) => order(a.origin, b.origin) ||
    orderText(a.canonicalId, b.canonicalId) || a.turns - b.turns || orderText(a.sourceVersion, b.sourceVersion));
  if (sourceRows.length > 1 && sourceRows.reduce((sum, row) => sum + row.count, 0) > MANUAL14_EXPANDED_MAX_ROWS)
    throw RangeError('Expanded Manual 1/4 source directory row budget exceeded');
  const header = { format: MANUAL14_EXPANDED_FORMAT, ...manual14ExpandedScope(scope), revision };
  const normalized = normalizePages(pages);
  const sourceText = boundedJSONList(sourceRows, row => row, MANUAL14_EXPANDED_MAX_RECORD);
  if (sourceText === null) throw RangeError('Expanded Manual 1/4 record exceeds its ASCII save budget');
  // Keep the established v2 image whenever it fits, including for existing edits.
  const raw = encodeBoundedPacket(header, sourceText, normalized, page => page) ??
    encodeBoundedPacket({ ...header, pageEncoding: compactPageEncoding }, sourceText, normalized, compactPage);
  if (!recordText(raw)) throw RangeError('Expanded Manual 1/4 record exceeds its ASCII save budget');
  return raw;
}

export function decodeManual14ExpandedDocument(raw, scope) {
  if (!recordText(raw)) throw Error('Missing, damaged or oversized expanded Manual 1/4 image');
  const packet = JSON.parse(raw), wire = packet?.state;
  const packed = wire?.pageEncoding === compactPageEncoding;
  if (!exact(packet, ['state', 'checksum']) || !exact(wire, packed ? [...documentFields, 'pageEncoding'] : documentFields) ||
      wire.format !== MANUAL14_EXPANDED_FORMAT || wire.seed !== scope.seed || wire.generator !== scope.generator)
    throw Error('Foreign or corrupt expanded Manual 1/4 image');
  const state = packed ? { format: wire.format, seed: wire.seed, generator: wire.generator, revision: wire.revision,
    sources: wire.sources, pages: expandCompactPages(wire.pages) } : wire;
  if (encodeManual14ExpandedDocument(scope, state.revision, state) !== raw)
    throw Error('Foreign or corrupt expanded Manual 1/4 image');
  return state;
}

/** Convert verified v1 row meaning into section pages while retaining the source bytes for the caller. */
export function prepareManual14LegacyPages(raw, scope) {
  if (raw === null) return [];
  if (!recordText(raw)) throw Error('Damaged Manual 1/4 legacy image');
  const doc = JSON.parse(raw);
  if (!exact(doc, ['format', 'seed', 'entries']) || doc.format !== MANUAL14_FORMAT || doc.seed !== scope.seed ||
      !Array.isArray(doc.entries) || doc.entries.length > MANUAL14_MAX_CELLS)
    throw Error('Foreign or oversized Manual 1/4 legacy image');
  const pages = new Map();
  for (const row of normalizeRows(doc.entries)) {
    const key = manual14ChunkKey(row.at);
    if (!pages.has(key)) pages.set(key, { key, changes: [] });
    pages.get(key).changes.push({ at: row.at, row });
  }
  return [...pages.values()];
}

/** Authenticate all row descriptors before publishing any section or cell reader. */
export async function verifyManual14ExpandedDocument(raw, scope, resolveSource) {
  const state = decodeManual14ExpandedDocument(raw, scope);
  const sourceRows = new Map();
  for (const source of state.sources) {
    if (typeof resolveSource !== 'function') throw Error('Expanded Manual 1/4 source resolver is unavailable');
    const resolved = await resolveSource(Object.freeze({ ...source, origin: Object.freeze(source.origin) }));
    const recipe = resolved?.recipeBytes;
    const length = recipe?.byteLength ?? recipe?.length;
    if (!integer(length) || length < 1 || length > MANUAL14_EXPANDED_MAX_RECORD ||
        await digest(recipe) !== source.recipeSha256)
      throw Error('Original Manual 1/4 recipe fingerprint differs');
    const exactRows = normalizeRows(resolved.rows, source);
    if (exactRows.length !== source.count || await digest(JSON.stringify(exactRows)) !== source.rowsSha256)
      throw Error('Original Manual 1/4 expanded rows differ');
    const limit=miningLimit(source);
    if(limit){
      const local=a=>a?a.map((v,i)=>v-source.origin[i]):null;
      const geometry=exactRows.map(r=>[local(r.at),r.asset,r.numericId,r.orientation,r.variant??null,local(r.supportAt)]);
      if(await digest(JSON.stringify(geometry))!==limit.sha)throw Error('Changed exact mining geometry');
    }
    for (const row of exactRows) {
      const key = row.at.join(',');
      if (sourceRows.has(key)) throw Error('Original Manual 1/4 source placements overlap');
      sourceRows.set(key, row);
    }
  }
  return sectionView(raw, state, sourceRows);
}

function sectionView(raw, state, sourceRows) {
  const rows = new Map(sourceRows);
  const insetProtected=new Set();for(const row of sourceRows.values())if(row.variant===INSET_STONE_BEARING)for(const y of [-1,0,1])insetProtected.add([row.at[0],row.at[1]+y,row.at[2]].join(','));
  for (const page of state.pages) for (const { at, row } of page.changes) {
    const key = at.join(',');
    if(state.sources.some(s=>sourceLocalProtect(s,at,sourceRows)))throw Error('Original source-local window and backing protected');
    if(insetProtected.has(key))throw Error('Original inset masonry support column is protected');
    if (row === null) {
      if (!rows.delete(key)) throw Error('Expanded Manual 1/4 tombstone has no original row');
    } else rows.set(key, row);
  }
  // Above the ordinary ceiling, only source cells (including in-place edits)
  // may remain. Tombstones never buy extra construction slots.
  if (rows.size > MANUAL14_EXPANDED_MAX_ROWS &&
      (sourceRows.size <= MANUAL14_EXPANDED_MAX_ROWS || state.pages.some(page =>
        page.changes.some(({ at }) => !sourceRows.has(at.join(','))))))
    throw RangeError('Expanded Manual 1/4 logical row budget exceeded');
  const groups = new Map();
  for (const row of rows.values()) {
    const key = manual14ChunkKey(row.at);
    if (!groups.has(key)) groups.set(key, []);
    const page = groups.get(key);
    if (page.length === MANUAL14_EXPANDED_MAX_PAGE_ROWS)
      throw RangeError('Expanded Manual 1/4 page row budget exceeded');
    page.push(row);
  }
  for (const page of groups.values()) Object.freeze(page.sort((a, b) => order(a.at, b.at)));
  return markSourceLocalView(Object.freeze({ raw, revision: state.revision, count: rows.size,
    get sources() { return structuredClone(state.sources); },
    get pages() { return structuredClone(state.pages); },
    prepareEdits(pages) {
      const next = encodeManual14ExpandedDocument(state, state.revision + 1, { sources: state.sources, pages });
      return sectionView(next, decodeManual14ExpandedDocument(next, state), sourceRows);
    },
    get directory() {
      return new Map([...groups].sort(([a], [b]) => orderText(a, b))
        .map(([key, page]) => [key, Object.freeze({ count: page.length })]));
    },
    readRows: key => groups.get(sectionKey(key)) ?? empty,
    readRow: at => {
      if (!coordinate(at)) throw TypeError('Invalid expanded Manual 1/4 cell lookup');
      return rows.get(at.join(',')) ?? null;
    },
    readSourceRow: at => {
      if (!coordinate(at)) throw TypeError('Invalid expanded Manual 1/4 source cell lookup');
      return sourceRows.get(at.join(',')) ?? null;
    },
  }));
}
