import { ACQUISITION16 } from '../aetherwilds/harvest-sixteen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { SKY_DAY_MS } from '../world-clock.mjs';

const recordKeys = ['cell', 'plant', 'item', 'count', 'readyAt'];
const exact = (row, keys) => row && Object.keys(row).length === keys.length && keys.every(key => Object.hasOwn(row, key));
const sameCell = (candidate, cell) => Array.isArray(candidate) && candidate.length === 3 &&
  candidate.every((value, index) => value === cell[index]);
const safeTime = value => Number.isSafeInteger(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER - SKY_DAY_MS;

function renewal(field, cell, plant, observation, source, claim) {
  const { item } = ACQUISITION16.find(entry => entry.source === plant);
  return Object.freeze({ field, cell: Object.freeze(cell), plant, item, observation, source, claim });
}

export const AETHERWILDS_FLORA_RENEWALS = Object.freeze([
  renewal('willowCuttings', [-1932, 43, -1914], 'aw:silver-willow-leaves', 'cutting', 'aetherwilds:renewable-cutting', 'willow'),
  renewal('rosebellHarvests', [-1966, 34, -2026], 'aw:rosebell', 'regrowth', 'aetherwilds:renewable-harvest', 'rosebell'),
]);

export function aetherwildsFloraRenewal(seed, cell, material) {
  return seed === 19 ? AETHERWILDS_FLORA_RENEWALS.find(entry => entry.plant === material && sameCell(cell, entry.cell)) : undefined;
}

export function createAetherwildsFloraRenewalOwner(site, actorId, seed, readTarget, readTime, renewal) {
  const { source, field, claim: claimPrefix } = renewal;
  let pending = null;
  const observe = () => {
    const sighting = readTarget();
    return sighting?.[renewal.observation] === true && aetherwildsFloraRenewal(seed, sighting.cell, sighting.plant) === renewal ? sighting : null;
  };
  const key = count => site.id + ':' + claimPrefix + ':' + count;
  function validate(record) {
    return exact(record, recordKeys) && aetherwildsFloraRenewal(seed, record.cell, record.plant) === renewal &&
      record.item === renewal.item && Number.isSafeInteger(record.count) && record.count > 0 && safeTime(record.readyAt);
  }
  function plan(request, state) {
    if (state.crossing?.player.dimension !== DIMENSION || state.crossing.pending ||
        !pending || request.source !== source || request.expectedRevision !== pending.revision ||
        request.evidence !== pending.evidence) return null;
    const target = observe(), time = readTime(), previous = state[field];
    if (!target || !safeTime(time) || time < pending.time || previous?.readyAt > pending.time ||
        JSON.stringify(target) !== pending.target || request.sourceRevision !== claimPrefix + ':' + target.revision) return null;
    const count = (previous?.count ?? 0) + 1, claim = key(count);
    if (request.attemptId !== claim) return null;
    const { cell, plant, item } = target;
    const record = { cell, plant, item, count, readyAt: pending.time + SKY_DAY_MS };
    if (!validate(record)) return null;
    return { claim,
      state: JSON.stringify({ ...state, [field]: record,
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
    const time = readTime(), previous = JSON.parse(snapshot.state)[field];
    if (!safeTime(time) || previous?.readyAt > time) return { ok: false, reason: 'renewal-unavailable' };
    const evidence = JSON.stringify({ ...target, time });
    const request = { actorId, source, sourceRevision: claimPrefix + ':' + target.revision,
      expectedRevision: snapshot.revision, attemptId: key((previous?.count ?? 0) + 1), evidence };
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
