import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { readVillageExtensionPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { openWorkplaceCitizen } from './workplace-citizen.mjs';

const origin = [5465, 9, 4319];
const canonicalId = 'r1:inn:snow:medium:005';
const sourceVersion = '60ef35e33cf331d215c8ee2c5861456495274f5b55f17ef89ac67535e91e0c20';
const scope = Object.freeze({ site: 'civ:surface-v1:19777:7:5', seed: 19777,
  generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR });
const digest = 'f39dfbded773182acf7def54771567d95f4510ca465fab762d37a0925350c8a2';
const placement = Object.freeze({ scope, digest });
const reference = villagePlacementReceiptReference(scope, digest, 'extension', 'snow-signed-inn');
const { source, claim } = villagePlacementReceiptRoute(reference);
const citizenId = 'citizen:meltglass:19777:innkeeper';
// Use the original supper room and reception, including the open interior door offset.
const course = Object.freeze([
  [16.5, 1, 15.5], [16.5, 1, 14.5], [16.5, 1, 13.5], [16.5, 1, 12.5], [16.5, 1, 11.5],
  [17.5, 1, 11.5], [17.6, 1, 10.5], [17.5, 1, 9.5], [17.5, 1, 8.5], [17.5, 1, 7.5],
  [17.5, 1, 6.5], [18.5, 1, 6.5], [18.5, 1, 5.5], [18.5, 1, 4.5],
].map(point => Object.freeze(point.map((coordinate, axis) => coordinate + origin[axis]))));
const landmark = Object.freeze({ id: 'meltglass-longhall-inn', label: 'Meltglass Longhall Inn',
  point: Object.freeze([5483, 10, 4321]) });

export function readMeltglassWorkday(receipt) {
  if (receipt?.claim !== claim || receipt.request?.source !== source || receipt.request.evidence !== reference) return null;
  const plots = readVillageExtensionPlacements(reference, receipt.outcome), inn = plots?.at(-1);
  if (plots?.length !== 4 || inn.canonicalId !== canonicalId || inn.sourceVersion !== sourceVersion || inn.turns !== 0 ||
      !inn.origin.every((coordinate, axis) => coordinate === origin[axis])) return null;
  return Object.freeze({ canonicalId, citizenId, course, landmark, placement, reference });
}

export function openMeltglassInnkeeper(ports, { course, placement, reference, citizenId }) {
  return openWorkplaceCitizen({ ...ports, placement, reference,
    shifts: [course.slice(1), course.slice(0, -1).reverse()],
    displayName: 'Meltglass Innkeeper', appearance: 'aw:seed-trader', biome: 'snow', workplace: 'meltglass-inn',
    registryGeneration: 'civ-host-fixture-meltglass-innkeeper',
    assignment: { id: citizenId, occupation: 'innkeeper', home: course[0], reception: course.at(-1), placement: placement.digest },
    intents: { travel: ['walk-to-reception', 'walk-to-supper-hall'], rest: ['staff-reception', 'rest-in-supper-hall'] },
  });
}
