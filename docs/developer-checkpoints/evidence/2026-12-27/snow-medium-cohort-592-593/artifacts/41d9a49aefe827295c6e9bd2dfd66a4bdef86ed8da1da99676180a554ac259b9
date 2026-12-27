import { isNavigationLandmarkId } from '../navigation00/navigation-observed-landmarks.mjs';
import { worldSeedFromText } from '../seeds.mjs';
import { representedSettlementFunctions } from './settlement-catalog-offer.mjs';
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

function settlementCoordinates(id) {
  const matches = typeof id === 'string' && surfaceId.exec(id);
  if (!matches) return null;
  const [seed, regionX, regionZ] = matches.slice(1).map(Number);
  return seed === (seed | 0) && Math.max(Math.abs(regionX), Math.abs(regionZ)) <= 1_000_000 &&
    id === 'civ:surface-v1:' + [seed, regionX, regionZ].join(':') ? [seed, regionX, regionZ] : null;
}

export function settlementClassForSite(site) {
  const coordinates = settlementCoordinates(site);
  return coordinates ? settlementClassAtRegion(...coordinates) : null;
}

/** Map records already live within a world seed. Encode the region in its landmark identifier grammar. */
export function settlementLandmarkId(site, service = '') {
  const coordinates = settlementCoordinates(site);
  if (!coordinates || typeof service !== 'string' || /[^a-z0-9-]/.test(service)) return null;
  const [, x, z] = coordinates;
  const marker = 'civ_' + x.toString(36) + '_' + z.toString(36);
  const id = service ? marker + '_' + service : marker;
  return isNavigationLandmarkId(id) ? id : null;
}

function namePart(id, purpose, parts) {
  return parts[(worldSeedFromText(id + ':name-v1:' + purpose) >>> 0) % parts.length];
}

/** Derive a display identity from the source site without creating another saved owner. */
export function describeProceduralSettlement(site, survey) {
  const { id, biome, classification } = site ?? {};
  if (!Object.hasOwn(regionalNames, biome) || !Object.hasOwn(settlementNames, classification) ||
      settlementClassForSite(id) !== classification) return null;

  const names = regionalNames[biome];
  const prefix = namePart(id, 'region', names);
  const endings = settlementNames[classification].filter(ending => ending !== prefix.toLowerCase());
  const ending = namePart(id, 'class', endings);
  const identity = { id, biome, classification, name: prefix + ending };
  if (!survey?.ok || survey.site?.id !== id) return Object.freeze(identity);

  const { plots, links, oasisAccess } = survey;
  const landmarks = plots.filter(({ entry }) => entry.category !== 'house').map(({ entry, candidate }) =>
    Object.freeze({ canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion, category: entry.category,
      origin: Object.freeze([...candidate.plan.origin]),
      roadAccess: Object.freeze([...candidate.approaches[0].at(-1)]) }));
  const functions = representedSettlementFunctions(classification, plots.map(({ entry }) => entry.category));
  const environment = Object.freeze({
    groundRange: Object.freeze([site.minY, site.maxY]),
    surfaceMaterials: Object.freeze([...site.surfaceMaterials]),
    waterSamples: site.waterSamples,
    ...(oasisAccess ? { oasis: Object.freeze({
      center: Object.freeze([...oasisAccess.center]), shore: Object.freeze([...oasisAccess.shore]),
      sourceCells: oasisAccess.sourceCells,
    }) } : {}),
  });
  return Object.freeze({ ...identity, layout: Object.freeze({
    buildings: plots.length, links: links.length, functions: Object.freeze(functions),
    landmarks: Object.freeze(landmarks), environment,
  }) });
}
