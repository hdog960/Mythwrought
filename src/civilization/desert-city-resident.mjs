import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { collides } from '../voxel.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const scope = Object.freeze({ site: 'civ:surface-v1:-88:-3:-1', seed: -88, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });
const digest = '753e01aa7b8224faa2cb142a6dae2b122af291f6489f9c929875a3bbd6af83a3';
const reference = villagePlacementReceiptReference(scope, digest);
const floorRoute = (height, points) => Object.freeze(points.map(([x, z]) => Object.freeze([x, height, z])));

// Cold city home route from the exact authored exterior portal to bedroom-west.
const firstRoute = floorRoute(11, [
  [-1913.6, -413.5], [-1913.6, -414.5], [-1913.5, -414.5], [-1913.5, -415.5], [-1913.5, -416.5],
  [-1913.5, -417.5], [-1913.5, -418.5], [-1913.5, -419.5], [-1913.5, -420.5], [-1913.5, -421.5],
  [-1913.6, -421.5], [-1913.6, -422.5], [-1913.6, -423.5], [-1913.5, -423.5], [-1913.5, -424.5],
  [-1913.5, -425.5], [-1913.5, -426.5], [-1913.5, -427.5], [-1913.5, -428.5], [-1913.5, -429.5],
  [-1913.5, -430.5], [-1913.5, -431.5], [-1913.5, -432.5], [-1913.5, -433.5], [-1913.5, -434.5],
  [-1913.5, -435.5], [-1913.5, -436.5], [-1913.6, -436.5], [-1913.6, -437.5], [-1913.6, -438.5],
  [-1913.5, -438.5], [-1912.5, -438.5], [-1911.5, -438.5], [-1911.5, -439.5], [-1911.5, -440.5],
]);
const secondRoute = floorRoute(12, [
  [-1883.4, -465.5], [-1883.4, -464.5], [-1883.5, -464.5], [-1882.5, -464.5], [-1882.5, -463.5],
  [-1882.5, -462.5], [-1882.5, -461.5], [-1882.5, -460.5], [-1882.5, -459.5], [-1882.5, -458.5],
  [-1882.5, -457.5], [-1882.4, -457.5], [-1882.4, -456.5], [-1882.4, -455.5], [-1882.5, -455.5],
  [-1883.5, -455.5], [-1884.5, -455.5], [-1885.5, -455.5], [-1886.5, -455.5], [-1887.5, -455.5],
  [-1887.5, -454.5], [-1887.5, -453.5], [-1887.5, -452.5], [-1887.5, -451.5], [-1887.5, -451.4],
  [-1888.5, -451.4], [-1889.5, -451.4], [-1889.5, -451.5], [-1889.5, -450.5], [-1889.5, -449.5],
  [-1889.5, -448.5], [-1889.5, -447.5], [-1889.5, -446.5], [-1889.5, -445.5], [-1889.5, -444.5],
  [-1889.5, -443.5], [-1889.4, -443.5], [-1889.4, -442.5], [-1889.4, -441.5], [-1889.5, -441.5],
  [-1890.5, -441.5], [-1890.5, -440.5], [-1890.5, -439.5], [-1890.5, -438.5],
]);

const residences = [
  { house: 'r1:house:desert:medium:011', sourceVersion: '912ba45cad6d17792ed1cd0dfcfb7e36754c425335ee8650f6cc94a46eb7bcf4',
    origin: [-1935, 10, -451], turns: 2, bed: Object.freeze([-1913, 11, -441]), room: 'bedroom-west',
    id: 'citizen:desert-city:-88:-3:-1:medium-011-bedroom-west',
    registryGeneration: 'civ-desert-city-resident-bedroom-west', route: firstRoute },
  { house: 'r1:house:desert:medium:014', sourceVersion: '30803a4ee222d920a6478970ff142489fc2ad710215da89616ba6ce1b6aed978',
    origin: [-1903, 11, -467], turns: 0, bed: Object.freeze([-1890, 12, -439]), room: 'west-bedroom',
    id: 'citizen:desert-city:-88:-3:-1:medium-014-west-bedroom',
    registryGeneration: 'civ-desert-city-resident-medium-014-west-bedroom', route: secondRoute },
];
const bedVariant = 'wanderer-quilt';

export function readDesertCityHomes(receipt) {
  if (receipt?.claim !== scope.site || receipt.request?.source !== 'civ:placement' ||
      receipt.request.evidence !== reference) return [];
  const plots = readVillageCohortPlacements(reference, receipt.outcome);
  if (!plots) return [];
  return residences.flatMap(({ house, sourceVersion, origin, turns, id, bed, room, route, registryGeneration }) => {
    const plot = plots.find(({ canonicalId }) => canonicalId === house);
    if (plot?.sourceVersion !== sourceVersion || plot.turns !== turns ||
        !plot.origin.every((value, axis) => value === origin[axis])) return [];
    const assignment = Object.freeze({ id, occupation: 'resident', home: route.at(-1), bed, room, placement: digest });
    return [{ assignment, route, placement: { scope, digest }, reference, registryGeneration }];
  });
}

export async function openDesertCityResidents(ports, world) {
  if (world.seed !== scope.seed || world.base.generationProfile.generator !== scope.generator) return [];
  const homes = readDesertCityHomes(ports.placementReceipt);
  const residents = await Promise.allSettled(homes.map(async residence => {
    const { assignment: { home: [x, y, z], bed, id }, route } = residence;
    const isCurrent = () => {
      if (!ports.isCurrent()) return false;
      const cell = world.pack5Layer?.cell(bed);
      return cell?.symbolicId === 'pack5:082' && cell.variant === bedVariant &&
        !collides(world, x, y, z) && collides(world, x, y - .002, z);
    };
    if (!isCurrent()) return null;
    return openWorkplaceCitizen({ ...ports, ...residence, isCurrent, workplace: id,
      displayName: 'Desert City Resident', appearance: 'aw:seed-trader', biome: 'desert',
      shifts: [route.slice(0, -1).reverse(), route.slice(1)],
      intents: { travel: ['walk-to-home-door', 'return-to-bedside'], rest: ['pause-at-home-door', 'rest-at-bedside'] },
    });
  }));
  return residents.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []);
}
