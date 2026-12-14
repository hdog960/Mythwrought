import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { housePositions, resolveHearthCell } from './hearth-materializer.mjs';
import { originalInstitutionPlacement } from './original-institution.mjs';
import { inspectOriginalGroundedInstitutionCourse } from './original-library-course.mjs';
import { settlementLandmarkId } from './settlement-identity.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const facings = ['north', 'east', 'south', 'west'];
const intents = { travel: ['walk-to-council', 'return-to-records'], rest: ['attend-council', 'staff-municipal-records'] };

export function inspectOriginalCivicHall(world, blueprint, plot) {
  if (blueprint.type !== 'civic-hall' || blueprint.id !== plot.canonicalId || blueprint.biome !== 'desert') return null;
  const course = inspectOriginalGroundedInstitutionCourse(world, blueprint, plot, 'administration', 'meeting');
  if (!course) return null;
  const { materials, overlay } = originalInstitutionPlacement(blueprint, plot.sourceVersion);
  const { at } = housePositions(overlay, { ...plot, entrances: [{ facing: facings[plot.turns] }] });
  const byMaterial = new Map(materials.map(({ ref, numericId }) => [ref, numericId]));
  const fixtures = overlay.staticPlacements.filter(cell => byMaterial.has(cell.asset)).map(cell => ({
    at: at(cell.at), numericId: byMaterial.get(cell.asset), orientation: (resolveHearthCell(cell).orientation + plot.turns) % 4,
  }));
  if (!fixtures.length || !fixtures.every(expected => {
    const actual = world.manual14Layer?.get(expected.at);
    return actual?.numericId === expected.numericId && actual.orientation === expected.orientation;
  })) return null;
  const records = course.route[0].map(Math.floor), council = course.route.at(-1).map(Math.floor);
  if (![records, council].every(([x, y, z]) => world.get(x, y - 1, z) === BLOCK.STONE)) return null;
  return { ...course, records, council, fixtures };
}

/** Bind the original municipal clerk to the existing Adventure Journal and citizen owners. */
export async function openPlacedDesertCivicHall(ports, { scope, placement, placementSha256 }, plots, catalog) {
  const plot = plots.find(({ canonicalId }) => catalog?.get(canonicalId)?.category === 'civic-hall');
  if (!plot || !ports.isCurrent()) return null;
  const { canonicalId, sourceVersion } = plot;
  const blueprint = await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion });
  if (!blueprint || !ports.isCurrent()) return null;
  const { getWorld, readPlayer, readSchoolPlayer = readPlayer, readCitizen } = ports;
  const world = getWorld();
  const current = () => getWorld() === world && ports.isCurrent();
  const course = inspectOriginalCivicHall(world, blueprint, plot);
  if (!course) return null;
  const { route } = course;
  const sourceRevision = createMobSourceRevision(world);
  const expected = JSON.stringify(course);
  let lastRevision = sourceRevision(), clear = true;
  function participates() {
    if (!current()) return false;
    const revision = sourceRevision();
    if (revision !== lastRevision) {
      clear = JSON.stringify(inspectOriginalCivicHall(world, blueprint, plot)) === expected;
      lastRevision = revision;
    }
    return clear && lastRevision === sourceRevision();
  }
  const records = { id: settlementLandmarkId(scope.site, 'municipal-records'), label: 'Municipal Records', point: course.records };
  const council = { id: settlementLandmarkId(scope.site, 'council-hall'), label: 'Council Hall', point: course.council };
  const id = scope.site + ':civic-hall:clerk';
  const worldScope = { worldId: 'world:' + scope.seed, profileId: scope.generator };
  const indexedDB = mountainV8DatabaseFactory(ports.indexedDB);
  const citizen = await openWorkplaceCitizen({ ...ports, indexedDB, scope: worldScope,
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement.request.evidence,
    isCurrent: current, participates, scopeToSite: true, registryGeneration: 'civ-desert-municipal-clerk', workplace: id,
    displayName: 'Municipal Clerk', appearance: 'aw:root-archivist', biome: 'desert',
    assignment: { id, occupation: 'clerk', home: route[0], station: route.at(-1), placement: placementSha256 },
    shifts: [route.slice(1), route.slice(0, -1).reverse()], intents,
  });
  if (!citizen) return null;
  function observe() {
    const status = readCitizen(id), actor = status?.actor;
    if (status?.registrationRevision !== citizen.registrationRevision || status.placementRevision !== citizen.placementRevision ||
        !actor?.grounded || !['idle', 'active'].includes(actor.state)) return null;
    const shift = intents.rest.indexOf(status.intent);
    if (shift < 0) return null;
    const endpoint = shift === 0 ? route.at(-1) : route[0];
    if (Math.hypot(...endpoint.map((value, axis) => value - actor.position[axis])) > .18) return null;
    const landmark = shift === 0 ? council : records;
    return observeGroundedService({ getWorld, readPlayer: readSchoolPlayer, isCurrent: participates,
      point: landmark.point, floor: BLOCK.STONE, source: { id: landmark.id, label: landmark.label } })?.read() ?? null;
  }
  const name = 'File the council record';
  const instruction = 'Visit the council hall, then return to the municipal clerk to file the record.';
  return { citizen, lesson: { observe, title: 'Council record', trackingHint: instruction,
    recordedMessage: 'Council record filed in the Adventure Journal',
    async connect(readVisit, available) {
      const { openOriginalSchoolStudy } = await import('../age-of-integration/original-school-study.mjs');
      return openOriginalSchoolStudy({ indexedDB, scope: worldScope, readVisit, isCurrent: () => current() && available(),
        lesson: { id: 'discovery:quest:council-record' + scope.site.slice('civ:surface-v1'.length).replaceAll(':', '-'),
          name, description: instruction, instruction, studySource: 'adventure:civic:register',
          classroom: records, studyRoom: council, placement: placementSha256 },
      });
    },
  } };
}
