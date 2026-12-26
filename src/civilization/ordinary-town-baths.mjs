import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { originalCliffstepBath } from './original-cliffstep-bath.mjs';
import { originalFrostspireBath, originalRimevaultBath } from './original-frostspire-bath.mjs';
import { originalMossbasinBath } from './original-forest-bathhouses.mjs';

// Exact Snow, Mountain and Enchanted Forest originals whose stock attendant binding opens in an ordinary Town.
// Temperate Town baths and Elderwillow keep their own canonical receivers; Village baths are never read here.
export const originalRegionalTownBaths = Object.freeze({
  snow: Object.freeze([originalFrostspireBath, originalRimevaultBath]),
  mountain: Object.freeze([originalCliffstepBath]),
  'enchanted-forest': Object.freeze([originalMossbasinBath]),
});

const exactPlotFor = (plots, row) => {
  const matches = plots.filter(plot => plot?.canonicalId === row.canonicalId);
  const [plot] = matches;
  return matches.length === 1 && plot.sourceVersion === row.sourceVersion && plot.turns === row.turns ? plot : null;
};

// One exact placed plot per row, at the row's own turn, in a single-biome Town, and a same-version catalog row admitting it to Towns.
export function admittedRegionalTownBaths(plots, catalog, biome) {
  const rows = Object.hasOwn(originalRegionalTownBaths, biome) ? originalRegionalTownBaths[biome] : null;
  if (!rows || !Array.isArray(plots) || !plots.length || plots.some(plot => plot?.canonicalId?.split(':')[2] !== biome)) return [];
  return rows.filter(row => {
    const entry = exactPlotFor(plots, row) ? catalog?.get?.(row.canonicalId) : null;
    return entry?.canonicalId === row.canonicalId && entry.sourceVersion === row.sourceVersion &&
      entry.category === 'bathhouse' && entry.biome === biome && entry.settlements?.includes('town') &&
      entry.placement?.canonicalId === row.canonicalId && entry.placement.sourceVersion === row.sourceVersion &&
      entry.placement.orientations?.includes(row.turns);
  });
}

export const mayHoldRegionalTownBath = (plots, biome) => Array.isArray(plots) && Object.hasOwn(originalRegionalTownBaths, biome) &&
  plots.some(plot => originalRegionalTownBaths[biome].some(row => row.canonicalId === plot?.canonicalId));

// The shared Village workplace owner registers, saves and restores the attendant exactly as for a Village bath.
export async function openRegionalTownBaths(ports, receipts, plots, catalog, biome, { workplaces = openVillageWorkplaces } = {}) {
  const rows = admittedRegionalTownBaths(plots, catalog, biome);
  if (!rows.length) return [];
  const opened = await workplaces(ports, receipts, { biome, contracts: rows }).catch(() => []);
  return opened.filter(workplace => workplace?.occupation === 'bath-attendant' && rows.some(row => row.canonicalId === workplace.canonicalId));
}

// Adds the attendants to whatever the Town already opened. The warm room is read only while trade is open and an attendant stands at the bath.
export function withRegionalTownBaths(settlement, baths, { site, isCurrent, canTrade }) {
  if (!baths.length) return settlement;
  const prior = settlement?.readWarmRoom;
  const descriptors = settlement ? Object.getOwnPropertyDescriptors(settlement) : { isTradeAvailable: { enumerable: true, value: () => false } };
  return Object.freeze(Object.defineProperties({}, { ...descriptors,
    site: { enumerable: true, value: site }, isCurrent: { enumerable: true, value: isCurrent },
    citizens: { enumerable: true, value: Object.freeze([...(settlement?.citizens ?? []), ...baths.map(bath => bath.citizen)]) },
    readWarmRoom: { enumerable: true, value: () => prior?.() ?? (canTrade?.() === true ? baths.reduce((visit, bath) => visit ?? bath.observe?.() ?? null, null) : null) },
  }));
}
