import { review } from '../../assets/civilization/seed32231-v55-desert-city/review.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { matchesServiceFloor, observeGroundedService } from './grounded-service-visit.mjs';
import { inspectOriginalGroundedInstitutionCourse } from './original-library-course.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { desertSchoolReference } from './reviewed-desert-school.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';
import { settlementLandmarkId } from './settlement-identity.mjs';
import { openStaffedSchool } from './staffed-school.mjs';

const { scope } = review;
const originalOrigin = [2459, 13, 3403];
const school = 'r4:schoolhouse:desert:medium:01';
const sourceVersion = '27ae8b4099f06a2771a1563cc65db6db291e2ba9f5773393d5c9a8fb1572df8a';
export const saffrongateTeacherId = 'citizen:saffrongate-school:32231:teacher';
const route = [
  [23.5, 2, 7.5], [23.5, 2, 8.5], [23.5, 2, 9.5], [23.5, 2, 10.5],
  [23.5, 2, 11.5], [23.5, 2, 12.5], [23.5, 2, 13.5], [23.5, 2, 14.5],
  [23.5, 2, 15.5], [23.5, 2, 16.5], [23.5, 2, 17.5], [23.5, 2, 18.5],
  [23.5, 2, 19.5], [23.5, 2, 20.5], [23.5, 2, 21.5], [23.5, 2, 22.5],
  [23.5, 2, 23.5], [23.5, 2, 24.5], [23.5, 2, 25.5], [22.5, 2, 25.5],
  [21.5, 2, 25.5], [20.5, 2, 25.6], [19.5, 2, 25.5], [18.5, 2, 25.5],
  [17.5, 2, 25.5], [16.5, 2, 25.5], [15.5, 2, 25.5], [14.5, 2, 25.5],
  [13.5, 2, 25.5], [12.5, 2, 25.5], [11.5, 2, 25.5], [10.5, 2, 25.5],
  [9.5, 2, 25.5],
];

export function inspectOrdinarySaffrongateSchool(world, blueprint, plot) {
  if (plot.canonicalId !== school || plot.sourceVersion !== sourceVersion || plot.turns !== 0) return null;
  const at = local => local.map((value, axis) => value + plot.origin[axis]);
  const workday = inspectOriginalGroundedInstitutionCourse(world, blueprint, plot, 'teacher-area', 'classroom');
  const study = inspectOriginalGroundedInstitutionCourse(world, blueprint, plot, 'classroom', 'astronomy-library');
  return workday && study && world.manual14Layer?.get(at([19, 3, 2]))?.numericId === 159 &&
    matchesServiceFloor(world, at([25, 2, 42]), BLOCK.WOOD) ? { workday, study } : null;
}

export async function openSaffrongateTeacher(ports) {
  const world = ports.getWorld();
  const current = () => ports.getWorld() === world && ports.isCurrent();
  if (!current() || world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator) return null;
  const result = await readCombinedVillagePlacementReceipt({ indexedDB: ports.indexedDB, reference: desertSchoolReference, isCurrent: current });
  if (!current() || !result?.ok || !result.replayed || result.receipt.revision !== 3) return null;
  const { receipt } = result;
  const plot = readVillageExtensionPlacements(desertSchoolReference, receipt.outcome)?.at(-1);
  if (!plot?.origin.every((coordinate, axis) => coordinate === originalOrigin[axis])) return null;
  return openPlacedSchool({ ...ports, isCurrent: current }, { scope, plot, receipt, reference: desertSchoolReference,
    digest: JSON.parse(desertSchoolReference).digest, teacherId: saffrongateTeacherId });
}

export function openOrdinarySaffrongateSchool(ports, { scope, placement, paving, placementSha256 }) {
  if (!paving || !/^[a-f0-9]{64}$/.test(placementSha256 ?? '')) return null;
  const reference = villagePlacementReceiptReference(scope, placementSha256, 'placement');
  if (placement?.request.evidence !== reference) return null;
  const plot = readVillageCohortPlacements(reference, placement.outcome)?.find(row => row.canonicalId === school);
  return openPlacedSchool(ports, { scope, plot, receipt: placement, reference, digest: placementSha256,
    teacherId: scope.site + ':saffrongate:teacher', ordinary: true });
}

async function openPlacedSchool({ indexedDB, storage, getWorld, readPlayer, readSchoolPlayer = readPlayer, readCitizen, isCurrent },
  { scope, plot, receipt, reference, digest, teacherId, ordinary = false }) {
  const world = getWorld();
  const current = () => getWorld() === world && isCurrent();
  if (plot?.canonicalId !== school || plot.sourceVersion !== sourceVersion || plot.turns !== 0 || !current()) return null;
  const at = local => local.map((value, axis) => value + plot.origin[axis]);
  const classroom = { id: ordinary ? settlementLandmarkId(scope.site, 'saffrongate-school') : 'saffrongate-school',
    label: 'Saffrongate Caravan Astronomy School', point: at([9, 2, 25]) };
  const schoolPorts = {
    indexedDB: mountainV8DatabaseFactory(indexedDB), storage, getWorld, readPlayer: readSchoolPlayer, readCitizen, isCurrent: current,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator },
  };
  const windowCell = at([19, 3, 2]);
  const hasOriginalFittings = world => world.manual14Layer?.get(windowCell)?.numericId === 159;
  const staffed = await openStaffedSchool(schoolPorts, {
    placement: { scope, digest }, reference, placementReceipt: receipt,
    teacherId, displayName: 'Saffrongate Teacher', biome: 'desert', scopeToSite: ordinary,
    route: route.map(at), visit: classroom, hasOriginalFittings,
  });
  if (!staffed || !current()) return null;
  // The original astronomy-library room has access at [25, 2, 42] on the authored wooden floor.
  const studyRoom = { id: ordinary ? settlementLandmarkId(scope.site, 'saffrongate-astronomy-library') : 'saffrongate-astronomy-library',
    label: 'Saffrongate Astronomy Library', point: at([25, 2, 42]) };
  const questId = 'discovery:quest:saffrongate-astronomy' + (ordinary ? scope.site.slice('civ:surface-v1'.length).replaceAll(':', '-') : '');
  const study = () => current() && hasOriginalFittings(world) ? observeGroundedService({
    getWorld, readPlayer, isCurrent: current, point: studyRoom.point, floor: BLOCK.WOOD,
    source: { id: studyRoom.id, label: studyRoom.label },
  })?.read() ?? null : null;
  return { ...staffed, lesson: {
    observe: () => staffed.observe() ?? study(),
    async connect(readVisit, available) {
      const { openOriginalSchoolStudy } = await import('../age-of-integration/original-school-study.mjs');
      return openOriginalSchoolStudy({ indexedDB: schoolPorts.indexedDB, scope: schoolPorts.scope, readVisit,
        isCurrent: () => current() && available(), lesson: { id: questId,
          name: 'Study caravan astronomy', description: 'Study at Saffrongate’s astronomy library and return to the teacher.',
          instruction: 'Visit the astronomy library in the south wing.', classroom, studyRoom, placement: digest } });
    },
  } };
}
