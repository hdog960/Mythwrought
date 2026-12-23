import { runtimeSectionForY } from '../world-height.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { BLOCK } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const appearance = 'aw:root-archivist';
const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === appearance);
export const schoolWorkdayIntents = Object.freeze({
  travel: Object.freeze(['walk-to-classroom', 'return-to-teacher-area']),
  rest: Object.freeze(['teach-in-classroom', 'prepare-at-teacher-area']),
});

export async function openStaffedSchool({ indexedDB, storage, scope, getWorld, readPlayer, readCitizen, isCurrent },
  { placement, reference, placementReceipt, teacherId, displayName, biome, visit, route, hasOriginalFittings, scopeToSite = false }) {
  const world = getWorld();
  const current = () => getWorld() === world && isCurrent();
  if (!current()) return null;
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY });
  const readRevision = createMobSourceRevision(world);
  const [x, feet, z] = visit.point;
  const floor = world.get(x, feet - 1, z);
  if (![BLOCK.WOOD, BLOCK.STONE].includes(floor)) return null;
  let checked, clear = false;
  const routeClear = () => {
    if (!current()) return false;
    const revision = readRevision();
    if (checked !== revision) {
      clear = hasOriginalFittings(world) && route.every(point => query.grounded(point, species.body));
      checked = revision;
    }
    return clear;
  };
  const classroom = route.at(-1);
  const citizen = await openWorkplaceCitizen({
    indexedDB, storage, scope, placement, reference, placementReceipt, isCurrent: current,
    registryGeneration: teacherId, workplace: teacherId, displayName, appearance, biome,
    shifts: [route.slice(1), route.slice(0, -1).reverse()], participates: routeClear,
    assignment: { id: teacherId, occupation: 'teacher', home: route[0], classroom, placement: placement.digest },
    intents: schoolWorkdayIntents, scopeToSite,
  });
  if (!citizen || !current()) return null;
  return { citizens: [citizen], observe() {
    const teacher = readCitizen(teacherId);
    const actor = teacher?.actor;
    if (!routeClear() || teacher?.intent !== schoolWorkdayIntents.rest[0] || actor?.grounded !== true) return null;
    const [x, feet, z] = actor.position;
    if (Math.floor(x) !== Math.floor(classroom[0]) || Math.abs(feet - classroom[1]) > .025 ||
        Math.floor(z) !== Math.floor(classroom[2])) return null;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point: visit.point, floor,
      source: { id: visit.id, label: visit.label } })?.read() ?? null;
  } };
}
