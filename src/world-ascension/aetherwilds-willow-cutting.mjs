import { ACQUISITION16 } from '../aetherwilds/harvest-sixteen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { SKY_DAY_MS } from '../world-clock.mjs';

const source = 'aetherwilds:renewable-cutting';
const kind = ACQUISITION16.find(entry => entry.method === 'renewable cutting');
const cell = Object.freeze([-1932, 43, -1914]);
const recordKeys = ['cell', 'plant', 'item', 'count', 'readyAt'];
const exact = (row, keys) => row && Object.keys(row).length === keys.length && keys.every(key => Object.hasOwn(row, key));
const sameCell = candidate => Array.isArray(candidate) && candidate.length === 3 && candidate.every((value, index) => value === cell[index]);
const safeTime = value => Number.isSafeInteger(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER - SKY_DAY_MS;

export function isAetherwildsWillowCutting(seed, target, material) {
  return seed === 19 && material === kind.source && sameCell(target);
}

export function createAetherwildsWillowCuttingOwner(site, actorId, seed, readTarget, readTime) {
  let pending = null;
  const observe = () => {
    const sighting = readTarget();
    return sighting?.cutting === true && isAetherwildsWillowCutting(seed, sighting.cell, sighting.plant) ? sighting : null;
  };
  const key = count => site.id + ':willow:' + count;
  function validate(record) {
    return exact(record, recordKeys) && isAetherwildsWillowCutting(seed, record.cell, record.plant) &&
      record.item === kind.item && Number.isSafeInteger(record.count) && record.count > 0 && safeTime(record.readyAt);
  }
  function plan(request, state) {
    if (state.crossing?.player.dimension !== DIMENSION || state.crossing.pending ||
        !pending || request.source !== source || request.expectedRevision !== pending.revision ||
        request.evidence !== pending.evidence) return null;
    const target = observe(), time = readTime(), previous = state.willowCuttings;
    if (!target || !safeTime(time) || time < pending.time || previous?.readyAt > pending.time ||
        JSON.stringify(target) !== pending.target || request.sourceRevision !== 'willow:' + target.revision) return null;
    const count = (previous?.count ?? 0) + 1, claim = key(count);
    if (request.attemptId !== claim) return null;
    const { cell, plant, item } = target;
    const record = { cell, plant, item, count, readyAt: pending.time + SKY_DAY_MS };
    if (!validate(record)) return null;
    return { claim,
      state: JSON.stringify({ ...state, willowCuttings: record,
        inventory: { ...state.inventory, [item]: (state.inventory[item] ?? 0) + 1 } }),
      outcome: JSON.stringify({ cell, plant, item, quantity: 1, readyAt: record.readyAt }) };
  }
  async function cut(owner) {
    if (pending) return { ok: false, reason: 'cutting-in-progress' };
    const target = observe();
    if (!target) return { ok: false, reason: 'cutting-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    if (pending) return { ok: false, reason: 'cutting-in-progress' };
    const time = readTime(), previous = JSON.parse(snapshot.state).willowCuttings;
    if (!safeTime(time) || previous?.readyAt > time) return { ok: false, reason: 'cutting-unavailable' };
    const evidence = JSON.stringify({ ...target, time });
    const request = { actorId, source, sourceRevision: 'willow:' + target.revision,
      expectedRevision: snapshot.revision, attemptId: key((previous?.count ?? 0) + 1), evidence };
    pending = { time, revision: snapshot.revision, evidence, target: JSON.stringify(target) };
    try {
      const result = await owner.commit(request).catch(() => null);
      return result?.ok ? result : owner.recover(request);
    } finally {
      pending = null;
    }
  }
  return Object.freeze({ handles: kind => kind === source, validate, plan, cut });
}
