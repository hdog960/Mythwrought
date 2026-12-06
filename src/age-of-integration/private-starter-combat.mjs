import { createCanonicalDurableStarterCombat } from './canonical-durable-starter-combat.mjs';
import { openExclusiveGameplayWorld } from './exclusive-gameplay-world.mjs';
import { craftPrivateHandcraft, privateCivilizationActor as actorId, privateHandcraftOutcome, privateHandcraftRecipe,
  privateHandcraftRecipes, readPrivateInventory, replacePrivateInventory } from './private-inventory-ports.mjs';
import { validPrivateCivilizationState } from './private-roster-adoption.mjs';
import { planPrivateOasisCatch, privateFishingCatchSource } from './private-oasis-catch.mjs';

const deny = () => false;
const unavailable = () => null;
const unmounted = Object.freeze({ authorize: deny, route: unavailable, headroom: deny, owner: Object.freeze({}) });
const starterWrites = new Set(['mob:attack-reserve', 'mob:starter-nonlethal-hit', 'mob:starter-lethal-hit', 'mob:attack-clear',
  privateFishingCatchSource, ...privateHandcraftRecipes.map(recipe => recipe.id)]);

export async function openPrivateStarterCombat({ scope, locks, indexedDB, world, verifyLease, starterBirths, canAttack,
  observeCraft, attackPending, handcraftOnly = false }) {
  let input = null, crafting = false, craftAttempt = null, catchAttempt = null;
  function currentCraft({ pose, worldRevision }) {
    return verifyLease() === true && world.revision() === worldRevision && JSON.stringify(observeCraft()) === JSON.stringify(pose);
  }
  const handcraft = privateHandcraftRecipes.map(recipe => ({ source: recipe.id, plan(request, raw) {
    if (!craftAttempt || JSON.stringify(request) !== JSON.stringify(craftAttempt.request) || !currentCraft(craftAttempt) ||
        JSON.parse(raw).attackPending != null) return null;
    const before = readPrivateInventory(raw, request.actorId);
    if (!before || request.sourceRevision !== String(before.revision)) return null;
    const { elapsedTicks } = JSON.parse(request.evidence);
    if (elapsedTicks !== recipe.durationTicks) return null;
    const inventory = craftPrivateHandcraft(before, recipe, request.attemptId, elapsedTicks);
    return inventory ? { claim: 'craft:' + request.attemptId, state: replacePrivateInventory(raw, request.actorId, inventory),
      outcome: privateHandcraftOutcome(recipe, inventory) } : null;
  } }));
  const fishing = { source: privateFishingCatchSource, plan(request, raw) {
    const state = JSON.parse(raw);
    if (!catchAttempt || JSON.stringify(request) !== JSON.stringify(catchAttempt.request) ||
        !catchAttempt.verifySource() || state.attackPending != null) return null;
    const before = readPrivateInventory(raw, actorId);
    const plan = planPrivateOasisCatch(request, before, state.fishingCatch);
    if (!plan) return null;
    const { claim, outcome, inventory, fishingCatch } = plan;
    const updated = replacePrivateInventory(raw, actorId, inventory);
    return updated ? { claim, outcome, state: JSON.stringify({ ...JSON.parse(updated), fishingCatch }) } : null;
  } };
  const ports = {
    base: { scope, readContext: () => ({ ...scope, actorId, mode: 'survival', active: verifyLease(), writable: verifyLease() }),
      canInitialize: deny, initialState: '{}', validateState: validPrivateCivilizationState },
    lease: verifyLease, verifyAllWriters: verifyLease, routes: handcraftOnly ? handcraft : [...handcraft, fishing],
    health: { authorizeReserve: deny, authorizeClear: deny },
    adventure: { ...unmounted, authorize: (_before, _after, request) => verifyLease() === true && starterWrites.has(request.source) },
    divinity: unmounted,
  };
  const capture = handcraftOnly ? null : createCanonicalDurableStarterCombat({ actorId, readInput: () => input,
    verifyInput: witness => canAttack() === true && witness.worldRevision === world.revision(),
    authorizeReserve: () => canAttack() === true, authorizeCancel: () => verifyLease() === true,
    makeBookkeeping: fields => ({ ...fields, attemptId: fields.source + ':' + fields.expectedRevision }),
    ports,
    combat: { world, readLegacy: unavailable, verifyLegacy: deny, readInventory: readPrivateInventory, replaceInventory: replacePrivateInventory,
      verifyNatural: mob => starterBirths.some(birth => mob.id === birth.id && mob.species.id === birth.species &&
        mob.homeChunk === birth.homeChunk && mob.origin.every((coordinate, i) => coordinate === birth.origin[i])) },
  });
  const owner = await openExclusiveGameplayWorld({ locks, indexedDB, ports: capture?.ports ?? ports });
  async function close() {
    capture?.retire();
    await owner.close();
  }
  try {
    capture?.attach(owner);
    if (capture && attackPending && !(await capture.recover({ cancel: true })).ok)
      throw Error('Pending creature attack could not be recovered');
    return Object.freeze({ close,
      async attack(eye, forward) {
        if (!capture || input || crafting || catchAttempt || !canAttack()) return { ok: false, reason: 'input-unavailable' };
        const id = crypto.randomUUID(), worldRevision = world.revision();
        input = Object.freeze({ attemptId: id, hitId: id, sourceRevision: 'civ-native-' + worldRevision,
          eye: Object.freeze([...eye]), forward: Object.freeze([...forward]), worldRevision, playerAlive: true });
        try { return await capture.attack(); }
        finally { input = null; }
      },
      async craft(recipeId) {
        const recipe = privateHandcraftRecipe(recipeId);
        const pose = observeCraft(), worldRevision = world.revision();
        if (!recipe || input || crafting || catchAttempt || !pose || !owner.isCurrent()) return { ok: false, reason: 'input-unavailable' };
        crafting = true;
        try {
          const elapsedTicks = recipe.durationTicks;
          for (let tick = 0; tick < elapsedTicks; tick++) {
            await new Promise(ready => requestAnimationFrame(ready));
            if (!currentCraft({ pose, worldRevision })) return { ok: false, reason: 'craft-interrupted' };
          }
          const snapshot = await owner.transactions.snapshot();
          if (!snapshot.ok || !currentCraft({ pose, worldRevision })) return { ok: false, reason: 'craft-interrupted' };
          const before = readPrivateInventory(JSON.parse(snapshot.raw).state, actorId);
          if (!before) return { ok: false, reason: 'inventory-unavailable' };
          const request = { actorId, source: recipe.id, attemptId: crypto.randomUUID(),
            expectedRevision: snapshot.revision, sourceRevision: String(before.revision),
            evidence: JSON.stringify({ elapsedTicks, worldRevision, pose }) };
          craftAttempt = { pose, worldRevision, request };
          try { await owner.transactions.commit(request); } catch { /* The exact receipt resolves an interrupted response. */ }
          return await owner.transactions.recover(request);
        } finally {
          craftAttempt = null;
          crafting = false;
        }
      },
      async settleFishing(harvest, verifySource) {
        if (!capture || input || crafting || catchAttempt || harvest.world !== scope.worldId || harvest.profile !== scope.profileId ||
            !owner.isCurrent() || !verifySource()) return { ok: false, reason: 'input-unavailable' };
        const attempt = { verifySource, request: null };
        catchAttempt = attempt;
        try {
          const snapshot = await owner.transactions.snapshot();
          if (!snapshot.ok || !verifySource()) return { ok: false, reason: 'stale-source' };
          const request = { actorId, source: privateFishingCatchSource, attemptId: harvest.attempt,
            expectedRevision: snapshot.revision, sourceRevision: String(harvest.expectedRevision),
            evidence: JSON.stringify(harvest) };
          attempt.request = request;
          try { await owner.transactions.commit(request); } catch { /* Recover the exact receipt after an uncertain response. */ }
          return await owner.transactions.recover(request);
        } finally { catchAttempt = null; }
      },
    });
  } catch (error) {
    await close();
    throw error;
  }
}
