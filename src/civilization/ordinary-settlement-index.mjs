import { worldSlotKey } from '../seeds.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';

const indexKey = seed => worldSlotKey(seed) + '-civ-ordinary-sites-v1';
const digestPattern = /^[a-f0-9]{64}$/;
const cellPattern = /^-?\d+,-?\d+,-?\d+$/;

/** Called after normal New World has a verified save. */
export function enableOrdinarySettlementSlot(storage, seed, generator) {
  const key = indexKey(seed);
  if (storage.getItem(key) !== null) return;
  const bytes = JSON.stringify({ generator, sites: [] });
  storage.setItem(key, bytes);
  if (storage.getItem(key) !== bytes) throw Error('The ordinary settlement index could not be saved');
}

function parseOrdinarySettlementIndex(bytes, seed, generator) {
  try {
    const index = JSON.parse(bytes);
    if (index?.generator !== generator || !Array.isArray(index.sites)) return null;
    const ids = new Set();
    for (const row of index.sites) {
      const { scope, name, placementSha256, pavedStageSha256, roads } = row;
      if (scope?.seed !== seed || scope.generator !== generator || !settlementLandmarkId(scope.site) ||
          !scope.site.startsWith('civ:surface-v1:' + seed + ':') || ids.has(scope.site) ||
          typeof name !== 'string' || !/^[A-Za-z]{1,48}$/.test(name) ||
          !digestPattern.test(placementSha256) || !digestPattern.test(pavedStageSha256) ||
          !Array.isArray(roads) || !roads.length || !roads.every(cell => cellPattern.test(cell))) return null;
      ids.add(scope.site);
    }
    return { bytes, sites: index.sites };
  } catch { return null; }
}

export function readOrdinarySettlementIndex(storage, seed, generator) {
  try {
    return parseOrdinarySettlementIndex(storage.getItem(indexKey(seed)), seed, generator);
  } catch { return null; }
}

export async function describeOrdinarySettlementLocation(ready, scope, catalog) {
  const [{ openVillagePlacementStage }, { settlementStageDigest },
    { approvesOrdinaryWhitehook, includesWhitehookProvision, openFrostfoldWhitehookProvision }] = await Promise.all([
    import('./placement-stage.mjs'), import('./combined-settlement-region.mjs'), import('./reviewed-frostfold-whitehook.mjs'),
  ]);
  const { stage } = openVillagePlacementStage(ready.roadRecord, scope);
  const name = ready.settlementIdentity?.name;
  if (!stage?.road?.length || !name || ready.settlementIdentity.id !== scope.site) return null;
  if (includesWhitehookProvision(stage.plots) && !await approvesOrdinaryWhitehook(scope,stage.plots,catalog)) {
    const offer = await openFrostfoldWhitehookProvision({ scope, record: ready.record, roadRecord: ready.roadRecord });
    return offer?.name === name ? { ...offer, scope } : null;
  }
  const [placementSha256, pavedStageSha256] = await Promise.all([
    settlementStageDigest(ready.record), settlementStageDigest(ready.roadRecord),
  ]);
  return { scope, name, placementSha256, pavedStageSha256, roads: stage.road.map(cell => cell.at.join(',')) };
}

/** The original startup lease owns updates to this world-local index. */
export function storeOrdinarySettlementLocation(storage, location) {
  const { scope } = location;
  const index = readOrdinarySettlementIndex(storage, scope.seed, scope.generator);
  if (!index) return false;
  const previous = index.sites.filter(row => row.scope.site !== scope.site);
  const next = JSON.stringify({ generator: scope.generator, sites: [...previous, location] });
  if (!parseOrdinarySettlementIndex(next, scope.seed, scope.generator)) return false;
  const key = indexKey(scope.seed);
  if (storage.getItem(key) !== index.bytes) return false;
  storage.setItem(key, next);
  return storage.getItem(key) === next;
}

export async function verifyOrdinarySettlementLocation(indexedDB, location, isCurrent, readCatalog) {
  const [{ inspectCombinedVillagePlacement }, { readVillageCohortPlacements },
    { approvesOrdinaryWhitehook, includesWhitehookProvision, matchesFrostfoldWhitehookLocation, matchesFrostfoldWhitehookReceipts }] = await Promise.all([
    import('./service-placement.mjs'), import('./placement-stage.mjs'), import('./reviewed-frostfold-whitehook.mjs'),
  ]);
  const result = await inspectCombinedVillagePlacement({
    indexedDB, identity: location.scope, isCurrent, includePaving: true,
  });
  if (!isCurrent(location.scope) || !result.paving || result.placementSha256 !== location.placementSha256 ||
      result.pavedStageSha256 !== location.pavedStageSha256) return false;
  const plots = readVillageCohortPlacements(result.receipt.request.evidence, result.receipt.outcome);
  if(!includesWhitehookProvision(plots)||matchesFrostfoldWhitehookLocation(location)&&matchesFrostfoldWhitehookReceipts({scope:location.scope,placement:result.receipt,paving:result.paving}))return true;
  const approved=await approvesOrdinaryWhitehook(location.scope,plots,await Promise.resolve().then(readCatalog).catch(()=>null));
  return approved&&isCurrent(location.scope)===true;
}

/** Recover an interrupted original placement only from its exact saved stage pair. */
export async function recoverOrdinarySettlementPlacement(host, locations, catalog) {
  const [{ recoverReviewedVillagePlacement }, { matchesReviewedSettlementDraft }, { openVillagePlacementStage },
    { approvesOrdinaryWhitehook, includesWhitehookProvision, matchesFrostfoldWhitehookLocation, openFrostfoldWhitehookProvision }] = await Promise.all([
    import('./service-placement.mjs'), import('./combined-settlement-region.mjs'), import('./placement-stage.mjs'),
    import('./reviewed-frostfold-whitehook.mjs'),
  ]);
  return recoverReviewedVillagePlacement({ ...host, async verifyReview({ scope, record, pavingRecord }) {
    const location = locations.find(row => row.scope.site === scope.site);
    if (!location) return false;
    const classification = settlementClassForSite(scope.site);
    if (!classification) return false;
    const { stage } = openVillagePlacementStage(pavingRecord, scope);
    if (includesWhitehookProvision(stage?.plots) && !await approvesOrdinaryWhitehook(scope,stage.plots,catalog)) return matchesFrostfoldWhitehookLocation(location) &&
      Boolean(await openFrostfoldWhitehookProvision({ scope, record, roadRecord: pavingRecord }));
    if (!stage || !await matchesReviewedSettlementDraft(location, { scope, record, roadRecord: pavingRecord })) return false;
    return Boolean(stage.plots.every(plot => {
      const entry = catalog.get(plot.canonicalId);
      return entry?.sourceVersion === plot.sourceVersion && entry.settlements?.includes(classification) &&
        entry.placement?.orientations.includes(plot.turns);
    }) && JSON.stringify(stage.road.map(cell => cell.at.join(','))) === JSON.stringify(location.roads));
  } });
}
