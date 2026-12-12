import { review } from '../../assets/civilization/seed32231-v55-desert-city/review.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { BLOCK } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageExtensionPlacements } from './placement-stage.mjs';
import { desertSchoolReference } from './reviewed-desert-school.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const { scope } = review;
const digest = JSON.parse(desertSchoolReference).digest;
const classroom = [2468, 15, 3428];
const school = 'r4:schoolhouse:desert:medium:01';
const sourceVersion = '27ae8b4099f06a2771a1563cc65db6db291e2ba9f5773393d5c9a8fb1572df8a';
export const saffrongateTeacherId = 'citizen:saffrongate-school:32231:teacher';
const title = 'Saffrongate Caravan Astronomy School';
const appearance = 'aw:root-archivist';
const { body } = ELDERWOOD_WORKERS.find(({ id }) => id === appearance).species;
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

  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const readRevision = createMobSourceRevision(world);
  const floor = world.get(classroom[0], classroom[1] - 1, classroom[2]);
  if (![BLOCK.WOOD, BLOCK.STONE].includes(floor)) return null;
  let checked, clear = false;
  const routeClear = () => {
    if (!current()) return false;
    const revision = readRevision();
    if (checked !== revision) {
      clear = world.manual14Layer?.get([2478, 16, 3405])?.numericId === 159 &&
        route.every(point => query.grounded(point, body));
      checked = revision;
    }
    return clear;
  };
  const teaching = 'teach-in-classroom';
  const citizen = await openWorkplaceCitizen({
    indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
    placement: { scope, digest }, reference: desertSchoolReference, placementReceipt: receipt, isCurrent: current,
    registryGeneration: saffrongateTeacherId, workplace: saffrongateTeacherId,
    displayName: 'Saffrongate Teacher', appearance, biome: 'desert',
    shifts: [route.slice(1), route.slice(0, -1).reverse()], participates: routeClear,
    assignment: { id: saffrongateTeacherId, occupation: 'teacher', home: route[0], classroom: route.at(-1), placement: digest },
    intents: { travel: ['walk-to-classroom', 'return-to-teacher-area'], rest: [teaching, 'prepare-at-teacher-area'] },
  });
  if (!citizen || !current()) return null;
  return { citizens: [citizen], observe() {
    const teacher = readCitizen(saffrongateTeacherId);
    const actor = teacher?.actor;
    if (!routeClear() || teacher?.intent !== teaching || actor?.grounded !== true) return null;
    const [x, feet, z] = actor.position;
    if (Math.floor(x) !== classroom[0] || Math.abs(feet - classroom[1]) > .025 || Math.floor(z) !== classroom[2]) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point: classroom, floor,
      source: { id: 'saffrongate-school', label: title } })?.read() ?? null;
  } };
}
