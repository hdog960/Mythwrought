import {MODE} from './session.mjs';

export const GAME_MODES = Object.freeze([
  Object.freeze({id:'freeplay', label:'Freeplay'}),
  Object.freeze({id:'rpg', label:'RPG'}),
  Object.freeze({id:MODE, label:'Duplicative RPG'})
]);

// Candidate Create World adapter. Existing world saves are not rewritten by
// resolving their mode. A new save must carry an explicit selected mode.
export function resolveGameMode(value, {historical = false} = {}) {
  if (historical && (value === undefined || value === 'survival')) return 'rpg';
  if (historical && value === 'creative') return 'freeplay';
  if (!GAME_MODES.some(({id}) => id === value)) throw new Error('Unknown world mode');
  return value;
}
