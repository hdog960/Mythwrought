import { allowsNewAlphaBuilding } from './alpha-building-scope.mjs';
import { snowCityServices, staffsEveryCityRole } from './city-capability.mjs';
import { prepareProceduralSettlementRegion } from './combined-settlement-region.mjs';
import { createHearthRoofScreen } from './hearth-materializer.mjs';
import { withReviewedSettlementStartup } from './placement-owner.mjs';
import { villagePlacementStageScope } from './placement-stage.mjs';
import { createCityPlotBudgetScreen } from './settlement-materializer.mjs';
import { createSettlementBearingTerrainReader } from './settlement-foundation-centers.mjs';
import { supportsStockPack3RoofInstancing } from '../builder-assets/pack3-live.mjs';
import { MANUAL14_EXPANDED_MAX_ROWS } from '../builder-assets/manual14-expanded-documents.mjs';
import { civilizationBiomes, createRegionalBearingReader, proceduralSettlementSites, readSettlementPlotBearing,
  settlementBiomeAt, settlementRegionAt } from './site-discovery.mjs';

const retryableLayouts = new Set(['incomplete-settlement', 'incomplete-settlement-functions', 'incomplete-settlement-housing',
  'disconnected-settlement', 'incomplete-settlement-services', 'construction-layout-refused', 'road-preflight', 'road-navigation']);
const regionalSiteAttempts = 3;

/** Biomes worth a site survey before the catalog loads. The production rules still decide each site. */
export function ordinaryDiscoveryBiomes(classification, snowServices = snowCityServices) {
  if (classification === 'village') return civilizationBiomes;
  return classification === 'city' && staffsEveryCityRole(snowServices) ? ['desert', 'snow'] : ['desert'];
}

/** Region admission starts with a resident, grounded Survival player. */
export function observeOrdinarySettlementRegion(world, pose, isResident) {
  if (!world || pose?.onGround !== true || pose.creative !== false || typeof isResident !== 'function') return null;
  const { x, feet, z } = pose;
  if (![x, feet, z].every(Number.isFinite) || !isResident(x, feet, z)) return null;
  const region = settlementRegionAt(x, z);
  if (!region) return null;
  const columnX = Math.floor(x), columnZ = Math.floor(z);
  const bearing = readSettlementPlotBearing(world, columnX, columnZ, settlementBiomeAt(columnX, columnZ, world.seed));
  if (!bearing || bearing.water || Math.abs(feet - bearing.topY - 1) >= .04) return null;
  return region;
}

/** Draft on the active terrain. A later exclusive owner commits the original pair. */
export async function prepareExploredSettlement({
  getWorld, regionX, regionZ, catalog, residentCapacity, buildHearthsDoorSuccessor,
  storage, indexedDB, locks, verifyWriteAuthority, acceptsSite, verifyServices, manual14Expansion, resolveManual14Source,
}, scheduling) {
  const world = getWorld();
  if (!world) return { ok: false, state: 'unsuitable-site' };
  const candidates = proceduralSettlementSites(world, regionX, regionZ);
  const site = candidates.next().value;
  if (!site || !acceptsSite(site)) return { ok: false, state: 'unsuitable-site' };
  const forest = site.biome === 'enchanted-forest';
  const forestVillage = forest && site.classification === 'village';
  const hasRegionalAlternates = forest || site.biome === 'desert' && site.classification !== 'village';
  const openBearing = hasRegionalAlternates ? createRegionalBearingReader(world, regionX, regionZ, site.biome) : null;
  const readBearingTerrain = openBearing ? createSettlementBearingTerrainReader(world, openBearing) : undefined;
  const screenPoses = site.biome !== 'desert' || site.classification !== 'village';
  const roof = { allowRoofInstancing: supportsStockPack3RoofInstancing(world) };
  const plotBudget = site.classification === 'city' ? createCityPlotBudgetScreen(catalog, buildHearthsDoorSuccessor,
    { ...roof, allowCompactPack1: world.manual14Layer?.allowCompactPack1 === true,
      ...((manual14Expansion || typeof resolveManual14Source === 'function') && { manual14Capacity: MANUAL14_EXPANDED_MAX_ROWS }) }) :
    screenPoses ? createHearthRoofScreen(catalog, buildHearthsDoorSuccessor, roof) : null;
  let approachRefusal = false, footingRefusal = false, foundationBudgetRefusal = false, mountainBearingRefusal = false;
  const prepareAt = (siteCandidate, budget = plotBudget, widerForestDistricts = false, terrain = {}) =>
    prepareProceduralSettlementRegion({
      getWorld, regionX, regionZ, siteCandidate, catalog, residentCapacity, buildHearthsDoorSuccessor,
      storage, indexedDB, locks, verifyWriteAuthority, manual14Expansion, resolveManual14Source,
      isGeographicallyEligible: entry => entry.biome === site.biome && allowsNewAlphaBuilding(entry),
      rankExactVillageFoundations: screenPoses,
      ...(budget ? { verifyPlot: budget.verifyPlot, screenPlotPose: budget.screenPose ?? budget.verifyPose } : {}), verifyServices,
      ...(openBearing ? { observeBearingColumn: openBearing(), readBearingTerrain } : {}),
      ...(widerForestDistricts ? { surveyForestDistricts: true, populationBeforeInfill: true } : {}),
      ...terrain,
      onPlotSurvey({ placed, centers, refusals }) {
        approachRefusal ||= (refusals.road ?? 0) > 0;
        footingRefusal ||= (refusals['foundation-depth'] ?? 0) + (refusals['surface-rise'] ?? 0) > 0;
        foundationBudgetRefusal ||= (refusals['foundation-budget'] ?? 0) > 0;
        mountainBearingRefusal ||= site.biome === 'mountain' && !placed &&
          (centers === 0 || (refusals['plot-surface'] ?? 0) > 0);
      },
    }, budget ? { ...scheduling, preparePlot: budget.preparePlot } : scheduling);
  let siteCandidate = 0;
  let activeBudget = plotBudget;
  let result = await prepareAt(siteCandidate);
  // Preserve the existing Desert Village search. A verified section refusal can
  // retry the same natural site using the shared exact roof pose screen.
  if (!screenPoses && result.state === 'construction-layout-refused' && result.sectionKey &&
      result.reason === 'Pack 3 physical chunk GPU budget exceeded' && getWorld() === world) {
    activeBudget = createHearthRoofScreen(catalog, buildHearthsDoorSuccessor, roof);
    approachRefusal = false;
    footingRefusal = false;
    foundationBudgetRefusal = false;
    mountainBearingRefusal = false;
    result = await prepareAt(siteCandidate, activeBudget);
  }
  // The regional identity and class remain fixed while a refused placement checks another natural site.
  for (let index = 1; hasRegionalAlternates && index < regionalSiteAttempts && retryableLayouts.has(result.state); index++) {
    if (getWorld() !== world) return { ok: false, state: 'stale-world' };
    const alternate = candidates.next().value;
    if (!alternate || alternate.biome !== site.biome || alternate.classification !== site.classification || !acceptsSite(alternate)) break;
    siteCandidate = index;
    activeBudget = plotBudget;
    approachRefusal = false;
    footingRefusal = false;
    foundationBudgetRefusal = false;
    mountainBearingRefusal = false;
    result = await prepareAt(siteCandidate);
  }
  // Preserve every successful district. Once a natural Forest Village is one
  // lot short, resume with its wider, region-bounded bearing and housing search.
  const oneLotMissing = draft => draft.state === 'incomplete-settlement' && draft.plotsFound + 1 === draft.minimum;
  const widerForestDistricts = forestVillage && oneLotMissing(result);
  if (widerForestDistricts) {
    if (getWorld() !== world) return { ok: false, state: 'stale-world' };
    approachRefusal = false;
    footingRefusal = false;
    foundationBudgetRefusal = false;
    mountainBearingRefusal = false;
    result = await prepareAt(siteCandidate, plotBudget, true);
  }
  // Only retry a nearly complete natural layout with a measured terrain failure.
  // A pending sidecar cannot authorize changes to potentially occupied terrain.
  const missingLots = result.state === 'incomplete-settlement' ? result.minimum - result.plotsFound : 0;
  const adaptEntranceTerrain = approachRefusal && oneLotMissing(result);
  const nearbyCompletion = missingLots === 1 || (site.classification === 'city' && missingLots === 2);
  const adaptFootingTerrain = footingRefusal && nearbyCompletion;
  const adaptFootprintTerrain = nearbyCompletion &&
    (approachRefusal || footingRefusal || foundationBudgetRefusal || mountainBearingRefusal);
  if ((adaptEntranceTerrain || adaptFootingTerrain || adaptFootprintTerrain) &&
      world.manual14Layer && world.pack3Runtime && world.pack5Layer) {
    if (getWorld() !== world) return { ok: false, state: 'stale-world' };
    if (adaptEntranceTerrain || adaptFootingTerrain) {
      result = await prepareAt(siteCandidate, activeBudget, widerForestDistricts, { adaptEntranceTerrain, adaptFootingTerrain });
      if (result.state !== 'incomplete-settlement') return result;
    }
    if (adaptFootprintTerrain && getWorld() === world)
      return prepareAt(siteCandidate, activeBudget, widerForestDistricts, { adaptEntranceTerrain, adaptFootingTerrain, adaptFootprintTerrain });
  }
  return result;
}

export async function commitExploredSettlement(ready, { locks, verifyWriteAuthority, beforePlacement = () => true }) {
  if (ready?.state !== 'ready' || !ready.survey.isCurrent()) return { ok: false, state: 'stale-survey' };
  const identity = villagePlacementStageScope(ready.record);
  if (!identity || ready.scope.site !== identity.site || !verifyWriteAuthority(identity))
    return { ok: false, state: 'placement-authority' };
  return withReviewedSettlementStartup(identity.seed, async () => {
    if (!ready.survey.isCurrent() || !verifyWriteAuthority(identity)) return { ok: false, state: 'stale-survey' };
    if (await beforePlacement(identity) !== true) return { ok: false, state: 'location-save' };
    if (!ready.survey.isCurrent() || !verifyWriteAuthority(identity)) return { ok: false, state: 'stale-survey' };
    const placement = await ready.place();
    if (!placement.ok) return placement;
    const paving = await ready.pave(placement.receipt);
    if (!paving.ok) return paving;
    return { ok: true, state: 'placed', identity, placement: placement.receipt, paving: paving.receipt };
  }, locks);
}
