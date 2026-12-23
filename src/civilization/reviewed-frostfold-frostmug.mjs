import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { frostmugWorkdayCourse } from './frostmug-citizen.mjs';
import { readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const frostfold = {
  site: 'civ:surface-v1:1518278573:-1:3',
  seed: 1518278573,
  generator: WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR,
};
const priorPlacement = '260c21f15f5f521434b77a3e186ebd800d86b169f8ae81f1362f5d896b8dcd02';
const priorPaving = '6867ef6ffb7be489b8348c0f28e1ac34a415c29092a0595dde7e424abcaa59db';
const extension = 'frostmug-v120-candidate';
const placementSha256 = '170b54c798ff55a3005905c87276c11af5267056a330d1dbbb0e6d015967ea1d';
const reference = villagePlacementReceiptReference(frostfold, placementSha256, 'extension', extension);
const origin = [-440, 8, 2782];
const approachPaving = [
  [-435, 7, 2776], [-435, 7, 2775], [-435, 7, 2774], [-434, 7, 2774], [-433, 7, 2774], [-432, 7, 2774],
];
const legacyOrigin = [-1830, 8, 425];
const counter = {
  canonicalId: 'r1:tavern:snow:small:001',
  sourceVersion: 'b8c5ce3276c99413493356438de6e5253a12f94e4fec4a924802919c099f4224',
  turns: 0, key: 'frostmug-hearth', extents: { x: 12, z: 14 },
  building: 'Frostmug Hearth', displayName: 'Frostmug Innkeeper', occupation: 'innkeeper',
  appearance: 'aw:seed-trader', floor: BLOCK.WOOD, publicCell: [5, 1, 2], publicShift: 0,
  routeOffset: frostmugWorkdayCourse.map(point => point.map((value, axis) => value - legacyOrigin[axis])),
  fixture: { at: [2, 1, 2], asset: 'pack5:086', variant: 'ledger-service', orientation: 0 },
  intents: { travel: ['walk-to-counter', 'walk-to-back-table'], rest: ['serve-at-counter', 'rest-at-back-table'] },
};

/** Attach the counter and map observation to the existing signed Frostfold extension. */
export async function openFrostfoldFrostmug(ports, { scope, placementSha256: base, pavedStageSha256 }) {
  if (scope.site !== frostfold.site || scope.seed !== frostfold.seed || scope.generator !== frostfold.generator ||
      base !== priorPlacement || pavedStageSha256 !== priorPaving || !ports.isCurrent()) return null;
  const world = ports.getWorld();
  if (world?.seed !== frostfold.seed || world.base?.generationProfile?.generator !== frostfold.generator) return null;
  const isCurrent = () => ports.isCurrent() && ports.getWorld() === world &&
    approachPaving.every(cell => world.get(...cell) === VILLAGE_ROAD_PAVING_ID);
  if (!isCurrent()) return null;
  const result = await readCombinedVillagePlacementReceipt({ indexedDB: ports.indexedDB, reference, isCurrent });
  if (!result?.ok || !result.replayed || result.receipt.revision !== 3 || !isCurrent()) return null;
  const placement = result.receipt;
  const plots = readVillageExtensionPlacements(reference, placement.outcome);
  if (plots?.length !== 8 || !plots.some(plot => plot.canonicalId === counter.canonicalId &&
      plot.sourceVersion === counter.sourceVersion && plot.turns === counter.turns &&
      plot.origin.every((value, axis) => value === origin[axis]))) return null;
  const [workplace] = await openVillageWorkplaces({ ...ports, isCurrent }, {
    scope, placement, placementSha256, extension,
  }, { biome: 'snow', contracts: [counter] });
  return workplace ?? null;
}
