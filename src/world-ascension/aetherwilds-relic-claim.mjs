import { planRelicEligibility } from '../aetherwilds/gateway.mjs';
import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR } from '../environment-ground.mjs';
import { BLOCK, collides, raycast } from '../voxel.mjs';
import { createPrivateAetherwildsOre } from './aetherwilds-ore.mjs';

const source = 'aetherwilds:gateway-relic';
const actorId = 'ordinary-player';
const item = 'aetherheart';
const reach = 4.5;

export function observeAetherwildsPedestal(world, player, eye, facing, resident, readRevision) {
  const site = world.base?.aetherwildsGatewaySite;
  if (!site?.artifactEligible || !player?.onGround ||
      ![player.x, player.feet, player.z].every(Number.isFinite)) return null;
  const { x, y, z } = site.pedestal;
  const offset = [x + .5 - eye[0], y + .5 - eye[1], z + .5 - eye[2]];
  const distance = Math.hypot(...offset);
  if (distance > reach || distance <= .01 || offset.reduce((dot, delta, axis) => dot + delta * facing[axis], 0) < distance * .99 ||
      !resident(x, y, z) || !resident(x, y - 2, z) ||
      !resident(Math.floor(player.x), Math.floor(player.feet - .05), Math.floor(player.z)) ||
      !collides(world, player.x, player.feet - .05, player.z)) return null;
  const revision = readRevision();
  const materialAt = level => world.base.aetherwildsGatewayMaterial(world.get(x, level, z))?.symbol;
  if (world.get(x, y, z) !== BLOCK.AIR || materialAt(y - 1) !== 'aw:veil-metal' ||
      materialAt(y - 2) !== 'aw:aetherstone' ||
      raycast(world, eye, offset, distance, { includeNaturalPack2Water: true }) ||
      readRevision() !== revision) return null;
  return { site, revision };
}

export async function openPrivateAetherwildsRelic({ indexedDB, site, seed, readPedestal, verifyWriter, oreHost }) {
  const scope = { worldId: 'world:' + seed, profileId: 'private-aetherwilds', generation: WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR };
  const current = () => verifyWriter() === true;
  const observe = () => {
    const at = current() ? readPedestal() : null;
    return at?.site === site ? at : null;
  };
  const evidence = revision => JSON.stringify({ siteId: site.id, pedestal: site.pedestal, revision });
  const matches = request => {
    const at = observe();
    return at && request.source === source && request.attemptId === site.id &&
      request.sourceRevision === 'terrain:' + at.revision && request.evidence === evidence(at.revision) ? at : null;
  };
  const ore = oreHost && createPrivateAetherwildsOre({ site, actorId, ...oreHost });
  const initial = JSON.stringify({ claimedSite: null, inventory: { [item]: 0 } });
  function validate(raw) {
    const state = JSON.parse(raw);
    const count = state.claimedSite === null ? 0 : state.claimedSite === site.id ? 1 : -1;
    if (count < 0 || state.inventory?.[item] !== count ||
        Object.keys(state).length !== (Object.hasOwn(state, 'ore') ? 3 : 2)) return false;
    if (Object.hasOwn(state, 'ore') && !ore?.validate(state.ore)) return false;
    const expected = { [item]: count, ...(state.ore ? ore.oreCounts(state.ore.mined) : {}) };
    return Object.keys(state.inventory).length === Object.keys(expected).length &&
      Object.entries(expected).every(([name, quantity]) => state.inventory[name] === quantity);
  }
  const owner = await openGameplayTransactions({ indexedDB, scope,
    readContext: () => ({ ...scope, actorId, writable: true, active: current(), mode: 'survival' }),
    canInitialize: current, initialState: initial, validateState: validate,
    plan(request, raw) {
      const state = JSON.parse(raw);
      if (ore?.handles(request.source)) return ore.plan(request, state);
      const at = matches(request);
      if (!at) return null;
      const proposal = planRelicEligibility({ gateway: { ...site, ok: true },
        observation: { siteId: site.id, loaded: true, pedestalReachable: true, claimed: state.claimedSite !== null,
          revision: at.revision } });
      if (!proposal.ok || proposal.command.siteId !== site.id || proposal.command.itemProposal !== item ||
          proposal.command.expectedRevision !== at.revision) return null;
      return { claim: site.id, state: JSON.stringify({ ...state, claimedSite: site.id,
        inventory: { ...state.inventory, [item]: 1 } }), outcome: JSON.stringify({ item, quantity: 1 }) };
    },
    commitGuard: (prior, _next, request) => Boolean(request && (ore?.handles(request.source) ?
      ore.plan(request, JSON.parse(JSON.parse(prior).state)) : matches(request))),
  });
  async function prepare(allowInitialization) {
    const snapshot = await owner.snapshot();
    if (snapshot.ok || snapshot.reason !== 'missing-profile') return snapshot;
    if (!allowInitialization()) return { ok: false, reason: 'source-unavailable' };
    const initialized = await owner.initialize();
    return initialized.ok || initialized.reason === 'already-initialized' ? owner.snapshot() : initialized;
  }
  return Object.freeze({
    close: owner.close,
    read: owner.read,
    ...(ore ? {
      recoverOre: () => ore.recover(owner),
      async harvest(cell, mine) {
        const snapshot = await prepare(() => oreHost.observeOre(cell));
        return snapshot.ok ? ore.harvest(owner, cell, mine) : snapshot;
      },
    } : {}),
    async claim() {
      const at = observe();
      if (!at) return { ok: false, reason: 'pedestal-unavailable' };
      const snapshot = await prepare(observe);
      if (!snapshot.ok) return snapshot;
      if (observe()?.revision !== at.revision) return { ok: false, reason: 'pedestal-changed' };
      const prior = JSON.parse(snapshot.raw).receipts.find(receipt => receipt.claim === site.id);
      return prior ? owner.recover(prior.request) : owner.commit({
        actorId, source, attemptId: site.id, expectedRevision: snapshot.revision,
        sourceRevision: 'terrain:' + at.revision, evidence: evidence(at.revision),
      });
    },
  });
}
