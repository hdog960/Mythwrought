import { createHarvestActivity, HARVEST_VERSION } from '../age-of-harvest/activity.mjs';
import { buttonMushroomGeneration, buttonMushroomInstancePrefix, buttonMushroomItem, buttonMushroomScene,
  readOriginalButtonMushroom } from '../age-of-harvest/button-mushroom-sites.mjs';
import { findHarvestItem } from '../age-of-harvest/item-catalog.mjs';
import { craftPreview } from '../age-of-artifice/cp/craft.mjs';
import { trailRationRecipe } from '../age-of-endurance/approved-starter-recipes.mjs';
import { starterConsumables } from '../age-of-endurance/starter-consumables.mjs';
import { ENDURANCE_V1 } from '../age-of-endurance/state.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { privateHandcraftOutcome } from './private-inventory-ports.mjs';
import { createFieldEndurancePlans, fieldMetabolismSource, maxFieldActivityMs, projectFieldEndurance } from './private-field-endurance.mjs';
import { settlementCellProtected } from '../civilization/site-discovery.mjs';

const actorId = 'player:field-harvest';
const source = 'harvest:foraging:button-mushroom';
const item = findHarvestItem(buttonMushroomItem);
const ration = starterConsumables.find(entry => entry.id === trailRationRecipe.outputs[0].itemId);
const recipe = trailRationRecipe;
const ingredientQuantity = recipe.ingredients[0].quantity;
const maxClaims = 2048;
export const buttonMushroomCrafts = Object.freeze({ recipes: Object.freeze([recipe]), items: Object.freeze([item, ration]) });
export const trailRationSupply = Object.freeze({ itemId: ration.id, capacity: ENDURANCE_V1.capacity });
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export async function openButtonMushroomForaging({ indexedDB, world, readHit, readCraftPose, readRevision, isCurrent }) {
  const scope = { worldId: 'world:' + world.seed, profileId: world.base.generationProfile.generator,
    generation: buttonMushroomGeneration };
  const originalSites = new Map();
  function readSite(id) {
    if (originalSites.has(id)) return originalSites.get(id);
    const site = readOriginalButtonMushroom(world, id);
    if (site) {
      if (originalSites.size >= maxClaims) originalSites.delete(originalSites.keys().next().value);
      originalSites.set(id, site);
    }
    return site;
  }
  const endurance = createFieldEndurancePlans(scope, actorId, ration);
  let depleted = new Set(), revision = 0, pending = null, craftAttempt = null, inFlight = false, inventory = null;
  let idleMs = 0, walkMs = 0, savedState = null, endurancePreview = null, metabolismIntent = null, eatIntent = null;

  const craftAttemptId = before => before.prepared ?
    'field:trail-ration:inventory-' + before.inventory.revision : 'field:trail-ration:1';
  function inventoryState(revision, mushrooms, meals, prepared) {
    return { revision, stock: { ...(mushrooms ? { [item.id]: mushrooms } : {}), ...(meals ? { [ration.id]: meals } : {}) },
      capacity: { [item.id]: item.stackMax, ...(prepared ? { [ration.id]: ration.stackMax } : {}) } };
  }
  const initialState = JSON.stringify({ collected: [], inventory: inventoryState(0, 0, 0, false) });
  function collect(before, site) {
    const { inventory } = before;
    const mushrooms = (inventory.stock[item.id] ?? 0) + 1;
    if (mushrooms > item.stackMax) return null;
    return JSON.stringify({ ...before, collected: [...before.collected, site.id], inventory:
      inventoryState(inventory.revision + 1, mushrooms, inventory.stock[ration.id] ?? 0, before.prepared) });
  }
  function identity(site) {
    return { world: scope.worldId, profile: scope.profileId, actor: actorId, attempt: site.id,
      source: buttonMushroomScene, kind: 'foraging', cell: site.cell };
  }
  function observation(attempt) {
    const site = readSite(attempt.attempt);
    const hit = site && !depleted.has(site.instanceKey) && readHit();
    if (!hit || hit.instanceKey !== site.instanceKey || hit.sceneId !== buttonMushroomScene) return null;
    const [x, y, z] = site.cell;
    if (settlementCellProtected(world, x, y, z) || settlementCellProtected(world, x, y - 1, z)) return null;
    return { ...identity(site), revision: readRevision(), distance: hit.distance, durationMs: 500,
      // The original scene ray already verified the natural, resident,
      // unedited supports and discarded hits behind native terrain.
      resident: true, creative: false, placed: false, allowed: true, protected: false, natural: true,
      eligible: true, toolEligible: true, available: true, obstructed: false, sourceClass: 'fungal', harvestable: true };
  }
  function evidence(site, sourceRevision) {
    return JSON.stringify({ version: HARVEST_VERSION, ...identity(site), expectedRevision: sourceRevision,
      outcome: 'harvest-request' });
  }
  function outcome(site) {
    return JSON.stringify({ kind: 'harvest-collected', sourceId: site.instanceKey, itemId: item.id, quantity: 1 });
  }
  function craftEvidence(pose, terrainRevision) {
    return JSON.stringify({ elapsedTicks: recipe.durationTicks, terrainRevision, pose });
  }
  function atCraftPose(pose, terrainRevision) {
    return isCurrent() && terrainRevision === readRevision() && same(pose, readCraftPose());
  }
  function planCraft(request, before) {
    const { inventory } = before;
    const attempt = craftAttemptId(before);
    const { pose, terrainRevision } = JSON.parse(request.evidence);
    if (request.actorId !== actorId || request.attemptId !== attempt || request.sourceRevision !== String(inventory.revision) ||
        !Array.isArray(pose) || pose.length !== 3 || !pose.every(Number.isFinite) ||
        !Number.isSafeInteger(terrainRevision) || terrainRevision < 0 || request.evidence !== craftEvidence(pose, terrainRevision)) return null;
    const crafted = craftPreview({ ...inventory, capacity: { ...inventory.capacity, [ration.id]: ration.stackMax }, applied: [] },
      { authority: 'isolated-preview', expectedRevision: inventory.revision, transactionId: attempt, recipeId: recipe.id,
        stationRef: recipe.stationRef, elapsedTicks: recipe.durationTicks }, [recipe], [item.id, ration.id]);
    if (!crafted.ok) return null;
    const next = inventoryState(crafted.state.revision, crafted.state.stock[item.id], crafted.state.stock[ration.id], true);
    return { claim: 'craft:' + attempt, state: JSON.stringify({ ...before, inventory: next, prepared: true }),
      outcome: privateHandcraftOutcome(recipe, next) };
  }

  const beginActivity = () => createHarvestActivity({ observe: observation, submit: request => { pending = request; } });
  let activity = beginActivity();
  const owner = await openGameplayTransactions({ indexedDB, scope, readContext: () => ({
    ...scope, actorId, mode: 'survival', writable: isCurrent(), active: isCurrent(),
  }), canInitialize: isCurrent, initialState,
  validateState(raw) {
    const { collected, inventory, survival } = JSON.parse(raw);
    if (!Array.isArray(collected) || collected.length > maxClaims || new Set(collected).size !== collected.length ||
        !collected.every(id => readSite(id))) return false;
    const mushrooms = inventory?.stock?.[item.id] ?? 0, meals = inventory?.stock?.[ration.id] ?? 0;
    const crafted = (collected.length - mushrooms) / ingredientQuantity, consumed = crafted - meals;
    if (![mushrooms, meals, crafted, consumed].every(value => Number.isSafeInteger(value) && value >= 0) ||
        mushrooms > item.stackMax || meals > ration.stackMax) return false;
    const base = { collected, inventory: inventoryState(collected.length + crafted + consumed, mushrooms, meals, crafted > 0) };
    if (crafted) base.prepared = true;
    if (survival) {
      if (!crafted || !endurance.valid(survival)) return false;
      base.survival = survival;
    }
    if (consumed) {
      if (!survival) return false;
      base.rationConsumed = true;
    }
    return raw === JSON.stringify(base);
  },
  plan(request, raw) {
    if (request.source === fieldMetabolismSource)
      return same(request, metabolismIntent) ? endurance.metabolism(request, raw) : null;
    if (request.source === ration.id)
      return eatIntent && same(request, eatIntent.request) && atCraftPose(eatIntent.pose, eatIntent.terrainRevision) ?
        endurance.consume(request, raw) : null;
    const before = JSON.parse(raw);
    if (request.source === recipe.id) {
      return craftAttempt && same(request, craftAttempt.request) && atCraftPose(craftAttempt.pose, craftAttempt.terrainRevision) ?
        planCraft(request, before) : null;
    }
    const site = readSite(request.attemptId);
    const { collected } = before;
    if (!pending || !site || collected.includes(site.id) || request.source !== source ||
        request.sourceRevision !== String(pending.expectedRevision) || request.evidence !== evidence(site, pending.expectedRevision) ||
        !same(pending, JSON.parse(request.evidence)) || observation(pending)?.revision !== pending.expectedRevision) return null;
    const next = collect(before, site);
    return next ? { claim: site.id, state: next, outcome: outcome(site) } : null;
  } });

  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return false;
    const saved = JSON.parse(snapshot.raw);
    const previousHits = new Set();
    let replayedState = initialState, settledMetabolism = null;
    for (const row of saved.receipts) {
      const q = row.request;
      if (q.source === fieldMetabolismSource || q.source === ration.id) {
        const plan = q.source === ration.id ? endurance.consume(q, replayedState) : endurance.metabolism(q, replayedState);
        if (!plan || row.claim !== plan.claim || row.outcome !== plan.outcome) return false;
        if (metabolismIntent && q.attemptId === metabolismIntent.attemptId && same(q, metabolismIntent))
          settledMetabolism = JSON.parse(q.evidence);
        replayedState = plan.state;
        continue;
      }
      if (q.source === recipe.id) {
        const plan = planCraft(q, JSON.parse(replayedState));
        if (!plan || row.claim !== plan.claim || row.outcome !== plan.outcome) return false;
        replayedState = plan.state;
        continue;
      }
      const site = readSite(q.attemptId), epoch = Number(q.sourceRevision);
      if (!site || !Number.isSafeInteger(epoch) || epoch < 0 || String(epoch) !== q.sourceRevision ||
          previousHits.has(site.instanceKey) || row.claim !== site.id || q.source !== source || q.actorId !== actorId ||
          q.evidence !== evidence(site, epoch) || row.outcome !== outcome(site)) return false;
      previousHits.add(site.instanceKey);
      replayedState = collect(JSON.parse(replayedState), site);
      if (!replayedState) return false;
    }
    if (replayedState !== saved.state) return false;
    depleted = previousHits;
    revision = saved.revision;
    savedState = JSON.parse(saved.state);
    inventory = savedState.inventory;
    if (settledMetabolism) {
      idleMs -= settledMetabolism.idleMs;
      walkMs -= settledMetabolism.walkMs;
      metabolismIntent = null;
    }
    endurancePreview = null;
    return true;
  }
  try {
    const check = await owner.read();
    if (!check.ok && (check.reason !== 'missing-profile' || !(await owner.initialize()).ok) || !await refresh())
      throw Error('Foraging records unavailable');
  } catch (error) {
    owner.close();
    throw error;
  }

  function readEndurance() {
    if (endurancePreview) return endurancePreview;
    const saved = endurance.read(savedState);
    endurancePreview = projectFieldEndurance(saved, idleMs, walkMs) ?? saved;
    return endurancePreview;
  }
  async function commitAndRecover(request) {
    try { await owner.commit(request); } catch { /* Recover the exact request after an uncertain response. */ }
    const result = await owner.recover(request);
    return await refresh() && result.ok;
  }
  async function saveMetabolism() {
    while (idleMs || walkMs) {
      if (!metabolismIntent) {
        const survival = endurance.read(savedState);
        metabolismIntent = { actorId, source: fieldMetabolismSource, attemptId: endurance.metabolismAttempt(survival.revision),
          expectedRevision: revision, sourceRevision: String(survival.revision),
          evidence: endurance.metabolismEvidence(idleMs, walkMs) };
      }
      try { await owner.commit(metabolismIntent); }
      catch { /* The exact attempt may already be durable. */ }
      // Only a verified snapshot may retire an interval from the active tally.
      // A failed read keeps the original request even if more time accrues.
      if (!await refresh().catch(() => false)) return false;
      if (metabolismIntent) {
        metabolismIntent = null;
        return false;
      }
    }
    return true;
  }

  return {
    inventory: () => structuredClone(inventory),
    endurance: readEndurance,
    recordActivity(milliseconds, moving) {
      if (!savedState.prepared || inFlight) return false;
      const elapsed = Math.min(milliseconds, maxFieldActivityMs - idleMs - walkMs);
      if (elapsed <= 0) return false;
      if (moving) walkMs += elapsed;
      else idleMs += elapsed;
      endurancePreview = null;
      return idleMs + walkMs === maxFieldActivityMs;
    },
    async flushActivity() {
      if (!savedState.prepared || !idleMs && !walkMs) return true;
      if (inFlight || !isCurrent()) return false;
      inFlight = true;
      try { return await saveMetabolism(); }
      finally { inFlight = false; }
    },
    isDepleted: key => depleted.has(key),
    start(hit, now) {
      if (inFlight || hit?.sceneId !== buttonMushroomScene ||
          !hit.instanceKey?.startsWith(buttonMushroomInstancePrefix)) return false;
      const coordinates = hit.instanceKey.slice(buttonMushroomInstancePrefix.length).replaceAll(',', ':');
      const site = readSite('harvest:button-mushroom:' + coordinates);
      return site?.instanceKey === hit.instanceKey && activity.start(identity(site), now).ok;
    },
    working: () => !inFlight && activity.snapshot() !== null,
    async advance(now) {
      if (inFlight || !activity.snapshot()) return null;
      const progress = activity.advance(now);
      if (!progress.ok || progress.stage !== 'ready') return progress.ok ? null : progress;
      if (!activity.finish(now).ok || !pending) return { ok: false };
      inFlight = true;
      try {
        const request = { actorId, source, attemptId: pending.attempt, expectedRevision: revision,
          sourceRevision: String(pending.expectedRevision), evidence: JSON.stringify(pending) };
        return await commitAndRecover(request) ? { ok: true, count: depleted.size } : { ok: false };
      } finally {
        inFlight = false;
        pending = null;
        activity = beginActivity();
      }
    },
    async craft(recipeId) {
      const pose = readCraftPose();
      if (recipeId !== recipe.id || !pose || inFlight || activity.snapshot() || !isCurrent() ||
          (inventory.stock[item.id] ?? 0) < ingredientQuantity) return false;
      const terrainRevision = readRevision();
      inFlight = true;
      try {
        for (let tick = 0; tick < recipe.durationTicks; tick++) {
          await new Promise(ready => requestAnimationFrame(ready));
          if (!atCraftPose(pose, terrainRevision)) return false;
        }
        const request = { actorId, source: recipe.id, attemptId: craftAttemptId(savedState), expectedRevision: revision,
          sourceRevision: String(inventory.revision), evidence: craftEvidence(pose, terrainRevision) };
        craftAttempt = { request, pose, terrainRevision };
        return await commitAndRecover(request);
      } finally { craftAttempt = null; inFlight = false; }
    },
    async eat() {
      const pose = readCraftPose();
      if (!pose || inFlight || activity.snapshot() || !isCurrent() ||
          !inventory.stock[ration.id] || readEndurance().food === ENDURANCE_V1.capacity) return false;
      const terrainRevision = readRevision();
      inFlight = true;
      try {
        if (!await saveMetabolism() || !atCraftPose(pose, terrainRevision)) return false;
        const request = { actorId, source: ration.id, attemptId: endurance.consumptionAttempt(savedState), expectedRevision: revision,
          sourceRevision: String(inventory.revision), evidence: endurance.consumptionEvidence(savedState) };
        eatIntent = { request, pose, terrainRevision };
        return await commitAndRecover(request);
      } finally { eatIntent = null; inFlight = false; }
    },
    dispose() { owner.close(); },
  };
}
