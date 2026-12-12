import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { openAthenaeumLibrarian } from './athenaeum-librarian.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';
import { openReviewedTemperateClinic } from './temperate-town-clinic.mjs';

const temperateCitySite = 'civ:surface-v1:-88:3:1';
const temperateCityPlacement = {
  scope: { site: temperateCitySite, seed: -88, generator: WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR },
  digest: '9e719c2178e40fab144196538b9f7808349f72e2be13c66b465b3fd77a0d1359',
};
const temperateCityReference = villagePlacementReceiptReference(temperateCityPlacement.scope, temperateCityPlacement.digest);
// These points are the original supported interior landing cells after the entrances.
const temperateCityInstitutions = [
  { canonicalId: 'r4:healers-house:temperate:medium:01', sourceVersion: '95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e',
    origin: [2397, 7, 929], id: 'garden-court-infirmary', label: 'Garden-Court Infirmary', point: [2408, 9, 931] },
  { canonicalId: 'r4:library:temperate:medium:01', sourceVersion: 'f6265cbc23984cb8f5503cbee7d18076e06ef390ca2b9bf4631b31fe4d97c25c',
    origin: [2788, 10, 1506], id: 'twin-wing-athenaeum', label: 'Twin-Wing Athenaeum', point: [2801, 12, 1508] },
  { canonicalId: 'r4:schoolhouse:temperate:medium:01', sourceVersion: '0d6a41f713622607cf6c177324349370d3f6919de838143745b98503b2dc6feb',
    origin: [2913, 8, 1301], id: 'cloverbridge-school', label: 'Cloverbridge Two-Wing Commons School', point: [2933, 10, 1303] },
];

export function readTemperateCityInstitutions(receipt) {
  if (receipt?.request?.source !== 'civ:placement' || receipt.claim !== temperateCitySite ||
      receipt.request.evidence !== temperateCityReference) return [];
  const plots = readVillageCohortPlacements(temperateCityReference, receipt.outcome);
  if (plots?.length !== 20 || !temperateCityInstitutions.every(({ canonicalId, sourceVersion, origin }) =>
    plots.some(plot => plot.canonicalId === canonicalId && plot.sourceVersion === sourceVersion && plot.turns === 0 &&
      plot.origin.every((coordinate, axis) => coordinate === origin[axis])))) return [];
  return temperateCityInstitutions.map(({ canonicalId, id, label, point }) => ({ canonicalId, id, label, point: [...point] }));
}

export function openPlacedTemperateLibrarian(ports) {
  const library = temperateCityInstitutions.find(({ id }) => id === 'twin-wing-athenaeum');
  return openAthenaeumLibrarian(ports, { origin: library.origin, placement: temperateCityPlacement,
    reference: temperateCityReference });
}

export async function openCombinedTemperateCityCitizens({ indexedDB, storage, getWorld, readPlayer, readCitizen,
  enableTreatment, isCurrent }) {
  const world = getWorld();
  const generator = world?.base?.generationProfile?.generator;
  if (world?.seed !== -88 || generator !== WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR || !isCurrent()) return null;
  const current = () => getWorld() === world && isCurrent();
  const receipts = await readReviewedSettlementReceipts({ indexedDB, seed: world.seed, generator,
    site: temperateCitySite, verifyCurrent: current });
  if (!receipts) return null;
  const institutions = readTemperateCityInstitutions(receipts.placement);
  if (!institutions.length) return null;

  const port = { indexedDB: mountainV8DatabaseFactory(indexedDB), storage,
    scope: { worldId: 'world:' + world.seed, profileId: generator }, placementReceipt: receipts.placement,
    isCurrent: current, registryGeneration: 'civ-stock-athenaeum-librarian' };
  const [librarian, clinic] = await Promise.all([
    openPlacedTemperateLibrarian(port).catch(() => null),
    enableTreatment ? openReviewedTemperateClinic({ ...port, getWorld, readPlayer, readCitizen }, receipts).catch(() => null) : null,
  ]);
  if (!current()) return null;
  return { citizens: [librarian, clinic?.citizen].filter(Boolean),
    readTemperateTreatment: clinic?.readTreatment, createTemperateTreatment: clinic?.createTreatment,
    temperateHealthSite: clinic?.healthSite, observe() {
    const pose = readPlayer();
    if (pose?.onGround !== true) return null;
    const x = Math.floor(pose.x), z = Math.floor(pose.z);
    const institution = institutions.find(({ point }) => point[0] === x && point[2] === z);
    if (!institution) return null;
    const { point, id, label } = institution;
    return observeGroundedService({ getWorld, readPlayer, isCurrent: current, point, floor: BLOCK.WOOD,
      source: { id, label } })?.read() ?? null;
  } };
}
