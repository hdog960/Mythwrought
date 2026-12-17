import { applyBlockAction, inspectBlockTarget } from '../blocks.mjs';
import { DIMENSION as AETHERWILDS } from '../aetherwilds/provider.mjs';
import { isPack2LiveId } from '../pack2-integration.mjs';
import { COYOTE_TIME, JUMP_BUFFER, validWindRideSnapshot } from '../physics.mjs';
import { BLOCK } from '../voxel.mjs';
import { frontierAchievements } from '../veilreach-expansion/frontier-achievements.mjs';
import { gatheringReference, gatheringSourceRevision, weatheredSeams } from '../veilreach-expansion/frontier-gathering-achievement.mjs';
import { frontierSurveyQuests, needlewatchMysteryQuests } from '../veilreach-expansion/frontier-quests.mjs';
import { SKY_DAY_TARGET_MS } from '../world-clock.mjs';
import { acceptsAetherheartReceipt } from './aetherheart-receipt.mjs';
import { bindCanonicalOwner } from './canonical-receipts.mjs';
import { openCheckpointStore } from './checkpoint-store.mjs';
import { createMotionDriver, planCanonicalSpawn } from './driver.mjs';
import { acceptsFrontierFaunaStrike, frontierFaunaCombatLedger, frontierFaunaStrikeOperation,
  verifyFrontierFaunaStrike } from './frontier-fauna-combat.mjs';
import { acceptsNeedlewalkRegisterReceipt, needlewalkRegisterLedger, needlewalkRevealSource, needlewalkRevealKind,
  needlewatchWardenVictory, projectNeedlewalkPanel } from './needlewalk-register-projection.mjs';
import { projectBaseVoxel, projectReceipts } from './projection.mjs';
import { frontierAchievementLedger, frontierAchievementOperation, frontierAchievementSource, immutableJSON } from './receipts.mjs';
import { DuplicativeSession } from './session.mjs';
import { adaptVoxelWorld } from './voxel-adapter.mjs';

const storeName = 'mythwrought-duplicative-rpg-checkpoints-v1';
const dimension = 'overworld';
const windcutQuestLedgers = new Map([
  [frontierSurveyQuests[0].id, 'gi2:adventure:windcut-first-ascent'],
  [frontierSurveyQuests[1].id, 'gi2:adventure:windcut-under-crown'],
  [frontierSurveyQuests[2].id, 'gi2:adventure:gleamstep-return-route'],
  [frontierSurveyQuests[3].id, 'gi2:adventure:gleamstep-crew-cordage'],
  [needlewatchMysteryQuests[0].id, 'gi2:adventure:needlewatch-return-mark'],
  [needlewatchMysteryQuests[1].id, 'gi2:adventure:needlewatch-reading'],
  [needlewatchMysteryQuests[2].id, 'gi2:adventure:needlewatch-register'],
  [needlewatchMysteryQuests[3].id, 'gi2:adventure:needlewatch-level'],
]);

function acceptsFrontierQuest({ receipt }) {
  if (receipt.operation === 'quest-progress') {
    const ledger = windcutQuestLedgers.get(receipt.outcome?.questId);
    return Boolean(ledger) && receipt.provenance?.ledger === ledger;
  }
  if (receipt.operation !== frontierAchievementOperation) return false;
  const { achievementId, evidence } = receipt.outcome ?? {};
  const { provenance } = receipt;
  if (provenance?.ledger !== frontierAchievementLedger || provenance.source !== frontierAchievementSource ||
      provenance.actor !== 'player:veilreach' || provenance.attempt !== achievementId || provenance.claim !== achievementId)
    return false;
  if (achievementId === weatheredSeams.id) {
    const reference = gatheringReference(weatheredSeams, 'minerals', evidence?.minerals);
    return Boolean(reference) && provenance.sourceRevision === gatheringSourceRevision(reference, reference.minerals) &&
      JSON.stringify(evidence) === JSON.stringify(immutableJSON(reference));
  }
  const definition = frontierAchievements.find(({ id }) => id === achievementId);
  const requirement = definition?.requires[0];
  const { questId, sourceGeneration, revision, claim, requirements } = evidence ?? {};
  const sourceRevision = sourceGeneration + ':' + revision;
  return requirement?.kind === 'quest-settled' && requirement.source === questId &&
    windcutQuestLedgers.get(questId) === 'gi2:' + sourceGeneration &&
    Number.isSafeInteger(revision) && revision >= 2 && claim === questId + ':complete' &&
    Array.isArray(requirements) && requirements.length === 1 && requirements[0] === sourceRevision &&
    provenance.sourceRevision === sourceRevision;
}

function readSavedMovement(runtime) {
  // v1 checkpoints written before movement capture keep their original default.
  if (runtime?.movement === undefined) return undefined;
  const { vX, vY, vZ, onGround, coyote, jumpBuffer } = runtime.movement ?? {};
  if (![vX, vY, vZ, coyote, jumpBuffer].every(Number.isFinite) || typeof onGround !== 'boolean' ||
      coyote < 0 || coyote > COYOTE_TIME || jumpBuffer < 0 || jumpBuffer > JUMP_BUFFER)
    throw new Error('Saved lifetime movement requires recovery');
  return { vX, vY, vZ, onGround, coyote, jumpBuffer };
}

/** Install the physical column gate at the original world read/write boundary. */
export function mountStockColumnGate(world, view) {
  const permitted = (x, z) => view.hasColumn(x, z);
  const set = world.set.bind(world);
  const place = world.placePack2.bind(world);
  const update = world.updatePack2State.bind(world);
  const waterEntries = world.pack2WaterSectionEntries.bind(world);
  const original = world.legacyBlockAt.bind(world);
  const natural = world.naturalAndLandmarkBlock.bind(world);
  Object.assign(world, {
    get: view.get,
    getPack2State: view.getPack2State,
    rotationAt: view.rotationAt,
    legacyBlockAt: (x, y, z) => permitted(x, z) ? original(x, y, z) : 0,
    naturalAndLandmarkBlock: (x, y, z) => permitted(x, z) ? natural(x, y, z) : 0,
    set: (x, y, z, ...args) => permitted(x, z) && set(x, y, z, ...args),
    placePack2: (x, y, z, ...args) => permitted(x, z) && place(x, y, z, ...args),
    updatePack2State: (x, y, z, ...args) => permitted(x, z) && update(x, y, z, ...args),
    pack2WaterSectionEntries: (...section) => Array.from(waterEntries(...section)).filter(([key]) => {
      const [x, , z] = key.split(',').map(Number);
      return permitted(x, z);
    }),
  });
  return world;
}

/** Give stock owners one admitted native world for each recorded lifetime. */
export async function openStockDuplicativeWorld({ indexedDB, seed, openNative, create = false,
  changed = () => {}, columns = () => {}, owners = {} }) {
  if (seed !== (seed | 0) || typeof openNative !== 'function') throw new Error('A pinned stock world is required');
  const slot = String(seed);
  const store = await openCheckpointStore(indexedDB, storeName, { existingOnly: !create });
  let world, session, driver, revision, health = 100, pending = null, busy = false, closed = false, first;
  let openAetherwilds, aetherwildsTerrain;
  let pendingProjection = null, projectRegisterPanel, activeFaunaStrike = null;
  const historicalFaunaStrikes = new Map();
  const openFresh = () => {
    const candidate = first ?? openNative();
    first = null;
    if (candidate.seed !== seed) throw new Error('Native world identity differs from the temporal slot');
    return candidate;
  };
  const source = (identity, requested) => {
    if (requested === AETHERWILDS && openAetherwilds) return openAetherwilds(identity);
    if (requested !== dimension) throw new Error('No stock temporal projection for ' + requested);
    const native = openFresh();
    const adapter = adaptVoxelWorld(native);
    if (JSON.stringify(immutableJSON(adapter.profile)) !== JSON.stringify(identity.profile))
      throw new Error('Native generator profile differs from the recorded lifetime');
    world = native;
    return adapter;
  };
  const ports = {
    openSource: source,
    openProjection({ terrain }) {
      aetherwildsTerrain = undefined;
      activeFaunaStrike = null;
      historicalFaunaStrikes.clear();
      projectRegisterPanel = (outcome, dimension) => projectNeedlewalkPanel({outcome, world, terrain, dimension, changed});
      return projectReceipts({ voxel: projectBaseVoxel(terrain, { changed }), columns,
        death: ({actor}) => historicalFaunaStrikes.delete(actor),
        owners: { gather: ({ receipt }) => receipt.operation === 'frontier-yield',
          craft: ({ receipt }) => receipt.operation === 'frontier-handcraft',
          equip: ({ receipt }) => receipt.operation === 'frontier-tool-selection',
          quest: acceptsFrontierQuest,
          explore: ({receipt, dimension}) =>
            (dimension === 'overworld' && acceptsAetherheartReceipt(receipt, world.base?.aetherwildsGatewaySite)) ||
            (acceptsNeedlewalkRegisterReceipt(receipt, world.base?.celestialFrontierNeedlewalkVault) &&
              (receipt.outcome.kind !== needlewalkRevealKind || projectRegisterPanel(receipt.outcome, dimension))),
          survival: ({ receipt }) => receipt.operation === 'stock-health', ...owners,
          combat: envelope => {
            if (envelope.receipt.operation !== frontierFaunaStrikeOperation)
              return owners.combat?.(envelope) ?? false;
            if (!acceptsFrontierFaunaStrike(world, envelope)) return false;
            if (envelope.origin === 'historical') historicalFaunaStrikes.set(envelope.actor, envelope.receipt.outcome);
            else activeFaunaStrike = envelope.receipt.outcome;
            return true;
          } } });
    },
  };
  try {
    const saved = await store?.load(slot);
    if (create === Boolean(saved)) throw new Error(create ? 'Duplicative RPG slot already exists' : 'Saved lifetime checkpoint is unavailable');
    const movement = readSavedMovement(saved?.runtime);
    const windRide = saved?.runtime?.windRide;
    if (windRide !== undefined && !validWindRideSnapshot(windRide))
      throw new Error('Saved lifetime wind ride requires recovery');
    if (saved && saved.state.identity.seed !== seed) throw new Error('Saved lifetime checkpoint belongs to another seed');
    if (saved && saved.state.identity.dimension !== dimension) throw new Error('Saved lifetime has an invalid Overworld home');
    first = openFresh();
    const base = first.base ?? first;
    if (base.aetherwildsGatewaySite?.artifactEligible) {
      const { generator } = base.generationProfile;
      const { createAetherwildsArrival } = await import('../world-ascension/aetherwilds-arrival.mjs');
      openAetherwilds = identity => {
        if (identity.generator !== generator) throw new Error('Aetherwilds generator differs from the recorded lifetime');
        aetherwildsTerrain = createAetherwildsArrival(seed, { generator });
        return { seed, profile: identity.profile, natural: aetherwildsTerrain.world.get };
      };
    }
    const vault = base.celestialFrontierNeedlewalkVault;
    if (vault) ports.bossOutcome = receipt => needlewatchWardenVictory(receipt, vault, seed);
    if (saved) {
      session = DuplicativeSession.restore(saved, ports, {consumeArchive: true});
      revision = saved.revision;
      pending = saved.runtime?.pending ?? null;
      health = saved.runtime?.health ?? 100;
      if (!Number.isFinite(health) || health <= 0 || health > 100) throw new Error('Saved lifetime health requires recovery');
    } else {
      const adapter = adaptVoxelWorld(first);
      const profile = adapter.profile;
      session = new DuplicativeSession({ seed, generator: profile.generator, profile,
        dimension, spawn: planCanonicalSpawn(adapter), startTime: SKY_DAY_TARGET_MS * 1000 }, ports);
      revision = await store.commit(slot, session);
    }
    mountStockColumnGate(world, session.view(dimension));
    driver = createMotionDriver(session, movement, saved?.runtime?.stepTarget, windRide);
  } catch (error) {
    store?.close();
    throw error;
  }

  async function persist() {
    const windRide = driver.windRideSnapshot();
    const runtime = { pending, health, movement: driver.movementState(), stepTarget: driver.stepTarget,
      ...(windRide ? { windRide } : {}) };
    revision = await store.commit(slot, session, revision, { runtime });
    return revision;
  }

  function resetLife(cause) {
    session.die(session.clock, cause);
    mountStockColumnGate(world, session.view(dimension));
    driver.sync();
    health = 100;
  }

  async function resolveOwner({ ledger, owner, map, project }, request, recovery) {
    const pendingRecord = { ledger, request, at: session.clock, lifetime: session.player.id };
    if (busy || closed || session.fault || driver.backlog) throw Error('Lifetime owner transaction is busy or requires recovery');
    if (recovery) {
      if (JSON.stringify(immutableJSON(pendingRecord)) !== JSON.stringify(pending))
        throw Error('Lifetime owner recovery differs from the stored intent');
    } else if (pending) throw Error('Recover the pending lifetime owner before continuing');
    busy = true;
    try {
      if (!recovery) {
        pending = immutableJSON(pendingRecord);
        await persist();
      }
      async function withState(result) {
        if (!result.ok) return result;
        const receiptRevision = result.receipt?.revision;
        // The bridge still checks the exact request. A captured replay never
        // projects inventory from the owner's newer snapshot.
        if (result.replayed === true && Number.isSafeInteger(receiptRevision) && receiptRevision > 0 &&
            receiptRevision <= session.canonicalRevision(ledger)) return result;
        const confirmed = await owner.read();
        if (!confirmed.ok || confirmed.revision !== receiptRevision)
          throw Error('Owner receipt and current state differ');
        return { ...result, ownerState: confirmed.state };
      }
      let accepted;
      const binding = bindCanonicalOwner({ session, ledger, recoverInPlace: true, map(...values) {
        accepted = map(...values);
        return accepted;
      },
        owner: { commit: async input => withState(await (recovery ? owner.recover(input) : owner.commit(input))),
          recover: async input => withState(await owner.recover(input)) },
        intent: { async stage(value) {
          if (JSON.stringify(immutableJSON(value)) !== JSON.stringify(pending)) throw Error('Lifetime owner intent changed');
        } },
      });
      const { result, recorded } = await binding.commit(pending.at, request);
      if (recovery && !result.ok && (pendingProjection || result.reason !== 'not-committed'))
        throw Error('Canonical owner recovery was refused');
      // A same-process retry can find the receipt already in the recording
      // even though its separate physical projection failed before the save.
      if (recorded && project) pendingProjection = immutableJSON(accepted);
      if (pendingProjection) {
        if (typeof project !== 'function') throw Error('Canonical owner projection is still pending');
        project(pendingProjection);
        pendingProjection = null;
      }
      const durable = pending;
      pending = null;
      try { await persist(); }
      catch (error) { pending = durable; throw error; }
      return result;
    } finally { busy = false; }
  }

  return Object.freeze({
    get world() { return world; },
    get revision() { return revision; },
    get health() { return health; },
    get paused() { return busy || closed || pending !== null || session.fault !== null; },
    get inputBlocked() { return this.paused || driver.backlog; },
    get session() { return session; },
    readWorldTimeMs: () => Math.floor(session.worldTime / 1000),
    // Reobserve the same physical witness while its own accepted input is paused.
    authorizesOwnerRead(ledger, request) {
      return Boolean(request && busy && !closed && !session.fault && !driver.backlog && pending?.ledger === ledger &&
        pending.at === session.clock && pending.lifetime === session.player.id &&
        JSON.stringify(immutableJSON(request)) === JSON.stringify(pending.request));
    },
    frontierFaunaStrike(lifetime = session.player.id) {
      return lifetime === session.player.id ? activeFaunaStrike : historicalFaunaStrikes.get(lifetime) ?? null;
    },
    projectFrontierFaunaStrike(accepted) {
      if (!busy || pending?.ledger !== frontierFaunaCombatLedger || accepted !== pendingProjection ||
          accepted.operation !== frontierFaunaStrikeOperation || !verifyFrontierFaunaStrike(world, accepted.outcome))
        throw Error('Original Wallrunner combat projection was refused');
      activeFaunaStrike = accepted.outcome;
    },
    meshAetherwildsChunk(cx, cz, section, remainingBytes) {
      const view = session.view(AETHERWILDS);
      return aetherwildsTerrain.meshChunk(cx, cz, section, remainingBytes, view.hasColumn);
    },
    movementState: driver.movementState,
    step(input, budget) {
      return !this.paused && driver.step(input, budget);
    },
    async save() {
      if (this.paused) throw new Error('Lifetime save is busy or requires recovery');
      busy = true;
      try {
        if (driver.backlog) {
          // Settings pauses movement. Finish only the already reached timestamp
          // so the checkpoint never contains half of a historical replay tick.
          const at = session.clock;
          while (!session.advanceTo(at, { eventBudget: 1024 }).reached) {
            await new Promise(resolve => setTimeout(resolve, 0));
            if (closed) throw new Error('Lifetime world was closed while saving');
          }
        }
        return await persist();
      } finally { busy = false; }
    },
    async editVoxel({ eye, direction, mode, selected, player, rotation }) {
      if (this.inputBlocked) throw new Error('Lifetime edits are busy or require recovery');
      if (session.player.dimension !== dimension)
        return { ok: false, reason: 'This action needs a qualified physical owner' };
      busy = true;
      try {
        let result;
        const recorded = session.transact(session.clock, () => {
          const target = inspectBlockTarget(world, eye, direction, selected, player, rotation);
          const cell = mode === 'place' ? target.adjacent : target.hit;
          if (!cell) {
            result = { ok: false, reason: target.reason || 'Look at a nearby block' };
            return null;
          }
          if (world.base?.celestialFrontierNeedlewalkVault?.protectsCell(cell)) {
            result = {ok: false, reason: 'The Survey Vault?s concealed stone panel is sealed.'};
            return null;
          }
          if (world.getPack2State(...cell) || world.pack5Layer?.cell?.(cell) ||
              (mode === 'place' && isPack2LiveId(selected))) {
            result = { ok: false, reason: 'This action needs a qualified physical owner' };
            return null;
          }
          const before = world.get(...cell);
          result = applyBlockAction(world, eye, direction, mode, selected, player, undefined,
            { rotation, allowAffectedCell: ([x, y, z]) => x === cell[0] && y === cell[1] && z === cell[2] });
          if (result.requiresRecovery) throw new Error('The original physical owner requires recovery');
          if (!result.ok) return null;
          changed(dimension, cell);
          return { domain: mode === 'place' ? 'construct' : 'destroy', operation: 'base-voxel',
            outcome: { cell, before, after: world.get(...cell), rotation: world.rotationAt(...cell) } };
        });
        if (recorded) await persist();
        return result;
      } catch (error) {
        this.close();
        throw error;
      } finally { busy = false; }
    },
    projectNeedlewalkOpening(outcome) {
      if (!busy || outcome !== pendingProjection?.outcome || pending?.ledger !== needlewalkRegisterLedger ||
          pending.request.source !== needlewalkRevealSource || !projectRegisterPanel(outcome, session.player.dimension))
        throw Error('Original Needlewalk panel projection was refused');
    },
    async recordFrontierTool(itemId) {
      if (this.inputBlocked) throw new Error('Lifetime equipment changes are busy or require recovery');
      busy = true;
      try {
        session.action(session.clock, { domain: 'equip', operation: 'frontier-tool-selection',
          equipment: [['frontier-tool', itemId ? { itemId } : null]] });
        await persist();
      } catch (error) {
        this.close();
        throw error;
      } finally { busy = false; }
    },
    async renewFrontierPlants(changes) {
      if (this.inputBlocked || session.player.dimension !== dimension || !changes.length) return false;
      busy = true;
      try {
        const at = session.clock;
        for (const [x, y, z, block] of changes) {
          session.action(at, { domain: 'farm', operation: 'base-voxel',
            outcome: { cell: [x, y, z], before: BLOCK.AIR, after: block } });
        }
        await persist();
        return true;
      } catch (error) {
        this.close();
        throw error;
      } finally { busy = false; }
    },
    async recordDamage({ health: remaining, amount, down }) {
      if (this.inputBlocked || !Number.isFinite(amount) || amount <= 0 ||
          remaining !== Math.max(0, health - amount) || down !== (remaining === 0))
        throw new Error('Stock damage does not match the current lifetime');
      busy = true;
      try {
        session.action(session.clock, { domain: 'survival', operation: 'stock-health',
          outcome: { before: health, after: remaining, amount } }, { committed: true });
        if (down) resetLife('combat');
        else health = remaining;
        await persist();
        return down;
      } catch (error) {
        this.close();
        throw error;
      } finally { busy = false; }
    },
    commitOwner(binding, request) { return resolveOwner(binding, request, false); },
    hasOwnerCheckpoint(ledger) { return pending?.ledger === ledger || session.canonicalRevision(ledger) > 0; },
    recoverOwner(binding) {
      if (pending?.ledger !== binding.ledger) return Promise.resolve(null);
      return resolveOwner(binding, pending.request, true);
    },
    async endLife(cause) {
      if (this.paused) throw new Error('Lifetime reset is busy or requires recovery');
      busy = true;
      try {
        resetLife(cause);
        await persist();
        return world;
      } catch (error) {
        closed = true;
        store.close();
        throw error;
      } finally { busy = false; }
    },
    close() {
      closed = true;
      store.close();
    },
  });
}
