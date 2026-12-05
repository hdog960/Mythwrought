import { DIMENSION } from '../aetherwilds/provider.mjs';

export const SEED_EXCHANGE = Object.freeze({
  source: 'aetherwilds:elderwood-seed-exchange', field: 'elderwoodTrades',
  paid: 'rootbell-nectar', cost: 1, received: 'moon-burr-seed', shortage: 'missing-rootbell-nectar',
});
export const LEAF_WEAVING = Object.freeze({
  source: 'aetherwilds:elderwood-weaving', field: 'elderwoodWeavings',
  paid: 'hush-fiber', cost: 2, received: 'woven-fiber', shortage: 'missing-hush-fiber',
});

function activeCrossing(state) {
  return state.crossing?.player.dimension === DIMENSION && !state.crossing.pending ?
    state.crossing.lastCrossingId : null;
}

export function createAetherwildsWorkplaceInventoryOwner(actorId, observe, { source, field, paid, cost, received, shortage }) {
  function inventoryAfter(inventory, count) {
    const available = inventory?.[paid], prior = inventory?.[received] ?? 0, consumed = cost * count;
    if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(consumed) || !Number.isSafeInteger(available) ||
        available < consumed || !Number.isSafeInteger(prior) || prior < 0 || !Number.isSafeInteger(prior + count)) return null;
    return { ...inventory, [paid]: available - consumed, [received]: prior + count };
  }
  function plan(request, state) {
    const target = observe(), crossing = activeCrossing(state);
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const inventory = inventoryAfter(state.inventory, 1), count = (state[field] ?? 0) + 1;
    if (!inventory || !Number.isSafeInteger(count)) return null;
    return { claim: source + ':' + request.attemptId,
      state: JSON.stringify({ ...state, [field]: count, inventory }),
      outcome: JSON.stringify({ paid, received, quantity: 1, ...(cost === 1 ? {} : { paidQuantity: cost }) }) };
  }
  async function perform(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'workplace-action-unavailable' };
    const saved = await owner.read();
    if (!saved.ok) return saved;
    const state = JSON.parse(saved.state), crossing = activeCrossing(state);
    if (!crossing || JSON.stringify(observe()) !== JSON.stringify(target))
      return { ok: false, reason: 'workplace-action-unavailable' };
    if (!inventoryAfter(state.inventory, 1)) return { ok: false, reason: shortage };
    const request = { actorId, source, sourceRevision: crossing, attemptId: String(saved.revision + 1),
      expectedRevision: saved.revision, evidence: JSON.stringify(target) };
    const result = await owner.commit(request).catch(() => null);
    return result?.ok ? result : owner.recover(request);
  }
  return Object.freeze({ handles: key => key === source, inventoryAfter, plan, perform });
}
