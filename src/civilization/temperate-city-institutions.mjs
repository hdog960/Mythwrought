import { openReviewedBoundedSettlementCatalog } from './bounded-building-source.mjs';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { review as clovercaskReview } from '../../assets/civilization/negative88-temperate/review.mjs';
import { openReviewedAuthoredSource } from './reviewed-authored-source.mjs';
import { readReviewedAuthoredStage } from './reviewed-authored-terrain.mjs';
import { openCityClovercaskPublican } from './clovercask-city-publican.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { BLOCK } from '../voxel.mjs';
import { openAthenaeumLibrarian } from './athenaeum-librarian.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { readReviewedSettlementReceipts } from './reviewed-settlement-startup.mjs';
import { openStaffedSchool } from './staffed-school.mjs';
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
const cloverbridge = temperateCityInstitutions.find(({ id }) => id === 'cloverbridge-school');
const schoolCell = (x, y, z) => [cloverbridge.origin[0] + x, cloverbridge.origin[1] + y, cloverbridge.origin[2] + z];
const cloverbridgeVisitorFloor = schoolCell(8, 1, 15);
const cloverbridgePath = [[20, 6], [19, 6], [18, 6], [17, 6], [17, 7], [17, 8], [17, 9],
  [16, 9], [16, 10], [15, 10], [14, 10], [13, 10], [12, 10], [11, 10], [10, 10], [9, 10],
  [9, 11], [9, 12], [9, 13], [9, 14], [9, 15]];
const cloverbridgeCourse = Object.freeze(cloverbridgePath.map(([x, z]) => Object.freeze(schoolCell(x + .5, 2, z + .5))));
export const cloverbridgeSchool = Object.freeze({
  sourceVersion: cloverbridge.sourceVersion,
  teacherId: 'citizen:cloverbridge-school:-88:teacher',
  visit: Object.freeze({ id: 'cloverbridge-school-classroom', label: 'Cloverbridge classroom',
    point: Object.freeze(schoolCell(8, 2, 15)) }),
  route: cloverbridgeCourse,
  fittings: Object.freeze([
    Object.freeze([...schoolCell(21, 2, 17), 171]), Object.freeze([...schoolCell(19, 2, 26), 172]),
  ]),
});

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

export function authenticClovercaskCity(receipts) {
  const { scope, placement, paving, placementSha256, pavedStageSha256 } = receipts ?? {};
  if (!scope || !['site', 'seed', 'generator'].every(key => scope[key] === clovercaskReview.scope[key]) ||
      placementSha256 !== clovercaskReview.placementSha256 || pavedStageSha256 !== clovercaskReview.pavedStageSha256 ||
      placement?.revision !== 1 || paving?.revision !== 2) return false;
  const placementRef = villagePlacementReceiptReference(scope, placementSha256);
  const pavingRef = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  const pavingRoute = villagePlacementReceiptRoute(pavingRef);
  return placement.claim === scope.site && placement.request?.source === 'civ:placement' &&
    placement.request.evidence === placementRef && paving.claim === pavingRoute.claim &&
    paving.request?.source === pavingRoute.source && paving.request.evidence === pavingRef &&
    paving.outcome === pavingRef;
}

async function openReviewedClovercask(ports, receipts) {
  if (!authenticClovercaskCity(receipts) || !ports.isCurrent()) return null;
  const { scope, placement, pavedStageSha256 } = receipts;
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  if (plots?.length !== 20) return null;
  const fetchGeometry = async (url, options) => {
    const response = await fetch(url.href + '.gz', options);
    return response.ok && response.body ? new Response(response.body.pipeThrough(new DecompressionStream('gzip'))) : response;
  };
  const directory = new URL('../../assets/civilization/negative88-temperate/', import.meta.url);
  const [{catalog}, archived] = await Promise.all([
    openReviewedBoundedSettlementCatalog(directory, {
      expectedBuilderHead: clovercaskReview.builderHead, expectedScope: scope,
      expectedIndexBytes: clovercaskReview.indexBytes, expectedIndexSha256: clovercaskReview.indexSha256,
      expectedApprovalBytes: clovercaskReview.approvalBytes, expectedApprovalSha256: clovercaskReview.approvalSha256,
      createBuildingCatalog, fetchGeometry,
    }),
    openReviewedAuthoredSource(scope.seed, scope.generator),
  ]);
  const source = archived?.sources.find(row => row.site === scope.site);
  if (source?.sha256 !== pavedStageSha256 || !ports.isCurrent()) return null;
  const pavedStage = await readReviewedAuthoredStage({...scope, record: source.record, sha256: pavedStageSha256});
  return ports.isCurrent() ? openCityClovercaskPublican(ports, receipts, plots, catalog, pavedStage.road) : null;
}

export async function openCombinedTemperateCityCitizens({ indexedDB, storage, getWorld, readPlayer, readCitizen,
  enableTreatment, enableSchool, isCurrent }) {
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
  const [librarian, clinic, school, tavern] = await Promise.all([
    openPlacedTemperateLibrarian(port).catch(() => null),
    enableTreatment ? openReviewedTemperateClinic({ ...port, getWorld, readPlayer, readCitizen }, receipts).catch(() => null) : null,
    enableSchool ? openStaffedSchool({ ...port, getWorld, readPlayer, readCitizen }, {
      placement: temperateCityPlacement, reference: temperateCityReference, placementReceipt: receipts.placement,
      teacherId: cloverbridgeSchool.teacherId, displayName: 'Cloverbridge Teacher', biome: 'forest',
      visit: cloverbridgeSchool.visit, route: cloverbridgeSchool.route,
      hasOriginalFittings: world => cloverbridgeSchool.fittings.every(([x, y, z, id]) =>
        world.manual14Layer?.get([x, y, z])?.numericId === id) &&
        world.get(...cloverbridgeVisitorFloor) === BLOCK.WOOD,
    }).catch(() => null) : null,
    openReviewedClovercask({ indexedDB, storage, getWorld, readPlayer, readCitizen, isCurrent: current }, receipts)
      .catch(() => null),
  ]);
  if (!current()) return null;
  return { citizens: [librarian, clinic?.citizen, ...(school?.citizens ?? []), ...(tavern?.citizens ?? [])].filter(Boolean),
    readTemperateTreatment: clinic?.readTreatment, createTemperateTreatment: clinic?.createTreatment,
    temperateHealthSite: clinic?.healthSite, observe() {
    const classroom = school?.observe();
    if (classroom) return classroom;
    const taproom = tavern?.observe();
    if (taproom) return taproom;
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
