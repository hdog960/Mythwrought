import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR } from '../environment-ground.mjs';

export const buttonMushroomScene = 'scene48:button-mushroom';
export const buttonMushroomItem = 'artifice:material:button-mushroom';
export const buttonMushroomGeneration = 'alpha-button-mushroom-forage-v1';

// These original streamed placements have natural support and a clear native
// player ray. Signed positions scope the private Alpha admission.
const signed = new Map([
  [180, [[[-10, 8, -21], 3], [[29, 7, -27], 3], [[38, 8, 5], 1], [[19, 7, -38], 1]]],
  [-743, [[[21, 9, 3], 0], [[-37, 6, -14], 1], [[-42, 6, 3], 0], [[-42, 8, 59], 3]]],
].map(([seed, rows]) => [seed, Object.freeze(rows.map(([cell, variant]) => Object.freeze({
  cell: Object.freeze(cell),
  instanceKey: `nb1:${encodeURIComponent(buttonMushroomScene)}:${seed}:${cell.join(',')}:${variant}`,
  id: `harvest:button-mushroom:${seed}:${cell.join(':')}:${variant}`,
})))]));

export function buttonMushroomSites(world) {
  return world.base?.generationProfile?.generator === WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR ?
    signed.get(world.seed) ?? null : null;
}
