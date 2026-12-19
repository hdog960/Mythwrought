import { mountainV8DatabaseFactory } from '../manual-biomes/mountain-v8-isolated-storage.mjs';
import { inspectSettlementHomes } from './desert-village-residents.mjs';
import { readVillageCohortPlacements, readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { registerSettlementResidents } from './reviewed-settlement-residents.mjs';
import { readCombinedVillagePlacementReceipt } from './service-placement.mjs';

const site = 'civ:surface-v1:2131249359:6:2';
const seed = 2131249359;
const generator = 'mythwrought-world-ascension-v120';
const placementDigest = 'b71b0202e38d5a20ccab5edc02d4e8bc71f23d9997e71336843d3b0587d76df8';
const pavingDigest = '159b95e0e867bb0eb9bb56f2574983466b46cb758c1fc82f0c3b856a5cc257e7';
const extensionDigest = '172fa75a04574aca9d68f5ca000c04e59ec8bdc045c069f2c40bc44bc911441e';
const origin = [5111, 13, 1846];
const template = {
  house: 'r1:house:desert:small:005',
  sourceVersion: 'c241a56b13f9a995423d39df3f484fc41c778fd68a9d87aeb46fb43dcd5807cb',
  origin: [0, 0, 0], turns: 0, room: 'bed', bed: [3, 1, 12], bedVariant: 'wanderer-quilt', bedRotation: 0,
  route: [
    [7.6, 1, 1.5], [7.6, 1, 2.5], [7.5, 1, 2.5], [6.5, 1, 2.5], [5.5, 1, 2.5],
    [4.5, 1, 2.5], [4.5, 1, 3.5], [4.5, 1, 4.5], [4.5, 1, 5.5], [4.5, 1, 6.5],
    [4.5, 1, 7.5], [4.5, 1, 8.5], [4.6, 1, 8.5], [4.6, 1, 9.5], [4.6, 1, 10.5],
    [4.5, 1, 10.5], [3.5, 1, 10.5], [2.5, 1, 10.5], [2.5, 1, 11.5], [2.5, 1, 12.5],
  ],
};

function isSunford(world, scope) {
  return scope.site === site && scope.seed === seed && scope.generator === generator &&
    world?.seed === seed && world.base?.generationProfile?.generator === generator;
}

export function inspectSunfordMirageHome(world, scope, plots) {
  if (!isSunford(world, scope)) return [];
  const exact = plots.filter(plot => plot.canonicalId === template.house &&
    origin.every((value, axis) => plot.origin[axis] === value));
  return inspectSettlementHomes(world, site, exact, [template], 'desert');
}

// This reader runs after ordinary startup has authenticated the placement and road.
// The extension is a separate receipt, so all earlier residents keep their registration and save keys.
export async function openSunfordMirageResidents(ports, { scope, placement, placementSha256, pavedStageSha256 }) {
  const world = ports.getWorld();
  const isCurrent = () => ports.getWorld() === world && ports.isCurrent();
  if (!isSunford(world, scope) || placementSha256 !== placementDigest ||
      pavedStageSha256 !== pavingDigest || !isCurrent()) return [];
  const baseline = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  if (!baseline || baseline.some(plot => plot.canonicalId === template.house)) return [];
  const placementReference = villagePlacementReceiptReference(scope, extensionDigest, 'extension', 'mirage-saltcourt-home');
  const result = await readCombinedVillagePlacementReceipt({
    indexedDB: ports.indexedDB, reference: placementReference, isCurrent,
  }).catch(() => null);
  if (!result?.ok || !result.replayed || result.receipt.revision !== 3 || !isCurrent()) return [];
  const plots = readVillageExtensionPlacements(placementReference, result.receipt.outcome);
  if (plots?.length !== baseline.length + 1 ||
      !baseline.every((plot, index) => JSON.stringify(plot) === JSON.stringify(plots[index]))) return [];
  const homes = inspectSunfordMirageHome(world, scope, plots.slice(-1));
  return registerSettlementResidents({ ...ports, isCurrent, indexedDB: mountainV8DatabaseFactory(ports.indexedDB) }, {
    scope, placement: result.receipt, placementReference, plots, homes,
    displayName: 'Desert Town Resident', biome: 'desert', scopeToSite: true,
  });
}
