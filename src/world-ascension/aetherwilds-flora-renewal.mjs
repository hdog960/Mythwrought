import { ACQUISITION16 } from '../aetherwilds/harvest-sixteen.mjs';
import { BOUNDS, DIMENSION } from '../aetherwilds/provider.mjs';
import { SKY_DAY_MS } from '../world-clock.mjs';
import { WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR } from '../environment-ground.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED, SURVEYED_AETHERWILDS_GATEWAY_SEED } from './aetherwilds-gateway.mjs';

const recordKeys = ['cell', 'plant', 'item', 'count', 'readyAt'];
const exact = (row, keys) => row && Object.keys(row).length === keys.length && keys.every(key => Object.hasOwn(row, key));
const sameCell = (candidate, cell) => Array.isArray(candidate) && candidate.length === 3 && Array.isArray(cell) && cell.length === 3 &&
  candidate.every((value, index) => value === cell[index]);
const safeTime = value => Number.isSafeInteger(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER - SKY_DAY_MS;

function renewal(field, sites, plant, observation, source, claim) {
  const { item } = ACQUISITION16.find(entry => entry.source === plant);
  const cellsBySeed = sites && Object.freeze(Object.fromEntries(Object.entries(sites)
    .map(([seed, cell]) => [seed, Object.freeze(cell)])));
  return Object.freeze({ field, cellsBySeed, plant, item, observation, source, claim });
}

export const AETHERWILDS_FLORA_RENEWALS = Object.freeze([
  renewal('willowCuttings', { 19: [-1932, 43, -1914], [GENERATED_AETHERWILDS_GATEWAY_SEED]: [260, 31, -538],
    [SURVEYED_AETHERWILDS_GATEWAY_SEED]: [310, 30, 1236] },
    'aw:silver-willow-leaves', 'cutting', 'aetherwilds:renewable-cutting', 'willow'),
  renewal('rosebellHarvests', null, 'aw:rosebell', 'regrowth', 'aetherwilds:renewable-harvest', 'rosebell'),
]);

export function aetherwildsFloraRenewal(seed, cell, material, generator) {
  return AETHERWILDS_FLORA_RENEWALS.find(entry => entry.plant === material &&
    (!entry.cellsBySeed || (seed !== SURVEYED_AETHERWILDS_GATEWAY_SEED ||
      generator === WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR) && sameCell(entry.cellsBySeed[seed], cell)));
}

export function aetherwildsRenewalRecords(saved) {
  return Array.isArray(saved) ? saved : saved ? [saved] : [];
}

export function createAetherwildsFloraRenewalOwner(site, actorId, seed, readTarget, readTime, renewal, { generator } = {}) {
  const { source, field, claim: claimPrefix } = renewal;
  let pending = null;
  const observe = () => {
    const sighting = readTarget();
    return sighting?.[renewal.observation] === true && aetherwildsFloraRenewal(seed, sighting.cell, sighting.plant, generator) === renewal ? sighting : null;
  };
  const key = (point, count) => site.id + ':' + claimPrefix + ':' + (renewal.cellsBySeed ? '' : point.join(':') + ':') + count;
  function validate(saved) {
    if (!saved || (renewal.cellsBySeed && Array.isArray(saved))) return false;
    const cells = new Set();
    return aetherwildsRenewalRecords(saved).every(record => {
      if (!exact(record, recordKeys) || !Array.isArray(record.cell) || record.cell.length !== 3 ||
          !record.cell.every(value => Number.isSafeInteger(value) && Math.abs(value) < 2 ** 30 - 1) ||
          record.cell[1] < BOUNDS.minY || record.cell[1] > BOUNDS.maxY ||
          aetherwildsFloraRenewal(seed, record.cell, record.plant, generator) !== renewal ||
          record.item !== renewal.item || !Number.isSafeInteger(record.count) || record.count < 1 ||
          !safeTime(record.readyAt) || cells.has(record.cell.join(','))) return false;
      cells.add(record.cell.join(','));
      return true;
    });
  }
  function plan(request, state) {
    if (state.crossing?.player.dimension !== DIMENSION || state.crossing.pending ||
        !pending || request.source !== source || request.expectedRevision !== pending.revision ||
        request.evidence !== pending.evidence) return null;
    const target = observe(), time = readTime();
    if (!target || !safeTime(time) || time < pending.time || JSON.stringify(target) !== pending.target ||
        request.sourceRevision !== claimPrefix + ':' + target.revision) return null;
    const rows = aetherwildsRenewalRecords(state[field]), previous = rows.find(row => sameCell(target.cell, row.cell));
    if (previous?.readyAt > pending.time) return null;
    const count = (previous?.count ?? 0) + 1, claim = key(target.cell, count);
    if (request.attemptId !== claim) return null;
    const { cell, plant, item } = target;
    const record = { cell, plant, item, count, readyAt: pending.time + SKY_DAY_MS };
    const next = renewal.cellsBySeed ? record : [...rows.filter(row => row !== previous), record];
    if (!validate(next)) return null;
    return { claim,
      state: JSON.stringify({ ...state, [field]: next,
        inventory: { ...state.inventory, [item]: (state.inventory[item] ?? 0) + 1 } }),
      outcome: JSON.stringify({ cell, plant, item, quantity: 1, readyAt: record.readyAt }) };
  }
  async function gather(owner) {
    if (pending) return { ok: false, reason: 'renewal-in-progress' };
    const target = observe();
    if (!target) return { ok: false, reason: 'renewal-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    if (pending) return { ok: false, reason: 'renewal-in-progress' };
    const time = readTime();
    const previous = aetherwildsRenewalRecords(JSON.parse(snapshot.state)[field]).find(row => sameCell(target.cell, row.cell));
    if (!safeTime(time) || previous?.readyAt > time) return { ok: false, reason: 'renewal-unavailable' };
    const evidence = JSON.stringify({ ...target, time });
    const request = { actorId, source, sourceRevision: claimPrefix + ':' + target.revision,
      expectedRevision: snapshot.revision, attemptId: key(target.cell, (previous?.count ?? 0) + 1), evidence };
    pending = { time, revision: snapshot.revision, evidence, target: JSON.stringify(target) };
    try {
      const result = await owner.commit(request).catch(() => null);
      return result?.ok ? result : owner.recover(request);
    } finally {
      pending = null;
    }
  }
  return Object.freeze({ validate, plan, gather });
}
