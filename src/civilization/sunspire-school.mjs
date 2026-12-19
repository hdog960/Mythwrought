import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { matchesServiceFloor } from './grounded-service-visit.mjs';
import { housePositions, resolveHearthCell } from './hearth-materializer.mjs';
import { originalInstitutionPlacement } from './original-institution.mjs';
import { inspectOriginalGroundedInstitutionCourse } from './original-library-course.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { settlementClassForSite, settlementLandmarkId } from './settlement-identity.mjs';
import { openStaffedSchool } from './staffed-school.mjs';

export const sunspireSchoolId = 'r4:schoolhouse:desert:large:01';
const sourceVersion = '7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d';
const facings = { 0: 'north', 2: 'south' };

// The original school has its own workday and shared-study room.
export function inspectOriginalSunspireSchool(world, blueprint, plot) {
  if (plot?.canonicalId !== sunspireSchoolId || plot.sourceVersion !== sourceVersion ||
      !Object.hasOwn(facings, plot.turns) || blueprint?.id !== sunspireSchoolId ||
      blueprint.type !== 'schoolhouse' || blueprint.biome !== 'desert') return null;
  const { overlay } = originalInstitutionPlacement(blueprint, sourceVersion);
  const { at } = housePositions(overlay, { ...plot, entrances: [{ facing: facings[plot.turns] }] });
  const rooms = blueprint.spaces.map(({ access }) => at(access));
  const fixtures = overlay.staticPlacements.filter(({ asset }) => asset.startsWith('pack4:')).map(cell => {
    const { numericId, orientation, variant } = resolveHearthCell(cell);
    return { at: at(cell.at), numericId, orientation: (orientation + plot.turns) % 4, variant };
  });
  if (rooms.length !== 6 || fixtures.length !== 39) return null;
  const hasOriginalFittings = mounted =>
    rooms.every(point => matchesServiceFloor(mounted, point, BLOCK.WOOD)) &&
    fixtures.every(({ at, numericId, orientation, variant }) => {
      const actual = mounted.manual14Layer?.get(at);
      return actual?.numericId === numericId && actual.orientation === orientation && actual.variant === variant;
    });
  if (!hasOriginalFittings(world)) return null;
  const workday = inspectOriginalGroundedInstitutionCourse(world, blueprint, plot, 'teacher-area', 'classroom');
  const study = inspectOriginalGroundedInstitutionCourse(world, blueprint, plot, 'classroom', 'shared-study');
  return workday && study ? { workday, study, hasOriginalFittings } : null;
}

export async function openPlacedSunspireSchool(ports, { scope, placement, paving, placementSha256 }, catalog) {
  if (!paving || settlementClassForSite(scope.site) !== 'city' ||
      !/^[a-f0-9]{64}$/.test(placementSha256 ?? '') || !ports.isCurrent()) return null;
  const reference = villagePlacementReceiptReference(scope, placementSha256, 'placement');
  if (placement?.request.evidence !== reference) return null;
  const plot = readVillageCohortPlacements(reference, placement.outcome)?.find(row => row.canonicalId === sunspireSchoolId);
  if (plot?.sourceVersion !== sourceVersion || !Object.hasOwn(facings, plot.turns)) return null;
  const world = ports.getWorld();
  const current = () => ports.isCurrent() && ports.getWorld() === world;
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator) return null;
  const blueprint = await catalog?.loadBlueprint(sunspireSchoolId, { settlement: 'city', version: sourceVersion });
  if (!current()) return null;
  const inspected = inspectOriginalSunspireSchool(world, blueprint, plot);
  if (!inspected) return null;
  return openStaffedSchool({
    ...ports, indexedDB: mountainV8DatabaseFactory(ports.indexedDB), isCurrent: current,
    scope: { worldId: 'world:' + scope.seed, profileId: scope.generator }, readPlayer: ports.readSchoolPlayer ?? ports.readPlayer,
  }, {
    placement: { scope, digest: placementSha256 }, reference, placementReceipt: placement,
    teacherId: scope.site + ':sunspire:teacher', displayName: 'Sunspire Teacher', biome: 'desert', scopeToSite: true,
    route: inspected.workday.route, hasOriginalFittings: inspected.hasOriginalFittings,
    visit: { id: settlementLandmarkId(scope.site, 'sunspire-school'), label: 'Sunspire Open-Sky Mosaic School',
      point: inspected.workday.route.at(-1).map(Math.floor) },
  });
}
