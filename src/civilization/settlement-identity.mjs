import { worldSeedFromText } from '../seeds.mjs';
import { settlementClassAtRegion } from './site-discovery.mjs';

const regionalNames = {
  temperate: ['Alder', 'Brook', 'Clover', 'Hazel', 'Meadow', 'Oak', 'Willow', 'Yarrow'],
  desert: ['Amber', 'Copper', 'Dune', 'Ochre', 'Saffron', 'Salt', 'Sun', 'Umber'],
  snow: ['Birch', 'Frost', 'Glaze', 'Hoar', 'Ice', 'Pine', 'Rime', 'Winter'],
  'enchanted-forest': ['Elder', 'Fern', 'Glimmer', 'Lark', 'Moon', 'Moss', 'Pear', 'Rowan'],
  mountain: ['Crag', 'Flint', 'Granite', 'High', 'Scree', 'Shale', 'Slate', 'Stone'],
};
const settlementNames = {
  village: ['acre', 'brook', 'field', 'fold', 'grove', 'hollow', 'stead', 'wick'],
  town: ['bridge', 'cross', 'ford', 'market', 'reach', 'span', 'way', 'well'],
  city: ['borough', 'crown', 'gate', 'hall', 'hold', 'keep', 'ward', 'watch'],
};
const surfaceId = /^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/;

function namePart(id, purpose, parts) {
  return parts[(worldSeedFromText(id + ':name-v1:' + purpose) >>> 0) % parts.length];
}

/** Derive a display identity from the source site without creating another saved owner. */
export function describeProceduralSettlement(site) {
  const { id, biome, classification } = site ?? {};
  const parts = typeof id === 'string' && surfaceId.exec(id);
  if (!parts || !Object.hasOwn(regionalNames, biome) || !Object.hasOwn(settlementNames, classification)) return null;
  const [seed, regionX, regionZ] = parts.slice(1).map(Number);
  if (seed !== (seed | 0) || Math.max(Math.abs(regionX), Math.abs(regionZ)) > 1_000_000 ||
      id !== 'civ:surface-v1:' + [seed, regionX, regionZ].join(':') ||
      settlementClassAtRegion(seed, regionX, regionZ) !== classification) return null;

  const names = regionalNames[biome];
  const prefix = namePart(id, 'region', names);
  const endings = settlementNames[classification].filter(ending => ending !== prefix.toLowerCase());
  const ending = namePart(id, 'class', endings);
  return Object.freeze({ id, biome, classification, name: prefix + ending });
}
