import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { collides } from '../voxel.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const scope = Object.freeze({ site: 'civ:surface-v1:-88:-3:-1', seed: -88, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });
const digest = '753e01aa7b8224faa2cb142a6dae2b122af291f6489f9c929875a3bbd6af83a3';
const reference = villagePlacementReceiptReference(scope, digest);
const house = 'r1:house:desert:medium:011';
const houseVersion = '912ba45cad6d17792ed1cd0dfcfb7e36754c425335ee8650f6cc94a46eb7bcf4';
const origin = [-1935, 10, -451];
const bed = Object.freeze([-1913, 11, -441]);
const variant = 'wanderer-quilt';
const id = 'citizen:desert-city:-88:-3:-1:medium-011-bedroom-west';

// Cold city home route from the exact authored exterior portal to bedroom-west.
const route = Object.freeze([
  [-1913.6, -413.5], [-1913.6, -414.5], [-1913.5, -414.5], [-1913.5, -415.5], [-1913.5, -416.5],
  [-1913.5, -417.5], [-1913.5, -418.5], [-1913.5, -419.5], [-1913.5, -420.5], [-1913.5, -421.5],
  [-1913.6, -421.5], [-1913.6, -422.5], [-1913.6, -423.5], [-1913.5, -423.5], [-1913.5, -424.5],
  [-1913.5, -425.5], [-1913.5, -426.5], [-1913.5, -427.5], [-1913.5, -428.5], [-1913.5, -429.5],
  [-1913.5, -430.5], [-1913.5, -431.5], [-1913.5, -432.5], [-1913.5, -433.5], [-1913.5, -434.5],
  [-1913.5, -435.5], [-1913.5, -436.5], [-1913.6, -436.5], [-1913.6, -437.5], [-1913.6, -438.5],
  [-1913.5, -438.5], [-1912.5, -438.5], [-1911.5, -438.5], [-1911.5, -439.5], [-1911.5, -440.5],
].map(([x, z]) => Object.freeze([x, 11, z])));
const home = route.at(-1);
const assignment = Object.freeze({ id, occupation: 'resident', home, bed, room: 'bedroom-west', placement: digest });

export function readDesertCityHome(receipt) {
  if (receipt?.claim !== scope.site || receipt.request?.source !== 'civ:placement' ||
      receipt.request.evidence !== reference) return null;
  const plots = readVillageCohortPlacements(reference, receipt.outcome);
  const plot = plots?.find(({ canonicalId }) => canonicalId === house);
  if (plot?.sourceVersion !== houseVersion || plot.turns !== 2 ||
      !plot.origin.every((value, axis) => value === origin[axis])) return null;
  return { assignment, route, placement: { scope, digest }, reference };
}

export async function openDesertCityResident(ports, world) {
  const residence = readDesertCityHome(ports.placementReceipt);
  if (!residence || world.seed !== scope.seed || world.base.generationProfile.generator !== scope.generator) return null;
  const [x, y, z] = home;
  const isCurrent = () => {
    if (!ports.isCurrent()) return false;
    const cell = world.pack5Layer?.cell(bed);
    return cell?.symbolicId === 'pack5:082' && cell.variant === variant &&
      !collides(world, x, y, z) && collides(world, x, y - .002, z);
  };
  if (!isCurrent()) return null;
  return openWorkplaceCitizen({ ...ports, isCurrent, ...residence,
    registryGeneration: 'civ-desert-city-resident-bedroom-west', workplace: id,
    displayName: 'Desert City Resident', appearance: 'aw:seed-trader', biome: 'desert',
    shifts: [route.slice(0, -1).reverse(), route.slice(1)],
    intents: { travel: ['walk-to-home-door', 'return-to-bedside'], rest: ['pause-at-home-door', 'rest-at-bedside'] },
  });
}
