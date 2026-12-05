import { createHarvestActivity, HARVEST_VERSION } from '../age-of-harvest/activity.mjs';
import { buttonMushroomGeneration, buttonMushroomItem, buttonMushroomScene } from '../age-of-harvest/button-mushroom-sites.mjs';
import { findHarvestItem } from '../age-of-harvest/item-catalog.mjs';
import { craftPreview } from '../age-of-artifice/cp/craft.mjs';
import { trailRationRecipe } from '../age-of-endurance/approved-starter-recipes.mjs';
import { starterConsumables } from '../age-of-endurance/starter-consumables.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { privateHandcraftOutcome } from './private-inventory-ports.mjs';

const actorId = 'player:field-harvest';
const source = 'harvest:foraging:button-mushroom';
const item = findHarvestItem(buttonMushroomItem);
const ration = starterConsumables.find(entry => entry.id === trailRationRecipe.outputs[0].itemId);
const recipe = trailRationRecipe;
const craftId = 'field:trail-ration:1';
export const buttonMushroomCrafts = Object.freeze({ recipes: Object.freeze([recipe]), items: Object.freeze([item, ration]) });
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export async function openButtonMushroomForaging({ indexedDB, world, sites, readHit, readCraftPose, readRevision, isCurrent }) {
  const scope = { worldId: 'world:' + world.seed, profileId: world.base.generationProfile.generator,
    generation: buttonMushroomGeneration };
  const byKey = new Map(sites.map(site => [site.instanceKey, site]));
  const byId = new Map(sites.map(site => [site.id, site]));
  let known = new Set(), revision = 0, pending = null, craftAttempt = null, inFlight = false, inventory = null;

  function state(collected, prepared = false) {
    const count = collected.length;
    const stock = count ? { [item.id]: count } : {};
    const capacity = { [item.id]: item.stackMax };
    if (!prepared) return JSON.stringify({ collected, inventory: { revision: count, stock, capacity } });
    const crafted = craftPreview({ revision: count, stock, capacity: { ...capacity, [ration.id]: ration.stackMax }, applied: [] },
      { authority: 'isolated-preview', expectedRevision: count, transactionId: craftId, recipeId: recipe.id,
        stationRef: recipe.stationRef, elapsedTicks: recipe.durationTicks }, [recipe], [item.id, ration.id]);
    if (!crafted.ok) return null;
    const nextStock = Object.fromEntries(Object.entries(crafted.state.stock).filter(([, quantity]) => quantity > 0));
    return JSON.stringify({ collected, inventory: { revision: crafted.state.revision, stock: nextStock,
      capacity: crafted.state.capacity }, prepared: true });
  }
  function identity(site) {
    return { world: scope.worldId, profile: scope.profileId, actor: actorId, attempt: site.id,
      source: buttonMushroomScene, kind: 'foraging', cell: site.cell };
  }
  function observation(attempt) {
    const site = byId.get(attempt.attempt);
    const hit = site && !known.has(site.id) && readHit();
    if (!hit || hit.instanceKey !== site.instanceKey || hit.sceneId !== buttonMushroomScene) return null;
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
    if (!craftAttempt || before.prepared || !same(request, craftAttempt.request) ||
        !atCraftPose(craftAttempt.pose, craftAttempt.terrainRevision)) return null;
    const next = state(before.collected, true);
    return next ? { claim: 'craft:' + craftId, state: next, outcome: privateHandcraftOutcome(recipe, JSON.parse(next).inventory) } : null;
  }

  const beginActivity = () => createHarvestActivity({ observe: observation, submit: request => { pending = request; } });
  let activity = beginActivity();
  const owner = await openGameplayTransactions({ indexedDB, scope, readContext: () => ({
    ...scope, actorId, mode: 'survival', writable: isCurrent(), active: isCurrent(),
  }), canInitialize: isCurrent, initialState: state([]),
  validateState(raw) {
    const { collected, prepared } = JSON.parse(raw);
    return Array.isArray(collected) && collected.length <= sites.length && new Set(collected).size === collected.length &&
      collected.every(id => byId.has(id)) && raw === state(collected, prepared === true);
  },
  plan(request, raw) {
    const before = JSON.parse(raw);
    if (request.source === recipe.id) return planCraft(request, before);
    const site = byId.get(request.attemptId);
    const { collected } = before;
    if (!pending || !site || before.prepared || collected.includes(site.id) || request.source !== source ||
        request.sourceRevision !== String(pending.expectedRevision) || request.evidence !== evidence(site, pending.expectedRevision) ||
        !same(pending, JSON.parse(request.evidence)) || observation(pending)?.revision !== pending.expectedRevision) return null;
    return { claim: site.id, state: state([...collected, site.id]), outcome: outcome(site) };
  } });

  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return false;
    const saved = JSON.parse(snapshot.raw);
    const ids = [];
    let prepared = false;
    for (const row of saved.receipts) {
      const q = row.request;
      if (q.source === recipe.id) {
        const next = state(ids, true);
        const { pose, terrainRevision } = JSON.parse(q.evidence);
        if (prepared || !next || q.actorId !== actorId || q.attemptId !== craftId || row.claim !== 'craft:' + craftId ||
            q.sourceRevision !== String(ids.length) || !Array.isArray(pose) || pose.length !== 3 || !pose.every(Number.isFinite) ||
            !Number.isSafeInteger(terrainRevision) || terrainRevision < 0 || q.evidence !== craftEvidence(pose, terrainRevision) ||
            row.outcome !== privateHandcraftOutcome(recipe, JSON.parse(next).inventory)) return false;
        prepared = true;
        continue;
      }
      const site = byId.get(q.attemptId), epoch = Number(q.sourceRevision);
      if (!site || !Number.isSafeInteger(epoch) || epoch < 0 || String(epoch) !== q.sourceRevision ||
          prepared || row.claim !== site.id || q.source !== source || q.actorId !== actorId ||
          q.evidence !== evidence(site, epoch) || row.outcome !== outcome(site)) return false;
      ids.push(site.id);
    }
    if (state(ids, prepared) !== saved.state) return false;
    known = new Set(ids);
    revision = saved.revision;
    inventory = JSON.parse(saved.state).inventory;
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

  return {
    inventory: () => structuredClone(inventory),
    isDepleted(key) { return known.has(byKey.get(key)?.id); },
    start(hit, now) {
      const site = byKey.get(hit.instanceKey);
      return !inFlight && site && activity.start(identity(site), now).ok;
    },
    working: () => !inFlight && activity.snapshot() !== null,
    async advance(now) {
      if (inFlight || !activity.snapshot()) return null;
      const progress = activity.advance(now);
      if (!progress.ok || progress.stage !== 'ready') return progress.ok ? null : progress;
      if (!activity.finish(now).ok || !pending) return { ok: false };
      inFlight = true;
      try {
        const site = byId.get(pending.attempt);
        const committed = await owner.commit({ actorId, source, attemptId: site.id, expectedRevision: revision,
          sourceRevision: String(pending.expectedRevision), evidence: JSON.stringify(pending) });
        return await refresh() && committed.ok ? { ok: true, count: known.size } : { ok: false };
      } finally {
        inFlight = false;
        pending = null;
        activity = beginActivity();
      }
    },
    async craft(recipeId) {
      const pose = readCraftPose();
      if (recipeId !== recipe.id || !pose || inFlight || activity.snapshot() || !isCurrent() ||
          (inventory.stock[item.id] ?? 0) < recipe.ingredients[0].quantity) return false;
      const terrainRevision = readRevision();
      inFlight = true;
      try {
        for (let tick = 0; tick < recipe.durationTicks; tick++) {
          await new Promise(ready => requestAnimationFrame(ready));
          if (!atCraftPose(pose, terrainRevision)) return false;
        }
        const request = { actorId, source: recipe.id, attemptId: craftId, expectedRevision: revision,
          sourceRevision: String(inventory.revision), evidence: craftEvidence(pose, terrainRevision) };
        craftAttempt = { request, pose, terrainRevision };
        try { await owner.commit(request); } catch { /* Recover the exact request after an uncertain response. */ }
        const result = await owner.recover(request);
        return await refresh() && result.ok;
      } finally { craftAttempt = null; inFlight = false; }
    },
    dispose() { owner.close(); },
  };
}
