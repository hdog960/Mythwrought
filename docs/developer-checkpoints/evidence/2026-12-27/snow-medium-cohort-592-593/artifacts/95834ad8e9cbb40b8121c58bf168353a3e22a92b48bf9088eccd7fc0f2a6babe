import { privateCivilizationActor } from '../age-of-integration/private-inventory-ports.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { settlementStageDigest } from './combined-settlement-region.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { frostmugWorkdayCourse } from './frostmug-citizen.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { settlementRegionContains } from './site-discovery.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

export const frostmugOriginal = Object.freeze({
  canonicalId: 'r1:tavern:snow:small:001',
  sourceVersion: 'b8c5ce3276c99413493356438de6e5253a12f94e4fec4a924802919c099f4224',
  placementContractSha256: '7558a933130c88a6097a7576cdd57e162e691bf18ce1a8b3194cc3bad25c4939',
  turns: 0,
});
const authoredOrigin = [-1830, 8, 425];
const contract = Object.freeze({
  canonicalId: frostmugOriginal.canonicalId, sourceVersion: frostmugOriginal.sourceVersion,
  turns: frostmugOriginal.turns, key: 'frostmug-hearth', extents: { x: 12, z: 14 },
  building: 'Frostmug Hearth', displayName: 'Frostmug Innkeeper', occupation: 'innkeeper',
  appearance: 'aw:seed-trader', floor: BLOCK.WOOD, publicCell: [5, 1, 2], publicShift: 0,
  routeOffset: frostmugWorkdayCourse.map(point => point.map((value, axis) => value - authoredOrigin[axis])),
  fixture: { at: [2, 1, 2], asset: 'pack5:086', variant: 'ledger-service', orientation: 0 },
  intents: { travel: ['walk-to-counter', 'walk-to-back-table'], rest: ['serve-at-counter', 'rest-at-back-table'] },
});
const reviewedFrostfoldSite = 'civ:surface-v1:1518278573:-1:3';
const digestPattern = /^[a-f0-9]{64}$/;
const cellPattern = /^-?\d+,-?\d+,-?\d+$/;

function matchesReceipt(receipt, claim, source, revision, predecessor, evidence) {
  const request = receipt?.request;
  return receipt?.claim === claim && receipt.revision === revision && request?.source === source &&
    request.actorId === privateCivilizationActor && request.attemptId === claim &&
    request.sourceRevision === '0' && request.expectedRevision === predecessor && request.evidence === evidence;
}

/** Accept only receipts from the stock authenticated placement reader and a matching owned location.
 * This helper validates exact mounted counter, wooden floor and full bidirectional workday before
 * registry startup. It does not confer village selection or commerce authority. */
export async function authorizeOrdinaryFrostmug(ports, receipts, catalog, location) {
  const { scope, placement, paving, placementSha256, pavedStageSha256 } = receipts ?? {};
  if (!scope || !ports || typeof ports.getWorld !== 'function' || typeof ports.isCurrent !== 'function') return null;
  const world = ports.getWorld(), current = () => ports.isCurrent() === true && ports.getWorld() === world;
  if (!current() || typeof world?.get !== 'function' || scope.generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR ||
      world.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator ||
      scope.site === reviewedFrostfoldSite || settlementClassForSite(scope.site) !== 'village' ||
      scope.site.split(':')[2] !== String(scope.seed) ||
      !digestPattern.test(placementSha256 ?? '') || !digestPattern.test(pavedStageSha256 ?? '') ||
      placementSha256 === pavedStageSha256 ||
      location?.scope?.site !== scope.site || location.scope.generator !== scope.generator ||
      location.scope.seed !== scope.seed || location.placementSha256 !== placementSha256 ||
      location.pavedStageSha256 !== pavedStageSha256) return null;
  const ref = villagePlacementReceiptReference(scope, placementSha256);
  const roadRef = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  if (!matchesReceipt(placement, scope.site, 'civ:placement', 1, 0, ref) ||
      !matchesReceipt(paving, scope.site + ':road', 'civ:road', 2, 1, roadRef) || paving.outcome !== roadRef) return null;
  const plots = readVillageCohortPlacements(ref, placement.outcome);
  const { canonicalId, sourceVersion, turns, placementContractSha256 } = frostmugOriginal;
  const copies = plots?.filter(plot => plot.canonicalId === canonicalId);
  if (copies?.length !== 1 || copies[0].sourceVersion !== sourceVersion ||
      copies[0].turns !== turns || plots.some(plot => plot.canonicalId.split(':')[2] !== 'snow')) return null;
  const row = catalog?.get?.(canonicalId);
  if (row?.canonicalId !== canonicalId || row.sourceVersion !== sourceVersion || row.category !== 'tavern' ||
      row.biome !== 'snow' || !row.settlements?.includes('village') || !row.placement ||
      await settlementStageDigest(JSON.stringify(row.placement)) !== placementContractSha256 || !current()) return null;
  const [,,, rx, rz] = scope.site.split(':').map(Number);
  const inRegion = ([x,,z]) => settlementRegionContains(rx, rz, x, z);
  const origin = copies[0].origin;
  // The original direct stock entrance is at local [5,1,1], north facing.
  const door = origin.map((value, i) => value + [5, 1, 1][i]);
  if (!inRegion(origin) || !inRegion([origin[0] + 11, origin[1], origin[2] + 13])) return null;
  const keys = location.roads;
  if (!Array.isArray(keys) || !keys.length || new Set(keys).size !== keys.length ||
      !keys.every(key => typeof key === 'string' && cellPattern.test(key))) return null;
  const all = keys.map(key => key.split(',').map(Number));
  if (!all.every((cell, i) => cell.every(Number.isSafeInteger) && cell.join(',') === keys[i] && inRegion(cell))) return null;
  const frontage = all.filter(([x,y,z]) => z < door[2] && Math.abs(x - door[0]) + Math.abs(z - door[2]) <= 12 &&
    Math.abs(y + 1 - door[1]) <= 3);
  const intact = () => current() && frontage.length > 0 &&
    frontage.every(cell => world.get(...cell) === VILLAGE_ROAD_PAVING_ID);
  if (!intact()) return null;
  const [workplace] = inspectVillageWorkplaces(world, plots, [contract]);
  if (!workplace || !intact()) return null;
  return Object.freeze({ isCurrent: intact, route: workplace.route, publicCell: workplace.publicCell });
}

/** Real stock worker owner reused unchanged, including live worker-station and grounded-player verification.
 * No merchant terms, lodging, new roles, or reviewed-site fallback enter this ordinary branch. */
export async function openOrdinaryFrostmug(ports, receipts, catalog, location) {
  const auth = await authorizeOrdinaryFrostmug(ports, receipts, catalog, location);
  if (!auth?.isCurrent() || typeof ports.readPlayer !== 'function' || typeof ports.readCitizen !== 'function') return null;
  const [workplace] = await openVillageWorkplaces({ ...ports, isCurrent: auth.isCurrent }, {
    scope: receipts.scope, placement: receipts.placement, placementSha256: receipts.placementSha256,
  }, { biome: 'snow', contracts: [contract] });
  return auth.isCurrent() ? workplace ?? null : null;
}
