import { createHarvestActivity, HARVEST_VERSION } from '../age-of-harvest/activity.mjs';
import { buttonMushroomGeneration, buttonMushroomItem, buttonMushroomScene } from '../age-of-harvest/button-mushroom-sites.mjs';
import { findHarvestItem } from '../age-of-harvest/item-catalog.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';

const actorId = 'player:field-harvest';
const source = 'harvest:foraging:button-mushroom';
const item = findHarvestItem(buttonMushroomItem);
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export async function openButtonMushroomForaging({ indexedDB, world, sites, readHit, readRevision, isCurrent }) {
  const scope = { worldId: 'world:' + world.seed, profileId: world.base.generationProfile.generator,
    generation: buttonMushroomGeneration };
  const byKey = new Map(sites.map(site => [site.instanceKey, site]));
  const byId = new Map(sites.map(site => [site.id, site]));
  let known = new Set(), revision = 0, pending = null, inFlight = false;

  function state(collected) {
    const count = collected.length;
    return JSON.stringify({ collected, inventory: { revision: count, stock: count ? { [item.id]: count } : {},
      capacity: { [item.id]: item.stackMax } } });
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

  const beginActivity = () => createHarvestActivity({ observe: observation, submit: request => { pending = request; } });
  let activity = beginActivity();
  const owner = await openGameplayTransactions({ indexedDB, scope, readContext: () => ({
    ...scope, actorId, mode: 'survival', writable: isCurrent(), active: isCurrent(),
  }), canInitialize: isCurrent, initialState: state([]),
  validateState(raw) {
    const { collected } = JSON.parse(raw);
    return Array.isArray(collected) && collected.length <= sites.length && new Set(collected).size === collected.length &&
      collected.every(id => byId.has(id)) && raw === state(collected);
  },
  plan(request, raw) {
    const site = byId.get(request.attemptId);
    const collected = JSON.parse(raw).collected;
    if (!pending || !site || collected.includes(site.id) || request.source !== source ||
        request.sourceRevision !== String(pending.expectedRevision) || request.evidence !== evidence(site, pending.expectedRevision) ||
        !same(pending, JSON.parse(request.evidence)) || observation(pending)?.revision !== pending.expectedRevision) return null;
    return { claim: site.id, state: state([...collected, site.id]), outcome: outcome(site) };
  } });

  async function refresh() {
    const snapshot = await owner.snapshot();
    if (!snapshot.ok) return false;
    const saved = JSON.parse(snapshot.raw);
    const ids = [];
    for (const row of saved.receipts) {
      const q = row.request, site = byId.get(q.attemptId), epoch = Number(q.sourceRevision);
      if (!site || !Number.isSafeInteger(epoch) || epoch < 0 || String(epoch) !== q.sourceRevision ||
          row.claim !== site.id || q.source !== source || q.actorId !== actorId ||
          q.evidence !== evidence(site, epoch) || row.outcome !== outcome(site)) return false;
      ids.push(site.id);
    }
    if (state(ids) !== saved.state) return false;
    known = new Set(ids);
    revision = saved.revision;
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
    dispose() { owner.close(); },
  };
}
