import { review } from '../../assets/civilization/seed32231-v55-desert-city/review.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { readVillageExtensionPlacements } from './placement-stage.mjs';
import { desertSchoolReference } from './reviewed-desert-school.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';
import { openStaffedSchool } from './staffed-school.mjs';

const { scope } = review;
const digest = JSON.parse(desertSchoolReference).digest;
const classroom = [2468, 15, 3428];
const school = 'r4:schoolhouse:desert:medium:01';
const sourceVersion = '27ae8b4099f06a2771a1563cc65db6db291e2ba9f5773393d5c9a8fb1572df8a';
export const saffrongateTeacherId = 'citizen:saffrongate-school:32231:teacher';
const title = 'Saffrongate Caravan Astronomy School';
const route = [
  [2482.5, 15, 3410.5], [2482.5, 15, 3411.5], [2482.5, 15, 3412.5], [2482.5, 15, 3413.5],
  [2482.5, 15, 3414.5], [2482.5, 15, 3415.5], [2482.5, 15, 3416.5], [2482.5, 15, 3417.5],
  [2482.5, 15, 3418.5], [2482.5, 15, 3419.5], [2482.5, 15, 3420.5], [2482.5, 15, 3421.5],
  [2482.5, 15, 3422.5], [2482.5, 15, 3423.5], [2482.5, 15, 3424.5], [2482.5, 15, 3425.5],
  [2482.5, 15, 3426.5], [2482.5, 15, 3427.5], [2482.5, 15, 3428.5], [2481.5, 15, 3428.5],
  [2480.5, 15, 3428.5], [2479.5, 15, 3428.6], [2478.5, 15, 3428.5], [2477.5, 15, 3428.5],
  [2476.5, 15, 3428.5], [2475.5, 15, 3428.5], [2474.5, 15, 3428.5], [2473.5, 15, 3428.5],
  [2472.5, 15, 3428.5], [2471.5, 15, 3428.5], [2470.5, 15, 3428.5], [2469.5, 15, 3428.5],
  [2468.5, 15, 3428.5],
];

export async function openSaffrongateTeacher({ indexedDB, storage, getWorld, readPlayer, readCitizen, isCurrent }) {
  const world = getWorld();
  const current = () => getWorld() === world && isCurrent();
  if (!current() || world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator) return null;
  const result = await readCombinedVillagePlacementReceipt({ indexedDB, reference: desertSchoolReference, isCurrent: current });
  if (!current() || !result?.ok || !result.replayed || result.receipt.revision !== 3) return null;
  const receipt = result.receipt;
  const plot = readVillageExtensionPlacements(desertSchoolReference, receipt.outcome)?.at(-1);
  if (plot?.canonicalId !== school || plot.sourceVersion !== sourceVersion || plot.turns !== 0 ||
      !plot.origin.every((coordinate, axis) => coordinate === [2459, 13, 3403][axis])) return null;

  return openStaffedSchool({
    indexedDB: mountainV8DatabaseFactory(indexedDB), storage, getWorld, readPlayer, readCitizen, isCurrent: current,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
  }, {
    placement: { scope, digest }, reference: desertSchoolReference, placementReceipt: receipt,
    teacherId: saffrongateTeacherId, displayName: 'Saffrongate Teacher', biome: 'desert', route,
    visit: { id: 'saffrongate-school', label: title, point: classroom },
    hasOriginalFittings: world => world.manual14Layer?.get([2478, 16, 3405])?.numericId === 159,
  });
}
