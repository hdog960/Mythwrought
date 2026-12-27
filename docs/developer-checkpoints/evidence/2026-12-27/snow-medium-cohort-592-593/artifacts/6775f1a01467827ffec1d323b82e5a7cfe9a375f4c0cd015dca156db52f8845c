import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { openStandaloneStableShelter } from './icetrail-animal-shelter.mjs';

const scopeId = 'civ:surface-v1:19:3:4';
const exactPlacement = '6f534cacecd2f1d21715beaed5e114b326db60304c064892adaaf485a8d50634';
const exactPaving = '929d7a1550643474133a60a8ccb382081e1e873e87535571ddc16c5603e32caf';
const origin = [2795, 13, 3629];

function stall(first, last, gaps) {
  return [15, 14, 13, 12, 11].flatMap(x => Array.from({ length: last - first + 1 }, (_, offset) => first + offset)
    .filter(z => x !== 13 || !gaps.includes(z))
    .map(z => [x, z, x >= 14 ? 6 : 5]));
}

const pens = new Map([
  ['quiet-stall', stall(2, 8, [4, 7])],
  ['rest-stall', stall(10, 17, [12, 15])],
]);
const policy = {
  canonicalId: 'r1:stable:desert:medium:001',
  sourceVersion: '586794cc6570ca112d5a1cd1ca4cd78d9271b694dfa5fae8f025d3316875d81d',
  turns: 1, label: 'Ochreshade Split-Yard Stable', floor: BLOCK.STONE, roofAsset: 'live:wood',
  columnsByPen: [...pens.values()], columns: [...pens.values()].flat(),
};

/** Read the two authored stalls only after the ordinary owner verifies this exact v120 Town pair. */
export function openReviewedOchreshadeShelter(world, { scope, placementSha256, pavedStageSha256 }, plots, isCurrent) {
  if (scope.site !== scopeId || scope.seed !== 19 || scope.generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR ||
      world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator ||
      placementSha256 !== exactPlacement || pavedStageSha256 !== exactPaving || !isCurrent()) return null;
  const plot = plots.find(({ canonicalId, sourceVersion, turns }) =>
    canonicalId === policy.canonicalId && sourceVersion === policy.sourceVersion && turns === policy.turns);
  if (!plot || !plot.origin.every((coordinate, axis) => coordinate === origin[axis])) return null;
  return openStandaloneStableShelter(world, plot, isCurrent, policy);
}
