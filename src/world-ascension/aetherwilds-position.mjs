import { BOUNDS, DIMENSION } from '../aetherwilds/provider.mjs';
import { AETHERWILDS_SKY_ROUTES, matchesAetherwildsSkyDeparture } from './aetherwilds-sky-access.mjs';
import { NATIVE_CREATURE_STRIKE, validAetherwildsWildlife } from './aetherwilds-native-wildlife.mjs';

const source = 'aetherwilds:save-position';
const strikeSource = 'aetherwilds:strike-creature';
const skySource = 'aetherwilds:sky-transfer';
const keys = ['x', 'feet', 'z', 'yaw', 'pitch'];
const exact = (record, fields) => record && Object.keys(record).length === fields.length &&
  fields.every(field => Object.hasOwn(record, field));
const eligible = pose => exact(pose, keys) && keys.every(key => Number.isFinite(pose[key])) &&
  Math.abs(pose.x) < 2 ** 30 - 1 && Math.abs(pose.z) < 2 ** 30 - 1 &&
  pose.feet >= BOUNDS.minY + 1 && pose.feet <= BOUNDS.maxY - 1 &&
  Math.abs(pose.pitch) < Math.PI / 2;
const id = value => typeof value === 'string' && /^crossing:[0-9]+$/.test(value);

export function createAetherwildsPositionOwner(actorId, seed, readGroundedPose, readWildlife, readStrike = () => null, readSkyRoute = () => null, { generator } = {}) {
  function validate(record) {
    const hasWildlife = record && Object.hasOwn(record, 'wildlife');
    return exact(record, hasWildlife ? ['crossingId', 'pose', 'wildlife'] : ['crossingId', 'pose']) &&
      id(record.crossingId) && eligible(record.pose) && (!hasWildlife || validAetherwildsWildlife(record.wildlife, seed, generator));
  }
  function observe() {
    const pose = readGroundedPose();
    if (!eligible(pose)) return null;
    const wildlife = readWildlife();
    if (wildlife && !validAetherwildsWildlife(wildlife, seed, generator)) return null;
    return wildlife ? { pose, wildlife } : { pose };
  }
  let pendingSave = null;
  function crossingId(state) {
    const { crossing } = state;
    return crossing?.player.dimension === DIMENSION && !crossing.pending && id(crossing.lastCrossingId) ?
      crossing.lastCrossingId : null;
  }
  function plan(request, state) {
    const crossing = crossingId(state), observed = observe();
    if (!crossing || !observed || request.sourceRevision !== crossing ||
        request.attemptId !== String(request.expectedRevision + 1)) return null;
    if (request.source === skySource) {
      const route = readSkyRoute();
      if (!AETHERWILDS_SKY_ROUTES.includes(route) || request.evidence !== route.id ||
          !matchesAetherwildsSkyDeparture(route, observed.pose)) return null;
      const saved = { crossingId: crossing, ...observed, pose: route.destination };
      if (!validate(saved)) return null;
      return { claim: 'aw:sky-transfer:' + request.attemptId,
        state: JSON.stringify({ ...state, aetherwildsPosition: saved }),
        outcome: JSON.stringify({ id: route.id, direction: route.direction, pose: saved.pose }) };
    }
    if (request.source === strikeSource) {
      const target = readStrike(), row = observed.wildlife?.entities.find(actor => actor.id === target?.id);
      if (!target || !row || !['active', 'idle'].includes(row.state) || row.health !== target.health ||
          row.health <= 0 || request.evidence !== JSON.stringify({ id: row.id, health: row.health })) return null;
      const health = Math.max(0, row.health - NATIVE_CREATURE_STRIKE);
      const wildlife = { ...observed.wildlife, entities: observed.wildlife.entities.map(actor => actor.id === row.id ?
        { ...actor, health, ...(health === 0 ? { state: 'downed', velocity: [0, 0, 0] } : {}) } : actor) };
      const saved = { crossingId: crossing, pose: observed.pose, wildlife };
      if (!validate(saved)) return null;
      return { claim: 'aw:creature-strike:' + request.attemptId,
        state: JSON.stringify({ ...state, aetherwildsPosition: saved }),
        outcome: JSON.stringify({ id: row.id, healthBefore: row.health, healthAfter: health }) };
    }
    const prepared = pendingSave?.request;
    if (request.source !== source || !prepared || request.actorId !== prepared.actorId ||
        request.sourceRevision !== prepared.sourceRevision || request.expectedRevision !== prepared.expectedRevision ||
        request.evidence !== prepared.evidence || JSON.stringify(observed) !== pendingSave.observedBytes) return null;
    const saved = { crossingId: crossing, ...observed };
    if (JSON.stringify(state.aetherwildsPosition) === JSON.stringify(saved)) return null;
    return { claim: 'aw:save-position:' + request.attemptId,
      state: JSON.stringify({ ...state, aetherwildsPosition: saved }),
      outcome: JSON.stringify({ crossingId: crossing, pose: saved.pose }) };
  }
  async function save(owner) {
    if (pendingSave) return { ok: false, reason: 'position-save-in-progress' };
    const observed = observe();
    if (!observed) return { ok: false, reason: 'position-unavailable' };
    const observedBytes = JSON.stringify(observed);
    pendingSave = { observedBytes, request: null };
    try {
      let position, evidence;
      const attempts = 8;
      for (let attempt = 0; attempt < attempts; attempt++) {
        const snapshot = await owner.read();
        if (!snapshot.ok) return snapshot;
        const state = JSON.parse(snapshot.state);
        const crossing = crossingId(state);
        if (!crossing || position && crossing !== position.crossingId) return { ok: false, reason: 'crossing-unavailable' };
        if (JSON.stringify(observe()) !== observedBytes) return { ok: false, reason: 'position-unavailable' };
        position ??= { crossingId: crossing, ...JSON.parse(observedBytes) };
        if (JSON.stringify(state.aetherwildsPosition) === JSON.stringify(position)) return { ok: true, unchanged: true };

        // Let health complete its consecutive receipts. Retry only the same
        // grounded observation in the same committed crossing.
        if (state.healthPending) {
          if (attempt + 1 < attempts) await new Promise(resolve => setTimeout(resolve, 25));
          continue;
        }
        if (!evidence) {
          const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(observedBytes));
          const digest = [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
          evidence = 'sha256:' + digest;
        }
        const request = { actorId, source, sourceRevision: crossing, expectedRevision: snapshot.revision,
          attemptId: String(snapshot.revision + 1), evidence };
        pendingSave.request = request;
        const result = await owner.commit(request);
        if (result.reason === 'stale-revision') continue;
        return result.ok && !result.replayed ? { ...result, position } : result;
      }
      return { ok: false, reason: 'position-save-busy' };
    } finally {
      pendingSave = null;
    }
  }
  async function strike(owner) {
    const target = readStrike();
    if (!target) return { ok: false, reason: 'creature-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const crossing = crossingId(JSON.parse(snapshot.state));
    if (!crossing) return { ok: false, reason: 'crossing-unavailable' };
    const request = { actorId, source: strikeSource, sourceRevision: crossing, expectedRevision: snapshot.revision,
      attemptId: String(snapshot.revision + 1), evidence: JSON.stringify({ id: target.id, health: target.health }) };
    const committed = await owner.commit(request).catch(() => null);
    const result = committed?.ok ? committed : await owner.recover(request);
    if (!result.ok) return result;
    const latest = await owner.read().catch(() => null);
    const position = latest?.ok ? JSON.parse(latest.state).aetherwildsPosition : null;
    return position?.crossingId === crossing ? { ...result, position } : result;
  }
  async function transfer(owner) {
    const route = readSkyRoute();
    if (!AETHERWILDS_SKY_ROUTES.includes(route)) return { ok: false, reason: 'sky-route-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    const crossing = crossingId(JSON.parse(snapshot.state));
    if (!crossing) return { ok: false, reason: 'crossing-unavailable' };
    const request = { actorId, source: skySource, sourceRevision: crossing, expectedRevision: snapshot.revision,
      attemptId: String(snapshot.revision + 1), evidence: route.id };
    const result = await owner.commit(request).catch(() => null);
    return result?.ok ? result : owner.recover(request);
  }
  return Object.freeze({ handles: kind => kind === source || kind === strikeSource || kind === skySource,
    validate, plan, save, strike, transfer });
}
