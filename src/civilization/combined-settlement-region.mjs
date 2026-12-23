import { bindSnowCityHillRoad } from './snow-city-service-bearing.mjs';
import { openM2World, planM2WorldChoice } from '../manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { draftVillagePlacementStorage, writeReviewedVillageSave } from './placement-save-repair.mjs';
import { openVillagePlacementStage, openVillagePlacementStageForPlans } from './placement-stage.mjs';
import { openManual14ConstructionWorldStorage } from './manual14-construction-world-storage.mjs';
import { prepareCityRoadPlacement, prepareTownRoadPlacement, prepareVillageRoadPlacement } from './road-placement.mjs';
import { inspectCombinedVillagePlacement, placeCombinedVillageCohort, placeCombinedVillagePaving } from './service-placement.mjs';
import { describeProceduralSettlement } from './settlement-identity.mjs';
import { SettlementLayoutRefusal, describeSettlementLayoutRefusal } from './settlement-fit.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from './settlement-materializer.mjs';
import { surveySettlementBatched } from './settlement-survey.mjs';
import { hearthPlotReservation } from './village-plot.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord, settlementEarthworksPlanKey } from '../persistence.mjs';

const roadBySettlement = {
  village: prepareVillageRoadPlacement,
  town: prepareTownRoadPlacement,
  city: prepareCityRoadPlacement,
};

export function prepareSurveyedRoadPlacement({ survey, world, storage, retainNaturalApproaches, verifyNavigation,
  expandedManual14Store, retainPack3Owner = false, isReserved = () => false, snowCityHillRoad }) {
  const reservations = survey.plots.map(({ candidate }) => hearthPlotReservation(candidate));
  const oasisApproach = new Set(survey.oasisAccess?.route.map(([x, , z]) => x + ',' + z));
  const reserved = (x, z) => isReserved(x, z) || oasisApproach.has(x + ',' + z) || reservations.some(check => check(x, z));
  const prepare = roadBySettlement[survey.site.classification];
  const plan = prepare({ getWorld: () => world, storage, site: survey.site,
    plots: survey.plots.map(({ candidate }) => candidate.plan), routes: survey.links, reserved,
    retainNaturalApproaches, verifyNavigation, expandedManual14Store, retainPack3Owner, snowCityHillRoad });
  return { plan, reserved };
}

/** Verify paving on the proposed construction before persisting either stage. */
export function prepareCombinedSettlementRoad(request, readback) {
  return prepareSettlementRoad(request, readback);
}

function prepareSettlementRoad({ scope, record, survey, isReserved, verifyNavigation, allowCompactPack1 = false }, readback) {
  if (!survey.isCurrent()) return { ok: false, state: 'stale-survey' };
  if (scope?.site !== survey.site.id) return { ok: false, state: 'unmatched-stage' };
  const plans = survey.plots.map(({ candidate }) => candidate.plan);
  const { stage } = openVillagePlacementStageForPlans(record, scope, plans);
  if (!stage) return { ok: false, state: 'unmatched-stage' };
  const storage = readback?.storage ?? draftVillagePlacementStorage(scope.seed, stage.staged);
  const expandedManual14Store = readback?.expandedManual14Store;
  const { world, source } = readback?.reopened ?? openM2World(storage, planM2WorldChoice(String(scope.seed)));
  if (source !== 'primary' || world.base.generationProfile?.generator !== scope.generator)
    return { ok: false, state: 'unsaved-source' };
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(stage.staged, 'pack3'),
    allowCompactPack1: readback?.allowCompactPack1 ?? allowCompactPack1, expandedManual14Store });
  const { plan } = prepareSurveyedRoadPlacement({ survey, world, storage, retainNaturalApproaches: true,
    verifyNavigation, isReserved, expandedManual14Store,snowCityHillRoad:bindSnowCityHillRoad(survey.snowCityBearing?.proof,stage), retainPack3Owner: Object.hasOwn(stage.staged, 'pack3') });
  return plan.ok ? Object.freeze({ ok: true, record: plan.record }) : plan;
}

function sameScope(first, second) {
  return first && second && first.seed === second.seed && first.generator === second.generator && first.site === second.site;
}

export async function settlementStageDigest(record) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(record));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function matchesReviewedSettlementDraft(reviewed, draft) {
  if (!sameScope(reviewed?.scope, draft?.scope) || typeof draft.record !== 'string' || typeof draft.roadRecord !== 'string')
    return false;
  const [placement, paving] = await Promise.all([settlementStageDigest(draft.record), settlementStageDigest(draft.roadRecord)]);
  return placement === reviewed.placementSha256 && paving === reviewed.pavedStageSha256;
}

/** Open a reviewed region only while both native stages match their original approval. */
export async function prepareReviewedCombinedSettlementRegion({ reviewed, ...host }, scheduling) {
  const world = host.getWorld();
  if (!world) return { ok: false, state: 'world-unavailable' };
  const scope = { seed: world.seed, generator: world.base?.generationProfile?.generator,
    site: 'civ:surface-v1:' + [world.seed, host.regionX, host.regionZ].join(':') };
  if (!reviewed?.catalog || !sameScope(reviewed.scope, scope)) return { ok: false, state: 'unreviewed-settlement-scope' };
  const ready = await prepareSettlementRegion({ ...host, catalog: reviewed.catalog }, scheduling, true);
  if (ready.state !== 'ready') return ready;
  if (!await matchesReviewedSettlementDraft(reviewed, ready)) return { ok: false, state: 'reviewed-settlement-stage-changed' };
  return ready;
}

export function prepareCombinedSettlementRegion(host, scheduling) {
  return prepareSettlementRegion(host, scheduling, false);
}

/** Prepare a new procedural region through the same staged placement and paving owners. */
export function prepareProceduralSettlementRegion(host, scheduling) {
  return prepareSettlementRegion({ ...host, requireFunctionalComposition: true, preserveBuildingCount: true, preserveOasisAccess: true,
    rankVillageFoundations: true, rankTownFoundations: true, rankCityFoundations: true,
    retryObstructedLayouts: true, retryDisconnectedTownPlot: true, retryCityResidentialReservations: true,
    verifyPavedNavigation: true }, scheduling, false);
}

// Run before admitting a normal gameplay lease for this slot.
async function prepareSettlementRegion({
  storage, indexedDB, locks, verifyWriteAuthority, buildHearthsDoorSuccessor, verifyPavedNavigation = false,
  verifyServices, manual14Expansion, resolveManual14Source, ...surveyOptions
}, scheduling, reviewed) {
  const { getWorld, regionX, regionZ, catalog } = surveyOptions;
  const world = getWorld();
  if (!world) return { ok: false, state: 'world-unavailable' };
  const { seed, base: { generationProfile } } = world;
  const identity = { seed, generator: generationProfile?.generator,
    site: 'civ:surface-v1:' + [seed, regionX, regionZ].join(':'), isolated: true };
  const terrain = world.base.authoredTerrain;
  const earthworks = terrain?.kind === 'settlement-earthworks-preview';
  if (earthworks && terrain.sites[0].site !== identity.site)
    return { ok: false, state: 'earthworks-preview-scope' };
  if (earthworks && (manual14Expansion || resolveManual14Source))
    return { ok: false, state: 'earthworks-preview-expanded-owner-unsupported' };
  const terrainPin = earthworks ? authoredTerrainSlotRecord(terrain) : null;
  const terrainStorage = earthworks ? mountainV8Storage(storage) : null;
  const isCurrent = () => getWorld() === world && (earthworks ?
    terrainStorage.getItem(authoredTerrainSlotKey(seed)) === terrainPin &&
      terrainStorage.getItem(settlementEarthworksPlanKey(seed)) === (terrain.planBytes ?? null) : verifyWriteAuthority(identity) === true);
  const status = await inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent });
  if (!status.ok || status.state !== 'empty') return status;

  async function previewLayout(survey) {
    if (earthworks && (survey.plots.some(({ candidate, entry }) =>
        !terrain.permitsLot(candidate.plan.bounds, entry, candidate.plan.turns)) ||
        survey.links.some(route => route.some(([x, ,z]) => !terrain.permitsRoad(x,z)))))
      return {ok:false,state:'earthworks-layout-outside-envelope'};
    const cohort = survey.preparePlacement();
    if (!cohort.ok) return cohort;

    // Paving uses the primary that just passed native readback in the
    // private draft. The live terrain and receipt stores are untouched.
    let readback;
    let draft;
    let materializer;
    try {
      materializer = await prepareSettlementMaterializer({ world, survey, catalog, buildHearthsDoorSuccessor });
      const scopedStorage = mountainV8Storage(storage);
      const capture = verified => { readback = verified; };
      draft = await materializer.stageForWorld(scopedStorage, {
        manual14Expansion, resolveManual14Source: reviewed ? undefined : resolveManual14Source,
      }, capture);
    } catch (error) {
      if (!surveyOptions.retryObstructedLayouts || !(error instanceof SettlementLayoutRefusal)) throw error;
      return { ok: false, state: 'construction-layout-refused', ...describeSettlementLayoutRefusal(error) };
    }
    if (!draft.ok) return draft;
    const road = prepareSettlementRoad({ ...draft, survey, isReserved: surveyOptions.isReserved,
      verifyNavigation: verifyPavedNavigation }, readback);
    if (!road.ok) return road;
    if (verifyServices) {
      const { stage } = openVillagePlacementStage(road.record, draft.scope);
      const snapshot = draftVillagePlacementStorage(draft.scope.seed, stage.staged, world.base.authoredTerrain);
      const store = readback?.expandedManual14Store;
      const port = store ? openManual14ConstructionWorldStorage(snapshot, { ...draft.scope,
        constructionFence: stage.staged.constructionFence[0], manual14: stage.staged.manual14 }) : snapshot;
      const reopened = openM2World(port, planM2WorldChoice(String(draft.scope.seed)), { authoredTerrain: world.base.authoredTerrain });
      if (reopened.source !== 'primary' || reopened.world.base.generationProfile?.generator !== draft.scope.generator)
        return { ok: false, state: 'unsaved-source' };
      mountSettlementConstruction(reopened.world, port, { includePack3: Object.hasOwn(stage.staged, 'pack3'),
        allowCompactPack1: readback?.allowCompactPack1, expandedManual14Store: store });
      const services = await verifyServices(reopened.world, survey.site, stage.plots, survey.plots, { road: stage.road, catalog });
      if (services?.ok !== true) return { ok: false, ...services, state: 'incomplete-settlement-services' };
    }
    return { ok: true, cohort, materializer, draft, road, expanded: Boolean(readback?.expandedManual14Store) };
  }

  const getCurrentWorld = () => isCurrent() ? world : null;
  let preview;
  const survey = await surveySettlementBatched({ ...surveyOptions, getWorld: getCurrentWorld },
    surveyOptions.retryObstructedLayouts ? {
      ...scheduling,
      async verifyLayout(candidate) {
        preview = await previewLayout(candidate);
        if (preview.ok) return preview;
        return { ...preview,
          retry: ['road-preflight', 'road-navigation', 'plot-changed', 'construction-layout-refused',
            'incomplete-settlement-services'].includes(preview.state) };
      },
    } : scheduling);
  if (!survey.ok) return survey;
  preview ??= await previewLayout(survey);
  if (!preview.ok) return preview;
  const { cohort, materializer, draft, road, expanded } = preview;
  if (earthworks) {
    const stage = openVillagePlacementStage(road.record, draft.scope).stage;
    return Object.freeze({ ok: true, state: 'earthworks-preview-ready', scope: draft.scope,
      terrainSha256: terrain.sites[0].sha256, staged: stage.staged, survey,
      placementSha256: await settlementStageDigest(draft.record), pavingSha256: await settlementStageDigest(road.record) });
  }
  const writeNative = reviewed || expanded ? storage => {
    const { stage } = openVillagePlacementStage(draft.record, draft.scope);
    if (!stage || !writeReviewedVillageSave(storage, stage)) throw Error('Reviewed settlement source changed');
  } : materializer.writeNative;
  const place = () => placeCombinedVillageCohort({ ...draft, cohort, storage, indexedDB, locks, pavingRecord: road.record,
    writeNative, verifyWriteAuthority: isCurrent });
  const pave = placementReceipt => placeCombinedVillagePaving({ scope: draft.scope, record: road.record,
    storage, indexedDB, locks, placementReceipt, verifyWriteAuthority: isCurrent });
  const named = surveyOptions.requireFunctionalComposition ? { settlementIdentity: describeProceduralSettlement(survey.site, survey) } : {};
  return Object.freeze({ ...draft, state: 'ready', roadRecord: road.record, survey, ...named, place, pave });
}
