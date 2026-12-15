import { observeExpeditionIsland } from '../veilreach-expansion/frontier-expedition-quests.mjs';
import { mountedArchipelagoStructure, observeArchipelagoStructure } from '../veilreach-expansion/frontier-archipelago-structures.mjs';
import { inspectMountedFrontierCaveRelic, mountedFrontierCaveRelic } from '../veilreach-expansion/frontier-cave-relics.mjs';
import { observeMountedFrontierCavern } from '../veilreach-expansion/frontier-caverns.mjs';
import { frontierProgressAchievements } from '../veilreach-expansion/frontier-progress-achievements.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { frontierRouteGeneration } from './frontier-route-owner.mjs';
import { openFrontierBrushObservation } from './frontier-ashlar-observation.mjs';

export const frontierLandmarkGeneration = 'adventure:frontier-landmarks';
const actorId = 'player:veilreach';
const spanKind = 'frontier-route-segment-completed', islandKind = 'frontier-site-visited';
const structureKind = 'frontier-structure-observed', cavernKind = 'frontier-cavern-observed';
const caveRelicKind = 'frontier-cavern-relic-recovered';
const landmarkAwards = frontierProgressAchievements.filter(({ requires }) =>
  requires.some(({ kind }) => kind === structureKind || kind === cavernKind));
const landmarkAwardIds = new Set(landmarkAwards.map(({ id }) => id));
export const isFrontierLandmarkAward = id => landmarkAwardIds.has(id);

export async function openFrontierLandmarkOwner({ indexedDB, world, readPlayer, resident, isCurrent, readRoutes, readSight, readAshlarBrush }) {
  const base = world.base ?? world, archipelago = base.celestialFrontierArchipelago;
  const structure = mountedArchipelagoStructure(world), cavern = base.celestialFrontierCavern;
  const kind = structure ? structureKind : cavernKind;
  const source = structure?.structure.id ?? cavern?.id;
  const definition = landmarkAwards.find(({ requires }) => requires.some(row => row.kind === kind && row.source === source));
  const profile = base.upperSourceProfile, sourceVersion = profile?.sourceVersion;
  const profileId = base.generationProfile?.generator;
  if (!archipelago || !sourceVersion || !profileId || !isCurrent()) return null;
  const geography = { archipelago, get: (...cell) => base.naturalAndLandmarkBlock(...cell) };
  const caveRelic = structure ? null : mountedFrontierCaveRelic(world);
  if (!definition && !caveRelic) return null;
  const scope = { worldId: 'world:' + base.seed, profileId, generation: frontierLandmarkGeneration };
  const actorScope = { ...scope, actorId };
  const requiredIsland = definition?.requires.find(row => row.kind === islandKind);
  const island = archipelago.islands.find(row => 'veilreach:island:' + row.id === requiredIsland?.source);
  if (requiredIsland && !island) return null;
  const requiredSpan = definition?.requires.find(row => row.kind === spanKind);
  const landmark = { kind, source, point: structure?.structure.point ?? cavern.landmark.point };
  const sites = island ? [{ kind: islandKind, source: requiredIsland.source, point: [island.x, island.floor + 1, island.z] }, landmark] :
    [landmark];
  const relicSite = caveRelic ? { kind: caveRelicKind, source: caveRelic.id, point: caveRelic.cell } : null;
  const siteFor = id => relicSite?.source === id ? relicSite : sites.find(site => site.source === id);
  const observedLandmarks = ids => ids.filter(id => id !== relicSite?.source);
  const text = JSON.stringify;

  function approachedViaSpan() {
    if (!requiredSpan) return true;
    const routes = readRoutes?.(), owner = routes?.scope;
    return owner?.worldId === scope.worldId && owner.profileId === profileId && owner.actorId === actorId &&
      owner.generation === frontierRouteGeneration && routes.sourceVersion === sourceVersion &&
      routes.receipts.some(row => row.kind === spanKind && row.source === requiredSpan.source);
  }
  function observe(site) {
    const player = readPlayer();
    if (!player) return false;
    if (site.kind === caveRelicKind) {
      const witness = inspectMountedFrontierCaveRelic(caveRelic, world, player, resident, readSight?.());
      return witness?.id === site.source && text(witness.cell) === text(site.point);
    }
    if (site === landmark && !approachedViaSpan()) return false;
    const witness = site.kind === islandKind ? observeExpeditionIsland(geography, world, player, resident) :
      site.kind === structureKind ? observeArchipelagoStructure(structure, world, player, resident) :
        observeMountedFrontierCavern(world, player, resident);
    return witness?.id === site.source && text(witness.point) === text(site.point);
  }
  function decodeState(raw) {
    const ids = JSON.parse(raw);
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length) return null;
    const observed = observedLandmarks(ids);
    return observed.every((id, index) => id === sites[index]?.source) ? ids : null;
  }
  function requestFor(site, revision) {
    return { actorId, source: site.kind, sourceRevision: sourceVersion, attemptId: site.source,
      expectedRevision: revision, evidence: text(site) };
  }
  const matches = (request, expected) => Object.keys(expected).every(key => request[key] === expected[key]);
  let pending = false, receipts = [];
  const store = await openGameplayTransactions({ indexedDB, scope, initialState: '[]', canInitialize: isCurrent,
    readContext: () => ({ ...actorScope, mode: 'survival', active: isCurrent(), writable: isCurrent() }),
    validateState: raw => Boolean(decodeState(raw)),
    commitGuard: caveRelic ? (_prior, _next, request) => request?.source !== caveRelicKind || observe(relicSite) : undefined,
    plan(request, raw) {
      const ids = decodeState(raw);
      const site = request.source === caveRelicKind ? relicSite : sites[observedLandmarks(ids).length];
      if (!pending || !site || ids.includes(site.source) || !matches(request, requestFor(site, ids.length)) || !observe(site)) return null;
      return { claim: site.source, state: text([...ids, site.source]), outcome: request.evidence };
    },
  });

  async function refresh() {
    const snapshot = await store.snapshot();
    if (!snapshot.ok) return false;
    const { state, receipts: events } = JSON.parse(snapshot.raw), ids = decodeState(state);
    if (!ids || events.length !== ids.length) return false;
    for (const [index, receipt] of events.entries()) {
      const site = siteFor(ids[index]), expected = requestFor(site, index);
      if (receipt.revision !== index + 1 || receipt.claim !== site.source || receipt.outcome !== expected.evidence ||
          !matches(receipt.request, expected)) return false;
    }
    receipts = Object.freeze(events.map(({ claim, revision }) =>
      Object.freeze({ kind: siteFor(claim).kind, source: claim, revision })));
    return true;
  }
  try {
    const loaded = await store.read();
    if (!loaded.ok && loaded.reason === 'missing-profile') await store.initialize();
    if (!await refresh()) throw Error('Frontier landmarks could not be recovered');
  } catch (error) {
    store.close();
    throw error;
  }

  let brush = null, brushRecoveryError = null;
  try {
    brush = await openFrontierBrushObservation({ indexedDB, world, isCurrent, readPlayer, resident,
      readSight, readAshlarBrush, landmarkGeneration: frontierLandmarkGeneration,
      readInscription: () => receipts.find(row => row.source === landmark.source) });
  } catch (error) {
    brushRecoveryError = String(error?.message || error);
  }

  const nextLandmark = () => sites[receipts.filter(row => row.kind !== caveRelicKind).length];
  const relicRecovered = () => receipts.some(row => row.kind === caveRelicKind);
  function record(site) {
    if (pending || !isCurrent() || !site || receipts.some(row => row.source === site.source) || !observe(site)) return null;
    const request = requestFor(site, receipts.length);
    pending = true;
    return store.commit(request).catch(() => store.recover(request)).then(async result =>
      await refresh() && result.ok && (!result.replayed || site === relicSite)).finally(() => { pending = false; });
  }
  return Object.freeze({
    readEvidence: () => isCurrent() ? { scope: actorScope, sourceVersion, receipts } : null,
    brushAvailable: () => brush?.available() === true,
    brushInscription: () => brush?.record() ?? null,
    readBrushEvidence: () => brush?.read() ?? null,
    brushRecoveryError: () => isCurrent() ? brushRecoveryError : null,
    advance: () => {
      const site = nextLandmark();
      return site?.kind === islandKind || site?.kind === cavernKind ? record(site) : null;
    },
    inspect: () => {
      const site = nextLandmark();
      return site?.kind === structureKind ? record(site) : null;
    },
    collectible: () => !pending && isCurrent() && relicSite && !relicRecovered() && observe(relicSite) ? caveRelic : null,
    takeRelic: () => record(relicSite),
    readLore: () => caveRelic && relicRecovered() ?
      { name: 'Frontier cave relics', entries: [{ name: caveRelic.name, text: caveRelic.use }] } : null,
    dispose() { brush?.dispose(); store.close(); },
  });
}
