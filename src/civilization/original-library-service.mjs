import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK } from '../voxel.mjs';
import { housePositions, resolveHearthCell } from './hearth-materializer.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { originalInstitutionPlacement } from './original-institution.mjs';
import { inspectOriginalLibraryCourse } from './original-library-course.mjs';
import { settlementLandmarkId } from './settlement-identity.mjs';
import { snowLibrary } from './snow-library-librarian.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const desertLibrary = Object.freeze({ biome: 'desert', label: 'Desert Library', displayName: 'Librarian',
  intents: Object.freeze({ travel: ['walk-to-reading-room', 'walk-to-catalogue'], rest: ['tend-reading-room', 'tend-catalogue'] }) });
const facings = ['north', 'east', 'south', 'west'];
const originalFloor = { 'live:wood': BLOCK.WOOD, 'live:stone': BLOCK.STONE };
const isSnowLibrary = ({ canonicalId, sourceVersion }) =>
  canonicalId === snowLibrary.canonicalId && sourceVersion === snowLibrary.sourceVersion;

export function inspectPlacedDesertLibrary(world, blueprint, plot) {
  return inspectPlacedLibrary(world, blueprint, plot, desertLibrary);
}

export function inspectPlacedSnowLibrary(world, blueprint, plot) {
  return isSnowLibrary(plot) ? inspectPlacedLibrary(world, blueprint, plot, snowLibrary) : null;
}

function inspectPlacedLibrary(world, blueprint, plot, { biome, course: recorded }) {
  if (blueprint.id !== plot.canonicalId || blueprint.biome !== biome) return null;
  const course = inspectOriginalLibraryCourse(world, blueprint, plot, recorded);
  if (!course) return null;
  const { route } = course;
  const { overlay, materials } = originalInstitutionPlacement(blueprint, plot.sourceVersion);
  const { at } = housePositions(overlay, { ...plot, entrances: [{ facing: facings[plot.turns] }] });
  const physical = new Map(materials.map(({ ref, numericId }) => [ref, numericId]));
  const fixtures = overlay.staticPlacements.filter(cell => physical.has(cell.asset)).map(cell => ({
    at: at(cell.at), id: physical.get(cell.asset), yaw: (resolveHearthCell(cell).orientation + plot.turns) % 4,
  }));
  if (!fixtures.length || !fixtures.every(({ at, id, yaw }) => {
    const entry = world.manual14Layer?.get(at);
    return entry?.numericId === id && entry.orientation === yaw;
  })) return null;
  const floors = [course.catalogue, course.reader].map(([x, y, z]) =>
    originalFloor[blueprint.cells.find(({ at }) => at[0] === x && at[1] === y - 1 && at[2] === z)?.asset]);
  if (!floors.every(Number.isInteger)) return null;
  const catalogue = route[0].map(Math.floor), reading = route.at(-1).map(Math.floor);
  if (![catalogue, reading].every(([x, y, z], index) => world.get(x, y - 1, z) === floors[index])) return null;
  return { route, catalogue, reading, floors, fixtures };
}

export function openPlacedDesertLibrary(ports, receipts, plots, catalog) {
  const plot = plots.find(candidate => catalog?.get(candidate.canonicalId)?.category === 'library');
  return openPlacedLibrary(ports, receipts, plot, catalog, desertLibrary);
}

/** Only the exact original that the catalog approves for Cities can open. */
export function openPlacedSnowLibrary(ports, receipts, plots, catalog) {
  return openPlacedLibrary(ports, receipts, plots.find(isSnowLibrary), catalog, snowLibrary);
}

/** Attach the original library's staffed study to the existing citizen and Journal owners. */
async function openPlacedLibrary(ports, { scope, placement, placementSha256 }, plot, catalog, library) {
  if (!plot || !catalog || !ports.isCurrent()) return null;
  const { biome, displayName, intents } = library;
  const { canonicalId, sourceVersion } = plot;
  const blueprint = await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion });
  if (!blueprint || !ports.isCurrent()) return null;
  const { getWorld, readPlayer, readSchoolPlayer = readPlayer, readCitizen, storage } = ports;
  const world = getWorld(), current = () => getWorld() === world && ports.isCurrent();
  const course = inspectPlacedLibrary(world, blueprint, plot, library);
  if (!course) return null;
  const { route, catalogue, reading, floors } = course;
  const revision = createMobSourceRevision(world);
  const exactCourse = JSON.stringify(course);
  let lastRevision = revision(), routeClear = true;
  function participates() {
    if (!current()) return false;
    const observedRevision = revision();
    if (lastRevision !== observedRevision) {
      routeClear = JSON.stringify(inspectPlacedLibrary(world, blueprint, plot, library)) === exactCourse;
      lastRevision = observedRevision;
    }
    return routeClear;
  }
  if (!participates()) return null;
  const label = catalog.get(canonicalId).name ?? library.label;
  const classroom = { id: settlementLandmarkId(scope.site, 'library-catalogue'), label: label + ' Catalogue', point: catalogue };
  const studyRoom = { id: settlementLandmarkId(scope.site, 'library-reading-room'), label: label + ' Reading Room', point: reading };
  const worldScope = { worldId: 'world:' + scope.seed, profileId: scope.generator };
  const indexedDB = mountainV8DatabaseFactory(ports.indexedDB);
  const id = scope.site + ':library:librarian';
  const citizen = await openWorkplaceCitizen({ indexedDB, storage, scope: worldScope,
    placement: { scope, digest: placementSha256 }, placementReceipt: placement, reference: placement.request.evidence,
    isCurrent: current, participates, scopeToSite: true, registryGeneration: id, workplace: id,
    displayName, appearance: 'aw:root-archivist', biome,
    assignment: { id, occupation: 'librarian', home: route[0], readingRoom: route.at(-1), placement: placementSha256 },
    shifts: [route.slice(1), route.slice(0, -1).reverse()], intents,
  });
  if (!citizen || !current()) return null;
  const observe = () => {
    if (!participates()) return null;
    const librarian = readCitizen(id), actor = librarian?.actor;
    if (librarian?.registrationRevision !== citizen.registrationRevision ||
        librarian.placementRevision !== citizen.placementRevision || actor?.grounded !== true) return null;
    const shift = intents.rest.indexOf(librarian.intent);
    if (shift < 0) return null;
    const point = shift === 0 ? route.at(-1) : route[0];
    if (Math.hypot(...point.map((coordinate, axis) => coordinate - actor.position[axis])) > .18) return null;
    const landmark = shift === 0 ? studyRoom : classroom;
    return observeGroundedService({ getWorld, readPlayer: readSchoolPlayer, isCurrent: current,
      point: landmark.point, floor: floors[1 - shift], source: { id: landmark.id, label: landmark.label },
    })?.read() ?? null;
  };
  const name = 'Study the library collection';
  const instruction = 'Visit the reading room, then return to the librarian at the catalogue.';
  return { citizen, lesson: { observe, title: 'Library study', trackingHint: instruction,
    recordedMessage: 'Library study recorded in the Adventure Journal',
    async connect(readVisit, available) {
      const { openOriginalSchoolStudy } = await import('../age-of-integration/original-school-study.mjs');
      return openOriginalSchoolStudy({ indexedDB, scope: worldScope, readVisit, isCurrent: () => current() && available(),
        lesson: { id: 'discovery:quest:library-study' + scope.site.slice('civ:surface-v1'.length).replaceAll(':', '-'),
          name, description: instruction, instruction, classroom, studyRoom, placement: placementSha256 },
      });
    },
  } };
}
