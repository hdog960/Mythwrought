import { saveFingerprint } from './persistence.mjs';

// Lossless runs along Z in the native schema-1 edit ordering.
export const MAX_TERRAIN_RUN_ROWS = 300000;
const storagePrefix = 'mythwrought-terrain-runs-v1:';
const validSeed = seed => Number.isInteger(seed) && seed === (seed | 0);
const after = (row, previous) => !previous || row[0] > previous[0] || row[0] === previous[0] &&
  (row[1] > previous[1] || row[1] === previous[1] && row[2] > previous[2]);

export function packTerrainRuns(raw) {
  if (typeof raw !== 'string') return null;
  let snapshot;
  try { snapshot = JSON.parse(raw); }
  catch { return null; }
  if (snapshot?.schema !== 1 || !validSeed(snapshot.seed) || !Array.isArray(snapshot.edits) ||
      snapshot.edits.length > MAX_TERRAIN_RUN_ROWS || JSON.stringify({ schema: 1, seed: snapshot.seed, edits: snapshot.edits }) !== raw) return null;
  const runs = [];
  let previous;
  for (const row of snapshot.edits) {
    if (!Array.isArray(row) || row.length !== 4 || !row.every(Number.isSafeInteger) || row[3] < 0 ||
        !after(row, previous)) return null;
    const [x, y, z, id] = row;
    const last = runs.at(-1);
    if (last && last[0] === x && last[1] === y && last[3] === id && last[2] + (last[4] ?? 1) === z)
      last[4] = (last[4] ?? 1) + 1;
    else runs.push([...row]);
    previous = row;
  }
  return { seed: snapshot.seed, runs };
}

export function expandTerrainRuns(packed) {
  if (!packed || !validSeed(packed.seed) || !Array.isArray(packed.runs) || packed.runs.length > MAX_TERRAIN_RUN_ROWS ||
      Object.keys(packed).length !== 2) throw Error('Invalid compact terrain image');
  const edits = [];
  let previous;
  for (const row of packed.runs) {
    if (!Array.isArray(row) || ![4, 5].includes(row.length) || !row.every(Number.isSafeInteger) ||
        row[3] < 0 || !after(row, previous)) throw Error('Invalid compact terrain run');
    const [x, y, z, id, count = 1] = row;
    if (count < 1 || count + edits.length > MAX_TERRAIN_RUN_ROWS || !Number.isSafeInteger(z + count - 1))
      throw Error('Compact terrain exceeds the native edit limit');
    for (let i = 0; i < count; i++) edits.push([x, y, z + i, id]);
    previous = edits.at(-1);
  }
  return JSON.stringify({ schema: 1, seed: packed.seed, edits });
}

function journalHeader(record) {
  const { version, seed, checksum } = record ?? {};
  return version === 1 && validSeed(seed) && typeof checksum === 'string' && /^[0-9a-f]{8}$/.test(checksum)
    ? { version, seed, checksum } : null;
}

export function packTerrainStorage(raw) {
  if (typeof raw !== 'string' || raw.length < 1024 * 1024) return raw;
  let terrain = packTerrainRuns(raw);
  let journal = null;
  if (!terrain && raw.startsWith('{"version":1,"seed":')) {
    try {
      const record = JSON.parse(raw);
      journal = journalHeader(record);
      if (journal && JSON.stringify({ ...journal, raw: record.raw }) === raw) terrain = packTerrainRuns(record.raw);
    } catch { return raw; }
  }
  if (!terrain) return raw;
  const packed = storagePrefix + JSON.stringify({ terrain, journal, checksum: saveFingerprint(raw) });
  return packed.length < raw.length ? packed : raw;
}

export function expandTerrainStorage(value) {
  if (typeof value !== 'string' || !value.startsWith(storagePrefix)) return value;
  try {
    const { terrain, journal, checksum } = JSON.parse(value.slice(storagePrefix.length));
    const raw = expandTerrainRuns(terrain);
    let expanded = raw;
    if (journal !== null) {
      const header = journalHeader(journal);
      if (!header || header.seed !== terrain.seed) return value;
      expanded = JSON.stringify({ ...header, raw });
    }
    return saveFingerprint(expanded) === checksum ? expanded : value;
  } catch {
    // The normal save reader can still recover a verified journal or backup.
    return value;
  }
}
