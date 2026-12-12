import { saveFingerprint } from '../persistence.mjs';

const settlementRules = {
  village: { min: 6, max: 8, weights: { small: 80, medium: 20 } },
  town: { min: 12, max: 16, weights: { small: 15, medium: 70, large: 15 } },
  city: { min: 20, max: 30, weights: { medium: 60, large: 40 } },
};

function rosterRoll(siteId, draw) {
  let n = parseInt(saveFingerprint(siteId + ':roster-v1:' + draw), 16);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 0x100000000;
}

/** Select the catalog owner's eligible exact versions for a settlement placement caller. */
export function planSettlementRoster(site, catalog) {
  const { id, classification, biome } = site;
  const rules = Object.hasOwn(settlementRules, classification) && settlementRules[classification];
  if (!rules || !/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(id) || typeof biome !== 'string')
    throw new TypeError('Expected a natural settlement site');

  let available = catalog.query({ biome, settlement: classification }).filter(entry =>
    entry.biome === biome && entry.settlements.includes(classification) && Object.hasOwn(rules.weights, entry.size))
    .sort((a, b) => a.canonicalId < b.canonicalId ? -1 : Number(a.canonicalId > b.canonicalId));
  const capacity = available.filter(({ category }) => category === 'house').length +
    new Set(available.filter(({ category }) => category !== 'house').map(({ category }) => category)).size;
  if (capacity < rules.min) return { ok: false, reason: 'insufficient-catalog', available: capacity, minimum: rules.min };

  const upper = Math.min(rules.max, capacity);
  const count = rules.min + Math.floor(rosterRoll(id, 0) * (upper - rules.min + 1));
  const roster = [];
  for (let index = 0; index < count; index++) {
    const buckets = Object.entries(rules.weights).map(([size, weight]) => ({
      weight, entries: available.filter(entry => entry.size === size),
    })).filter(bucket => bucket.entries.length > 0);
    let roll = rosterRoll(id, 2 * index + 1) * buckets.reduce((sum, { weight }) => sum + weight, 0);
    const { entries } = buckets.find(({ weight }) => (roll -= weight) < 0);
    const selected = entries[Math.floor(rosterRoll(id, 2 * index + 2) * entries.length)];
    const { canonicalId, sourceVersion, category, size } = selected;
    roster.push({ canonicalId, sourceVersion, category, size });
    available = available.filter(entry => entry.canonicalId !== canonicalId &&
      (category === 'house' || entry.category !== category));
  }
  return { ok: true, site: id, roster };
}
