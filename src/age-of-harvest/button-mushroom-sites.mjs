import { isAetherwildsRelicGenerator } from '../environment-ground.mjs';
import { findOriginalEnvironmentalGroundCover } from '../nonblock/staged-habitats.mjs';

export const buttonMushroomScene = 'scene48:button-mushroom';
export const buttonMushroomItem = 'artifice:material:button-mushroom';
export const buttonMushroomGeneration = 'alpha-button-mushroom-forage-v1';
export const buttonMushroomInstancePrefix = 'nb1:' + encodeURIComponent(buttonMushroomScene) + ':';

function siteIdentity(seed, cell, variant) {
  return Object.freeze({
    cell: Object.freeze(cell),
    instanceKey: buttonMushroomInstancePrefix + seed + ':' + cell.join(',') + ':' + variant,
    id: 'harvest:button-mushroom:' + seed + ':' + cell.join(':') + ':' + variant,
  });
}

export const hasButtonMushroomForaging = world => isAetherwildsRelicGenerator(world.base?.generationProfile?.generator);

export function readOriginalButtonMushroom(world, id) {
  const match = typeof id === 'string' && /^harvest:button-mushroom:(-?\d+):(-?\d+):(-?\d+):(-?\d+):([0-3])$/.exec(id);
  if (!match || !hasButtonMushroomForaging(world)) return null;
  const [seed, x, y, z, variant] = match.slice(1).map(Number);
  if (seed !== world.seed || seed !== world.base.seed) return null;
  const identity = siteIdentity(seed, [x, y, z], variant);
  if (identity.id !== id) return null;
  const placement = findOriginalEnvironmentalGroundCover(world.base, buttonMushroomScene, identity.cell);
  return placement?.variant === variant ? identity : null;
}
