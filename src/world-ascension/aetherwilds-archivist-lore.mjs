import { DIMENSION } from '../aetherwilds/provider.mjs';

const source = 'aetherwilds:archivist-lore';
const lore = 'root-memory-trial';

export const ROOT_ARCHIVIST_LORE =
  'Root Archivist · Read the Root Memory in the trial chamber, then recall its order to open the Canopy Gallery.';

function activeCrossing(state) {
  return state.crossing?.player.dimension === DIMENSION && !state.crossing.pending ?
    state.crossing.lastCrossingId : null;
}

export function createAetherwildsArchivistOwner(actorId, observe) {
  function plan(request, state) {
    const target = observe(), crossing = activeCrossing(state);
    if (!target || !crossing || state.elderwoodLore || request.source !== source ||
        request.sourceRevision !== crossing || request.attemptId !== lore ||
        request.evidence !== JSON.stringify(target)) return null;
    return { claim: source + ':' + lore,
      state: JSON.stringify({ ...state, elderwoodLore: lore }), outcome: JSON.stringify({ lore }) };
  }
  async function speak(owner) {
    const target = observe();
    if (!target) return { ok: false, reason: 'archivist-unavailable' };
    const saved = await owner.read();
    if (!saved.ok) return saved;
    const state = JSON.parse(saved.state), crossing = activeCrossing(state);
    if (!crossing || JSON.stringify(observe()) !== JSON.stringify(target))
      return { ok: false, reason: 'archivist-unavailable' };
    if (state.elderwoodLore === lore) return { ok: true, replayed: true };
    const request = { actorId, source, sourceRevision: crossing, attemptId: lore,
      expectedRevision: saved.revision, evidence: JSON.stringify(target) };
    const result = await owner.commit(request).catch(() => null);
    return result?.ok ? result : owner.recover(request);
  }
  return Object.freeze({ handles: key => key === source, validate: value => value === lore, plan, speak });
}
