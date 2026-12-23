import { BLOCK } from '../voxel.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { settlementStageDigest } from './combined-settlement-region.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';

export const reviewedCloversteadPublicanSite = 'civ:surface-v1:-1828312652:2:0';
const predecessor = '6f1fa3b8a9a87c508892caeb0ba228908391a01364bb09d181bff4f35e2c4f02';
const road = '8a5c8dcc2815b6f0279da4632846d618b814896332928b191c9b59b8b3c7daa1';
const extension = 'thistle-and-tankard';
const placementSha256 = '186bc80621856d50fc09fa6bd1a1ee3aa19e5417d585aae887a6ceef19b79b9d';

export const thistleAndTankardOriginal = Object.freeze({
  canonicalId: 'r1:tavern:temperate:small:001',
  sourceVersion: '3dede30aa91d99bc3993e422243b5e17102507101a2a8d4dcaa5580e51341bba',
  placementContractSha256: 'b5804c92829de45c2d00728ece73655938f814286615cb1db37ed11c59f6c9d0',
});

const publican = {
  canonicalId: thistleAndTankardOriginal.canonicalId, sourceVersion: thistleAndTankardOriginal.sourceVersion,
  key: extension, building: 'Thistle and Tankard', displayName: 'Cloverstead Publican',
  occupation: 'publican', registryGeneration: 'civ-cloverstead-tavern-publican',
  turns: 0, extents: { x: 12, z: 13 }, floor: BLOCK.WOOD,
  // The authored north-side wall bars the conventional rear counter stance.
  route: [[5, 1, 4], [5, 1, 3], [4, 1, 3], [3, 1, 3], [2, 1, 3]],
  publicCell: [4, 1, 3], publicShift: 0,
  fixtures: [
    { at: [2, 1, 2], asset: 'pack5:086', variant: 'ledger-service', orientation: 0 },
    { at: [7, 1, 2], asset: 'pack5:090', variant: 'ashstone-bake-oven', orientation: 0 },
  ],
  intents: { travel: ['walk-to-tavern-counter', 'return-to-taproom'],
    rest: ['staff-tavern-counter', 'attend-taproom'] },
};

export async function openCloversteadPublican(ports, baseline) {
  const { scope, isCurrent } = { scope: baseline.scope, isCurrent: ports.isCurrent };
  if (scope.site !== reviewedCloversteadPublicanSite || baseline.placementSha256 !== predecessor ||
      baseline.pavedStageSha256 !== road || !isCurrent()) return null;
  const reference = villagePlacementReceiptReference(scope, placementSha256, 'extension', extension);
  const result = await readCombinedVillagePlacementReceipt({ indexedDB: ports.indexedDB, reference, isCurrent });
  if (!result?.ok || !result.replayed || result.receipt.revision !== 3 || !isCurrent()) return null;
  const [workplace] = await openVillageWorkplaces(ports, {
    scope, placement: result.receipt, placementSha256, extension,
  }, { biome: 'temperate', contracts: [publican] });
  return workplace ?? null;
}

// The ordinary owner supplies a placement/road pair from inspectCombinedVillagePlacement and the
// current verified production catalog. The old reviewed extension remains a separate lane.
export async function openOrdinaryThistleAndTankard(ports, receipts, catalog) {
  const { scope, placement, paving, placementSha256, pavedStageSha256 } = receipts;
  const world = ports.getWorld();
  const isCurrent = () => ports.isCurrent() && ports.getWorld() === world;
  if (scope?.site === reviewedCloversteadPublicanSite || settlementClassForSite(scope?.site) !== 'village' ||
      scope.site.split(':')[2] !== String(scope.seed) || world?.seed !== scope.seed ||
      world.base?.generationProfile?.generator !== scope.generator || !isCurrent()) return null;
  if (![placementSha256, pavedStageSha256].every(digest => /^[a-f0-9]{64}$/.test(digest ?? ''))) return null;
  const reference = villagePlacementReceiptReference(scope, placementSha256);
  const roadReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  if (placement?.claim !== scope.site || placement.revision !== 1 || placement.request?.evidence !== reference ||
      placement.request.expectedRevision !== 0 || paving?.claim !== scope.site + ':road' || paving.revision !== 2 ||
      paving.request?.expectedRevision !== placement.revision || paving.request.evidence !== roadReference ||
      paving.outcome !== roadReference) return null;
  const plots = readVillageCohortPlacements(reference, placement.outcome);
  const originals = plots?.filter(plot => plot.canonicalId === publican.canonicalId);
  if (originals?.length !== 1 || originals[0].sourceVersion !== publican.sourceVersion ||
      originals[0].turns !== publican.turns) return null;
  const entry = catalog?.get(publican.canonicalId);
  if (entry?.canonicalId !== publican.canonicalId || entry.sourceVersion !== publican.sourceVersion ||
      entry.category !== 'tavern' || entry.biome !== 'temperate' || !entry.settlements?.includes('village') ||
      !entry.placement || await settlementStageDigest(JSON.stringify(entry.placement)) !==
        thistleAndTankardOriginal.placementContractSha256 || !isCurrent()) return null;
  const [workplace] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome: 'temperate', contracts: [publican] });
  return workplace ?? null;
}
