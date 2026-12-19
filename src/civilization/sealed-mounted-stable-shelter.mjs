import { inspectCombinedVillagePlacement } from './service-placement.mjs';
import { readVillageCohortPlacements } from './placement-stage.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { readOrdinarySettlementIndex } from './ordinary-settlement-index.mjs';
import { settlementStageDigest } from './combined-settlement-region.mjs';
import { createShelterSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { openSealedStableShelter, SEALED_STABLE_SHELTER_SCHEMA } from './sealed-stable-shelter.mjs';

const banks = ['base', 'profile', 'pack2', 'manual14', 'pack5', 'pack3'];
const sha = /^[0-9a-f]{64}$/;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const digest = value => settlementStageDigest(JSON.stringify(value));
const scopeMatches = (a,b) => a?.seed === b.seed && a.site === b.site && a.generator === b.generator;

/** Detached read port for an exact stock placed+paved Town. No caller-supplied receipt verifier and no writes. */
export async function openMountedSealedStableShelter({
  world, location, indexedDB, storage, catalog, isCurrent, manifestText, expectedManifestSha256, grants,
}) {
  try {
    // Grant list is trusted caller configuration, never read from catalog/manifest/save. Default stays closed.
    if (!grants?.length || typeof manifestText !== 'string' || !manifestText.length || manifestText.length > 160000 ||
        !sha.test(expectedManifestSha256) || !isCurrent() ||
        await settlementStageDigest(manifestText) !== expectedManifestSha256) return null;
    const manifest = JSON.parse(manifestText);
    const { receipt, policy, roads } = manifest;
    if (manifest.kind !== 'detached-loopback-shelter-pins-v1' ||
        receipt.grantsAuthority !== false || receipt.role !== 'authored-owned-animal-shelter-observation-test-only' ||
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
    return await bindMountedStableImage({ world, location, plots, contract: entry.placement, storage, manifest, current, grants });
  } catch { return null; }
}

/** Component seam (no journal authority). Callers serving stock gameplay must use the mounted receiver above. */
export async function bindMountedStableImage({ world, location, plots, contract, storage, manifest, current, grants }) {
  try {
    const { receipt, policy, roads } = manifest, { scope, plot, pair } = receipt;
    const readImage = () => readVillagePlacementSave(storage, scope.seed, { includePack3: true });
    const initial = readImage(), saved = JSON.stringify(initial);
    if (!current() || !banks.every(k => sha.test(receipt.pavedOwners[k]))) return null;
    if (!(await Promise.all(banks.map(async k => await digest(initial[k]) === receipt.pavedOwners[k]))).every(Boolean)) return null;
    const roadsIntact = () => roads.every(({ at, state }) => world.get(...at) === state.id && same(world.getPack2State(...at), state));
    if (!same(world.save(), JSON.parse(initial.base[0])) ||
        !same(world.pack2Snapshot(), JSON.parse(initial.pack2[0])) || !roadsIntact()) return null;
    const stillCurrent = () => current() && JSON.stringify(readImage()) === saved;
    if (!stillCurrent()) return null;
    return await openSealedStableShelter({ world, location, plots, contract, isCurrent: stillCurrent, grants, authority: {
      schema: SEALED_STABLE_SHELTER_SCHEMA, kind:'authored-two-pen-stable-shelter', classification:'town',
      canonicalId:plot.canonicalId, sourceVersion:plot.sourceVersion, origin:plot.origin, turns:plot.turns, scope,
      placementSha256:pair[0], pavedStageSha256:pair[1], placementContractSha256:receipt.contractSha256,
      shelter: { label:policy.label, floor:policy.floor, roofAsset:policy.roofAsset, columnsByPen:policy.columnsByPen },
    } });
  } catch { return null; }
}
