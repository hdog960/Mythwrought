import { worldSeedFromText } from '../seeds.mjs';
import { settlementClassAtRegion } from './site-discovery.mjs';
import { saffroncupOriginal } from './saffroncup-town-identity.mjs';

const sizes = ['small', 'medium', 'large'];
const policies = {
  village: { min: 6, max: 8, weights: [80, 20, 0], minimumResidents: 8 },
  town: { min: 12, max: 16, weights: [15, 70, 15], minimumResidents: 16 },
  city: { min: 20, max: 30, weights: [0, 60, 40], minimumResidents: 32 },
};
const craft = ['armorer', 'blacksmith', 'carpenter', 'lumberyard', 'mill', 'mining-workshop', 'stonemason'];
const requiredFunctions = {
  village: {
    housing: ['house'],
    agriculture: ['farm-barn', 'greenhouse'],
    'rural-production': ['bakery', 'butcher', 'carpenter', 'fishing-lodge', 'mill', 'stable'],
    'local-service': ['bathhouse', 'general-store', 'inn', 'market-square', 'tavern'],
  },
  town: {
    housing: ['house'],
    market: ['market-square'],
    lodging: ['inn', 'tavern'],
    craft,
    'specialized-trade': ['bakery', 'bookshop', 'butcher', 'jeweler', 'potion-shop', 'tailor'],
  },
  city: {
    housing: ['house'],
    market: ['market-square'],
    industry: craft,
    civic: ['castle-palace', 'civic-hall', 'embassy'],
    education: ['arcane-academy', 'grand-archive', 'library', 'magical-research-institute', 'observatory', 'schoolhouse'],
    religion: ['temple'],
  },
};
const sourceVersion = /^[a-f0-9]{64}$/;
const siteId = /^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/;
const roll = (site, slot, purpose, limit) => (worldSeedFromText(site + ':' + slot + ':' + purpose) >>> 0) % limit;

export function originalSettlementBuildingCount(site) {
  const policy = site && Object.hasOwn(policies, site.classification) ? policies[site.classification] : null;
  const parts = siteId.exec(site?.id ?? '');
  if (!policy || !parts) return;
  const [seed, rx, rz] = parts.slice(1).map(Number);
  if (seed !== (seed | 0) || Math.max(Math.abs(rx), Math.abs(rz)) > 1000000 ||
      site.id !== 'civ:surface-v1:' + [seed, rx, rz].join(':') ||
      settlementClassAtRegion(seed, rx, rz) !== site.classification) return;
  return policy.min + roll(site.id, 0, 'count', policy.max - policy.min + 1);
}

function weightedSize(weights, value) {
  for (const size of sizes) {
    value -= weights.get(size) ?? 0;
    if (value < 0) return size;
  }
  return null;
}

export function representedSettlementFunctions(classification, categories) {
  const present = new Set(categories);
  const functions = Object.hasOwn(requiredFunctions, classification) ? requiredFunctions[classification] : {};
  return Object.keys(functions).filter(role => functions[role].some(category => present.has(category)));
}

export function isSettlementSizeEligible(classification, size) {
  return Object.hasOwn(policies, classification) && policies[classification].weights[sizes.indexOf(size)] > 0;
}

function isCatalogEntryEligible(entry, catalog, biome, classification) {
  return catalog.get(entry.canonicalId) === entry && entry.biome === biome && entry.settlements?.includes(classification) &&
    isSettlementSizeEligible(classification, entry.size) && sourceVersion.test(entry.sourceVersion ?? '') &&
    entry.placement?.canonicalId === entry.canonicalId && entry.placement.sourceVersion === entry.sourceVersion;
}

function satisfiesRole(classification, role, categories, entry) {
  // The authored Saffroncup tavern has staffed commerce and no guest rooms.
  return categories.includes(entry?.category) && !(classification === 'town' && role === 'lodging' &&
    entry.canonicalId === saffroncupOriginal.canonicalId);
}

function uniqueBuildingCapacity(entries) {
  return entries.filter(entry => entry.category === 'house').length +
    new Set(entries.filter(entry => entry.category !== 'house').map(entry => entry.category)).size;
}

/** Screen every seeded class size using verified metadata before loading geometry or surveying terrain. */
export function inspectSettlementCatalogCapacity({ catalog, biome, classification, residentCapacity, allowsNewAlphaBuilding = () => true }) {
  const policy = Object.hasOwn(policies, classification) ? policies[classification] : null;
  if (!policy || typeof catalog?.query !== 'function' || typeof catalog.get !== 'function' || typeof residentCapacity !== 'function')
    throw new TypeError('Expected a production catalog, biome and settlement class');
  const entries = catalog.query({ biome, settlement: classification }).filter(entry =>
    isCatalogEntryEligible(entry, catalog, biome, classification) && allowsNewAlphaBuilding(entry));
  const capacity = uniqueBuildingCapacity(entries);
  const functions = requiredFunctions[classification];
  const roles = Object.keys(functions);
  const missingRoles = roles.filter(role => !entries.some(entry => satisfiesRole(classification, role, functions[role], entry)));
  const workingSlots = roles.filter(role => role !== 'housing').length;
  const beds = entries.filter(entry => entry.category === 'house').map(entry => residentCapacity(entry) ?? 0);
  if (beds.some(count => !Number.isSafeInteger(count) || count < 0 || count > 64))
    throw new Error('The production catalog has invalid resident capacity');
  beds.sort((first, second) => second - first);
  const byCount = Array.from({ length: policy.max - policy.min + 1 }, (_, offset) => {
    const count = policy.min + offset;
    const possibleBeds = beds.slice(0, Math.max(0, count - workingSlots)).reduce((total, next) => total + next, 0);
    const state = missingRoles.length ? 'insufficient-settlement-functions' :
      capacity < count ? 'insufficient-eligible-buildings' :
      possibleBeds < policy.minimumResidents ? 'insufficient-settlement-housing' : 'ready-for-terrain-survey';
    return { count, possibleBeds, state };
  });
  return { biome, classification, originalSizes: [policy.min, policy.max], minimumResidents: policy.minimumResidents,
    qualifiedVersions: entries.length, uniqueBuildingCapacity: capacity, missingRoles, byCount };
}

/** Offer the original catalog's admitted building metadata for a surveyed site.
 * The host supplies observed geography. Only the catalog can plan a physical fit. */
export function openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible, requireFunctionalComposition = false,
  preserveBuildingCount = false, residentCapacity, populationBeforeInfill = false } = {}) {
  const selectedCount = originalSettlementBuildingCount(site);
  if (selectedCount === undefined || typeof site.biome !== 'string' ||
      typeof catalog?.query !== 'function' || typeof catalog.get !== 'function' ||
      typeof catalog.planPlacement !== 'function' || typeof isGeographicallyEligible !== 'function' ||
      residentCapacity !== undefined && typeof residentCapacity !== 'function') {
    return { ok: false, state: 'invalid-settlement-offer' };
  }
  const { id, biome, classification } = site;
  const policy = policies[classification];
  const weights = new Map(sizes.map((size, index) => [size, policy.weights[index]]));
  const isEligible = entry => isCatalogEntryEligible(entry, catalog, biome, classification) &&
    isGeographicallyEligible(entry, site) === true;
  const entries = catalog.query({ biome, settlement: classification }).filter(isEligible);
  const admitted = new Map(entries.map(entry => [entry.canonicalId, entry]));
  const groups = new Map(sizes.map(size => [size, entries.filter(entry => entry.size === size)
    .sort((a, b) => a.canonicalId.localeCompare(b.canonicalId, 'en'))]));
  const capacity = uniqueBuildingCapacity(entries);
  if (capacity < policy.min || preserveBuildingCount && capacity < selectedCount)
    return { ok: false, state: 'insufficient-eligible-buildings', eligible: capacity, minimum: policy.min,
      ...(preserveBuildingCount ? { selectedCount } : {}) };

  const functions = requireFunctionalComposition ? requiredFunctions[classification] : {};
  function unrepresented(availableEntries) {
    return Object.keys(functions).filter(role =>
      !availableEntries.some(entry => satisfiesRole(classification, role, functions[role], entry)));
  }
  const missing = unrepresented(entries);
  if (missing.length) return { ok: false, state: 'insufficient-settlement-functions', missing };
  const missingFunctions = selected => unrepresented(selected.map(key => admitted.get(key)));

  const count = Math.min(capacity, selectedCount);
  const housing = new Map(residentCapacity ? entries.filter(entry => entry.category === 'house').map(entry =>
    [entry.canonicalId, residentCapacity(entry) ?? 0]) : []);
  if ([...housing.values()].some(beds => !Number.isSafeInteger(beds) || beds < 0 || beds > 64))
    return { ok: false, state: 'invalid-resident-capacity' };
  const capacityOrder = [...housing].sort((first, second) => second[1] - first[1]);
  const placedHousing = selected => selected.reduce((total, key) => total + (housing.get(key) ?? 0), 0);
  function possibleHousing(selected) {
    const reserved = missingFunctions(selected).filter(role => role !== 'housing').length;
    const availableSlots = Math.max(0, count - selected.length - reserved);
    const future = capacityOrder.filter(([key]) => !selected.includes(key)).slice(0, availableSlots);
    return placedHousing(selected) + future.reduce((total, [, beds]) => total + beds, 0);
  }
  if (residentCapacity) {
    const availableBeds = possibleHousing([]);
    if (availableBeds < policy.minimumResidents)
      return { ok: false, state: 'insufficient-settlement-housing', beds: availableBeds,
        minimumResidents: policy.minimumResidents, selectedCount: count };
  }
  const preferredSize = slot => weightedSize(weights, roll(id, slot, 'size', 100));

  function candidates(slot, placed, limit = Infinity) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= count || !Array.isArray(placed) || placed.length !== slot ||
        new Set(placed).size !== placed.length || !placed.every(key => admitted.has(key)) ||
        limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 1)) return [];
    const used = new Set(placed);
    const placedTypes = placed.map(key => admitted.get(key).category).filter(type => type !== 'house');
    const usedTypes = new Set(placedTypes);
    if (usedTypes.size !== placedTypes.length) return [];
    const nextRole = missingFunctions(placed)[0];
    const required = functions[nextRole] ?? (populationBeforeInfill && placedHousing(placed) < policy.minimumResidents ? functions.housing : null);
    const available = new Map(sizes.map(size => [size, groups.get(size).filter(entry =>
      !used.has(entry.canonicalId) && !usedTypes.has(entry.category) && (!required || satisfiesRole(classification, nextRole, required, entry)) &&
      (!residentCapacity || possibleHousing([...placed, entry.canonicalId]) >= policy.minimumResidents))]));
    const availableSizes = sizes.filter(size => available.get(size).length);
    if (!availableSizes.length) return [];
    const preferred = preferredSize(slot);
    const fallbackWeights = new Map(availableSizes.map(size => [size, weights.get(size)]));
    const total = availableSizes.reduce((sum, size) => sum + weights.get(size), 0);
    const first = availableSizes.includes(preferred) ? preferred :
      weightedSize(fallbackWeights, roll(id, slot, 'available-size', total));
    const order = [first, ...availableSizes.filter(size => size !== first)];
    const considered = order.slice(0, limit);
    const starts = new Map(order.map(size => [size, roll(id, slot, size, available.get(size).length)]));
    let remaining = limit;
    const choices = considered.flatMap((size, index) => {
      const bucket = available.get(size);
      // Preserve the preferred size's first choices while keeping at least
      // one attempt for each later eligible size when the budget permits it.
      const attempts = Math.min(bucket.length, remaining - (considered.length - index - 1));
      remaining -= attempts;
      return Array.from({ length: attempts }, (_, offset) => bucket[(starts.get(size) + offset) % bucket.length]);
    });
    if (!required || choices.length < 2 || limit === Infinity) return choices;

    // Several categories may satisfy a required role. Give each a chance
    // to fit before spending the entire limit on variants of one category.
    const represented = new Set(choices.map(entry => entry.category));
    const missingCategories = new Set(order.flatMap(size => available.get(size)
      .map(entry => entry.category)).filter(category => !represented.has(category)));
    for (const size of order) {
      if (!missingCategories.size) break;
      const bucket = available.get(size), start = starts.get(size);
      for (let offset = 0; offset < bucket.length && missingCategories.size; offset++) {
        const candidate = bucket[(start + offset) % bucket.length];
        if (!missingCategories.has(candidate.category)) continue;
        const replacement = choices.findLastIndex((entry, index) =>
          choices.findIndex(other => other.category === entry.category) < index &&
          (entry.size === size || choices.some((other, otherIndex) => otherIndex !== index && other.size === entry.size)));
        if (replacement < 0) continue;
        choices[replacement] = candidate;
        missingCategories.delete(candidate.category);
      }
    }
    return choices;
  }

  function plan(candidate, { origin, turns } = {}, terrain) {
    if (!candidate || admitted.get(candidate.canonicalId) !== candidate || !isEligible(candidate)) return null;
    return catalog.planPlacement(candidate.canonicalId,
      { settlement: classification, version: candidate.sourceVersion, origin, turns }, terrain);
  }

  return Object.freeze({ ok: true, count, minimum: policy.min, preferredSize, candidates, plan,
    ...(requireFunctionalComposition ? { missingFunctions } : {}),
    ...(residentCapacity ? { placedHousing, minimumResidents: policy.minimumResidents } : {}) });
}
