import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { collides } from '../voxel.mjs';
import { desertCityHomes } from './desert-city-homes.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const scope = Object.freeze({ site: 'civ:surface-v1:-88:-3:-1', seed: -88, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });
const digest = '753e01aa7b8224faa2cb142a6dae2b122af291f6489f9c929875a3bbd6af83a3';
const reference = villagePlacementReceiptReference(scope, digest);
const existingGenerations = new Map([
  ['citizen:desert-city:-88:-3:-1:medium-011-bedroom-west', 'civ-desert-city-resident-bedroom-west'],
  ['citizen:desert-city:-88:-3:-1:medium-014-west-bedroom', 'civ-desert-city-resident-medium-014-west-bedroom'],
]);
const priorResidents = [...existingGenerations.keys()];
const residences = [
  ...priorResidents.map(id => desertCityHomes.find(home => home.id === id)),
  ...desertCityHomes.filter(({ id }) => !existingGenerations.has(id)),
].map(({ route, bed, ...home }) => ({ ...home, bed: Object.freeze(bed),
  route: Object.freeze(route.map(point => Object.freeze(point))) }));

export function readDesertCityHomes(receipt) {
  if (receipt?.claim !== scope.site || receipt.request?.source !== 'civ:placement' ||
      receipt.request.evidence !== reference) return [];
  const plots = readVillageCohortPlacements(reference, receipt.outcome);
  if (!plots) return [];
  return residences.flatMap(({ house, sourceVersion, origin, turns, id, bed, room, route, bedVariant }) => {
    const plot = plots.find(({ canonicalId }) => canonicalId === house);
    if (plot?.sourceVersion !== sourceVersion || plot.turns !== turns ||
        !plot.origin.every((value, axis) => value === origin[axis])) return [];
    const assignment = Object.freeze({ id, occupation: 'resident', home: route.at(-1), bed, room, placement: digest });
    return [{ assignment, route, placement: { scope, digest }, reference, bedVariant,
      registryGeneration: existingGenerations.get(id) ?? id }];
  });
}

export async function openDesertCityResidents(ports, world) {
  if (world.seed !== scope.seed || world.base.generationProfile.generator !== scope.generator) return [];
  const homes = readDesertCityHomes(ports.placementReceipt);
  const residents = await Promise.allSettled(homes.map(async residence => {
    const { assignment: { home: [x, y, z], bed, id }, route, bedVariant } = residence;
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
