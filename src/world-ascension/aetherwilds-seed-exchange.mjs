import { DIMENSION } from '../aetherwilds/provider.mjs';

const source = 'aetherwilds:elderwood-seed-exchange';
const paid = 'rootbell-nectar', received = 'moon-burr-seed';

export function applyElderwoodSeedExchanges(inventory, count) {
  const available = inventory?.[paid], prior = inventory?.[received] ?? 0;
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(available) ||
      available < count || !Number.isSafeInteger(prior) || prior < 0 || !Number.isSafeInteger(prior + count)) return null;
  return { ...inventory, [paid]: available - count, [received]: prior + count };
}

function activeCrossing(state) {
  return state.crossing?.player.dimension === DIMENSION && !state.crossing.pending ?
    state.crossing.lastCrossingId : null;
}

export function createAetherwildsSeedTraderOwner(actorId, observe) {
  function plan(request, state) {
    const target = observe(), crossing = activeCrossing(state);
    if (!target || !crossing || request.source !== source || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1) || request.evidence !== JSON.stringify(target)) return null;
    const inventory = applyElderwoodSeedExchanges(state.inventory, 1), count = (state.elderwoodTrades ?? 0) + 1;
    if (!inventory || !Number.isSafeInteger(count)) return null;
    return { claim: source + ':' + request.attemptId,
      state: JSON.stringify({ ...state, elderwoodTrades: count, inventory }),
      outcome: JSON.stringify({ paid, received, quantity: 1 }) };
  }
  async function trade(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'seed-trader-unavailable' };
    const saved = await owner.read();
    if (!saved.ok) return saved;
    const state = JSON.parse(saved.state), crossing = activeCrossing(state);
    if (!crossing || JSON.stringify(observe()) !== JSON.stringify(target))
      return { ok: false, reason: 'seed-trader-unavailable' };
    if (!applyElderwoodSeedExchanges(state.inventory, 1)) return { ok: false, reason: 'missing-rootbell-nectar' };
    const request = { actorId, source, sourceRevision: crossing, attemptId: String(saved.revision + 1),
      expectedRevision: saved.revision, evidence: JSON.stringify(target) };
    const result = await owner.commit(request).catch(() => null);
    return result?.ok ? result : owner.recover(request);
  }
  return Object.freeze({ handles: key => key === source, plan, trade });
}
