import { inspectCombinedVillagePlacement } from './service-placement.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { readOrdinarySettlementIndex } from './ordinary-settlement-index.mjs';
import { settlementStageDigest } from './combined-settlement-region.mjs';
import { createShelterSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { openSealedStableShelter, sealedStableShelterDigest, SEALED_STABLE_SHELTER_SCHEMA } from './sealed-stable-shelter.mjs';

// The sole stock owner pin. Keep null until independently approved in the receiving release.
export const APPROVED_STOCK_STABLE_MANIFEST_SHA256 = '6345fa04ea25cec627f1808bfa7976aa8b7c077770e1dcfa50c09a1ad1341284';
const banks = ['base', 'profile', 'pack2', 'manual14', 'pack5', 'pack3'];
const sha = /^[0-9a-f]{64}$/;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const digest = value => settlementStageDigest(JSON.stringify(value));
const scopeMatches = (a,b) => a?.seed === b.seed && a.site === b.site && a.generator === b.generator;

/** Detached testing transport retains its separately pinned grant. */
export function openMountedSealedStableShelter(options) {
  return openMountedStableShelter(options, false);
}

/** The checked-in stock owner pin is the approving input for this transport. */
export function openStockMountedStableShelter(options) {
  if (APPROVED_STOCK_STABLE_MANIFEST_SHA256 === null) return Promise.resolve(null);
  const { world, location, indexedDB, storage, catalog, isCurrent, manifestText } = options;
  return openMountedStableShelter({
    world, location, indexedDB, storage, catalog, isCurrent, manifestText,
    expectedManifestSha256: APPROVED_STOCK_STABLE_MANIFEST_SHA256,
  }, true);
}

async function openMountedStableShelter({
  world, location, indexedDB, storage, catalog, isCurrent, manifestText, expectedManifestSha256, grants,
}, stock) {
  try {
    if ((!stock && !grants?.length) || typeof manifestText !== 'string' || !manifestText.length || manifestText.length > 160000 ||
        !sha.test(expectedManifestSha256) || !isCurrent() ||
        await settlementStageDigest(manifestText) !== expectedManifestSha256) return null;
    const manifest = JSON.parse(manifestText);
    const { receipt, roads } = manifest;
    const kind = stock ? 'mythwrought.stock-coppermarket-shelter.v1' : 'detached-loopback-shelter-pins-v1';
    const role = stock ? 'owned-animal-shelter' : 'authored-owned-animal-shelter-observation-test-only';
    if (manifest.kind !== kind || receipt.grantsAuthority !== false || receipt.role !== role ||
        !Array.isArray(roads) || roads.length < 1 || roads.length > 1500) return null;
    const { scope, plot, pair } = receipt;
    if (!scopeMatches(location?.scope, scope) ||
        !same([location.placementSha256, location.pavedStageSha256], pair) ||
        world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator) return null;
    const coordinates = roads.map(({ at, state }) => {
      if (!Array.isArray(at) || at.length !== 3 || !at.every(Number.isSafeInteger) ||
          state?.id !== VILLAGE_ROAD_PAVING_ID) throw Error('invalid paved cell');
      return at.join(',');
    });
    if (new Set(coordinates).size !== roads.length || !same(location.roads, coordinates) ||
        await digest(roads) !== receipt.roadSha256) return null;
    const entry = catalog?.get(plot.canonicalId);
    if (entry?.sourceVersion !== plot.sourceVersion || entry.biome !== 'desert' ||
        !entry.settlements?.includes('town')) return null;
    // Keep the authenticated epoch across stock scene streaming only. A real mutation never reopens it.
    const readRevision = createShelterSourceRevision(world), revision = readRevision();
    const index = () => readOrdinarySettlementIndex(storage, scope.seed, scope.generator);
    const indexed = index();
    if (!indexed?.sites.some(row => same(row, location))) return null;
    const current = () => isCurrent() === true && readRevision() === revision &&
      catalog.get(plot.canonicalId) === entry && index()?.bytes === indexed.bytes;
    const status = await inspectCombinedVillagePlacement({
      indexedDB, identity: scope, includePaving: true, isCurrent: who => current() && (!who || scopeMatches(who, scope)),
    });
    if (!current() || !status.ok || status.receipt?.revision !== 1 || status.paving?.revision !== 2 ||
        status.revision !== 2 || !same([status.placementSha256, status.pavedStageSha256], pair)) return null;
    const plots = readVillageCohortPlacements(status.receipt.request.evidence, status.receipt.outcome);
    if (!same(plots?.filter(row => row.canonicalId === plot.canonicalId), [plot])) return null;
    const approvedGrants = stock ? [await sealedStableShelterDigest(authorityFor(manifest))] : grants;
    return await bindMountedStableImage({
      world, location, plots, contract: entry.placement, storage, manifest, current, grants: approvedGrants,
    });
  } catch { return null; }
}

function authorityFor({ receipt, policy }) {
  const { scope, plot, pair } = receipt;
  const { label, floor, roofAsset, columnsByPen } = policy;
  return {
    schema: SEALED_STABLE_SHELTER_SCHEMA, kind: 'authored-two-pen-stable-shelter', classification: 'town',
    canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, origin: plot.origin, turns: plot.turns, scope,
    placementSha256: pair[0], pavedStageSha256: pair[1], placementContractSha256: receipt.contractSha256,
    shelter: { label, floor, roofAsset, columnsByPen },
  };
}

/** Component seam (no journal authority). Callers serving stock gameplay must use the mounted receiver above. */
export async function bindMountedStableImage({ world, location, plots, contract, storage, manifest, current, grants }) {
  try {
    const { receipt, roads } = manifest, { scope } = receipt;
    const readImage = () => readVillagePlacementSave(storage, scope.seed, { includePack3: true });
    const initial = readImage(), saved = JSON.stringify(initial);
    if (!current() || !banks.every(k => sha.test(receipt.pavedOwners[k]))) return null;
    if (!(await Promise.all(banks.map(async k => await digest(initial[k]) === receipt.pavedOwners[k]))).every(Boolean)) return null;
    const roadsIntact = () => roads.every(({ at, state }) => world.get(...at) === state.id && same(world.getPack2State(...at), state));
    if (!same(world.save(), JSON.parse(initial.base[0])) ||
        !same(world.pack2Snapshot(), JSON.parse(initial.pack2[0])) || !roadsIntact()) return null;
    const stillCurrent = () => current() && JSON.stringify(readImage()) === saved;
    if (!stillCurrent()) return null;
    return await openSealedStableShelter({
      world, location, plots, contract, isCurrent: stillCurrent, grants, authority: authorityFor(manifest),
    });
  } catch { return null; }
}
