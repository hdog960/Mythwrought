import { BLOCK } from '../voxel.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';

const site = 'civ:surface-v1:-1828312652:2:0';
const predecessor = '6f1fa3b8a9a87c508892caeb0ba228908391a01364bb09d181bff4f35e2c4f02';
const road = '8a5c8dcc2815b6f0279da4632846d618b814896332928b191c9b59b8b3c7daa1';
const extension = 'thistle-and-tankard';
const placementSha256 = '186bc80621856d50fc09fa6bd1a1ee3aa19e5417d585aae887a6ceef19b79b9d';

const publican = {
  canonicalId: 'r1:tavern:temperate:small:001',
  sourceVersion: '3dede30aa91d99bc3993e422243b5e17102507101a2a8d4dcaa5580e51341bba',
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
  if (scope.site !== site || baseline.placementSha256 !== predecessor ||
      baseline.pavedStageSha256 !== road || !isCurrent()) return null;
  const reference = villagePlacementReceiptReference(scope, placementSha256, 'extension', extension);
  const result = await readCombinedVillagePlacementReceipt({ indexedDB: ports.indexedDB, reference, isCurrent });
  if (!result?.ok || !result.replayed || result.receipt.revision !== 3 || !isCurrent()) return null;
  const [workplace] = await openVillageWorkplaces(ports, {
    scope, placement: result.receipt, placementSha256, extension,
  }, { biome: 'temperate', contracts: [publican] });
  return workplace ?? null;
}
