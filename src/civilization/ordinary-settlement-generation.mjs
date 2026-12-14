import { prepareProceduralSettlementRegion } from './combined-settlement-region.mjs';
import { createHearthRoofScreen } from './hearth-materializer.mjs';
import { withReviewedSettlementStartup } from './placement-owner.mjs';
import { villagePlacementStageScope } from './placement-stage.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionAt } from './site-discovery.mjs';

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
export function prepareExploredSettlement({
  getWorld, regionX, regionZ, catalog, residentCapacity, buildHearthsDoorSuccessor,
  storage, indexedDB, locks, verifyWriteAuthority, acceptsSite, verifyServices,
}, scheduling) {
  const world = getWorld();
  const site = world && discoverProceduralSettlementSite(world, regionX, regionZ);
  if (!site || !acceptsSite(site)) return Promise.resolve({ ok: false, state: 'unsuitable-site' });
  const screenPoses = site.biome !== 'desert';
  const roof = screenPoses ? createHearthRoofScreen(catalog, buildHearthsDoorSuccessor) : null;
  return prepareProceduralSettlementRegion({ getWorld, regionX, regionZ, catalog, residentCapacity, buildHearthsDoorSuccessor,
    storage, indexedDB, locks, verifyWriteAuthority,
    isGeographicallyEligible: entry => entry.biome === site.biome,
    rankExactVillageFoundations: screenPoses,
    ...(roof ? { verifyPlot: roof.verifyPlot } : {}),
    verifyServices,
  }, roof ? { ...scheduling, preparePlot: roof.preparePlot } : scheduling);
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
