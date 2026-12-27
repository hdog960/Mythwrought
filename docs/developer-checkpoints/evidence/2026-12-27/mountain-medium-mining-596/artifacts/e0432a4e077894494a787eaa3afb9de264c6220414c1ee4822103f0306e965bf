import { worldSlotKey } from '../seeds.mjs';

export const DUPLICATIVE_RPG_MODE = 'duplicative-rpg';

export const GAME_MODES = Object.freeze([
  Object.freeze({id:'freeplay', label:'Freeplay'}),
  Object.freeze({id:'rpg', label:'RPG'}),
  Object.freeze({id:DUPLICATIVE_RPG_MODE, label:'Duplicative RPG'})
]);

// Candidate Create World adapter. Existing world saves are not rewritten by
// resolving their mode. A new save must carry an explicit selected mode.
export function resolveGameMode(value, {historical = false} = {}) {
  if (historical && (value === undefined || value === 'survival')) return 'rpg';
  if (historical && value === 'creative') return 'freeplay';
  if (!GAME_MODES.some(({id}) => id === value)) throw new Error('Unknown world mode');
  return value;
}

const modeKey = seed => worldSlotKey(seed) + '-mode-v1';

export function readWorldGameMode(storage, seed) {
  const bytes = storage.getItem(modeKey(seed));
  if (bytes === null) return resolveGameMode(undefined, { historical: true });
  const record = JSON.parse(bytes);
  if (record?.version !== 1 || record.seed !== seed || !Object.hasOwn(record, 'mode') ||
      Object.keys(record).length !== 3)
    throw new Error('Saved world mode is damaged');
  return resolveGameMode(record.mode, { historical: true });
}

export function persistWorldGameMode(storage, seed, mode) {
  const selected = resolveGameMode(mode);
  const key = modeKey(seed);
  if (storage.getItem(key) !== null) {
    if (readWorldGameMode(storage, seed) !== selected) throw new Error('Existing world uses a different mode');
    return selected;
  }
  const bytes = JSON.stringify({ version: 1, seed, mode: selected });
  storage.setItem(key, bytes);
  if (storage.getItem(key) !== bytes) throw new Error('World mode could not be verified');
  return selected;
}
