// One solid wood block beneath the suspended Pack 4 lantern in each pinned
// original. Coordinates stay local. This table confers no bank eligibility.
// The stock bank receiver authenticates the complete original before placement.
// Each row binds the source, dimensions, lantern, voxel and opening counts.
const originals = new Map([
  ['r2:bank:desert:large:01', ['33c0ef960e1b78ef25f69a8d37daa6484ff2097bac199057b3034dab3bd8b80a', [24, 15, 22], [11, 9, 3], 2707, 15]],
  ['r2:bank:desert:large:02', ['7b55fdeaec8c20ff268367ac7998167b05e5a4b43b7dabe6e7d2e336ac7eaf52', [27, 18, 25], [13, 10, 3], 3157, 16]],
  ['r2:bank:desert:small:02', ['effd70c8655cc302e450b7f5637f11511cf9cbc036fb546618ec09c1fb4a6661', [47, 30, 48], [22, 13, 5], 15558, 37]],
  ['r2:bank:enchanted-forest:large:01', ['2f1d7c0be7a3c46a6b7b10fd8a9914d78b09ad1390bb59ccc129ccdac66f9505', [26, 16, 24], [12, 9, 3], 3144, 15]],
  ['r2:bank:enchanted-forest:medium:01', ['3a946ab81eec98d621c63517013140c94dfe1ba72c83c68b1d7a8e4c2c0b55d2', [20, 13, 19], [9, 8, 3], 1832, 12]],
  ['r2:bank:enchanted-forest:medium:03', ['3e0a733152f98c255f30465459ab7da021774c5ebf79e0e9d23b1634aa7e43d2', [72, 23, 42], [36, 13, 5], 19530, 20]],
  ['r2:bank:enchanted-forest:small:02', ['00c25f3b7bceb27af94662a73163a24725ecd3680166710a73f638998cd3b884', [44, 23, 46], [21, 12, 5], 11688, 58]],
  ['r2:bank:mountain:large:01', ['d9831a6966688058c815efdfbeca8f3fbab40a82d2477290f185848847df7faa', [24, 15, 23], [11, 9, 3], 2618, 13]],
  ['r2:bank:mountain:large:02', ['125c004ae31e92f0fcb1f4e337a27a9e367a19fbc8ddfedd44b8c7f1e20777fa', [69, 19, 56], [33, 12, 5], 19510, 20]],
  ['r2:bank:mountain:medium:02', ['81699d4a345c981c39e695f7ab389686828132ca064d53f632469625b5389fb5', [48, 44, 44], [22, 13, 5], 16393, 20]],
  ['r2:bank:mountain:small:01', ['ab6d12d42568a9660aa843436072399d96fbf0e68a74d286703d5a073807635e', [18, 13, 18], [9, 7, 3], 1601, 15]],
  ['r2:bank:snow:large:01', ['9de8bb1b10830c73d98b423f41113869cbc74eb99c050c0c9526a6fadda926b2', [76, 25, 64], [37, 16, 5], 29892, 20]],
  ['r2:bank:snow:large:02', ['5e46ac1caae06bcdb5af0ea57eb9ef15084b46a5b18a6e6fb4ea882fb168bb2d', [33, 20, 30], [16, 11, 3], 4437, 16]],
  ['r2:bank:snow:medium:01', ['3f5c2d64b74cf3ac27d514b668b5eb7bce456bff69a2fb9538e51c0b8d148e50', [21, 14, 20], [10, 8, 3], 2143, 15]],
  ['r2:bank:snow:small:01', ['ac15ad8140d1a00c17e373689c0d2b45605201652294688b89fe69182b204b9e', [28, 17, 37], [14, 9, 3], 4415, 16]],
  ['r2:bank:temperate:large:03', ['c91165683e31c277071efa44250271ac1d53cad861e5d09833386cacb741c6fb', [39, 21, 36], [19, 12, 3], 6418, 16]],
  ['r2:bank:temperate:medium:01', ['e2f40bac38ab139a9f2b8535accd6e7b259536b91b677e5c95d508b2c33e606e', [22, 14, 20], [11, 8, 3], 2264, 15]],
  ['r2:bank:temperate:medium:03', ['a7b78eb95d035136adf88f8ba603dd863e76996a56fe7e0df6e76c052f6d8732', [52, 19, 51], [24, 11, 5], 14233, 20]],
  ['r2:bank:temperate:small:01', ['b66e022ef13bc56d8f48ae3e0f78668a02e8c23a78423c6f32ebb5cc57e3f7d1', [55, 23, 70], [26, 14, 5], 21517, 18]],
  ['r2:bank:temperate:small:02', ['98c5542e9f280682be4557b9a2b2caffe16f1bf610a20f49059408c4de1320d9', [43, 29, 44], [20, 12, 5], 12589, 18]],
]);

export const requiresBankLanternSupport = id => originals.has(id);

export function bankLanternSupport(blueprint, plan) {
  const pin = originals.get(blueprint?.id);
  if (!pin || plan?.canonicalId !== blueprint.id || pin[0] !== plan.sourceVersion ||
      plan.turns !== undefined && plan.turns !== 0 || blueprint.category !== 'bank' ||
      blueprint.id.split(':')[2] !== blueprint.biome || blueprint.id.split(':')[3] !== blueprint.size ||
      !Array.isArray(blueprint.voxels) || !Array.isArray(blueprint.openings)) return null;
  const [, dimensions, lantern, voxelCount, openingCount] = pin;
  const [x, y, z] = lantern;
  if (['x', 'y', 'z'].some((key, i) => dimensions[i] !== blueprint.extents?.[key]) ||
      blueprint.voxels.length !== voxelCount || blueprint.openings.length !== openingCount) return null;
  let matches = 0;
  for (const cell of blueprint.voxels) {
    if (cell.x === x && cell.z === z && cell.y === y - 1) return null;
    if (cell.material !== 'pack4:035') continue;
    if (cell.x !== x || cell.y !== y || cell.z !== z || cell.kind !== 'decor' ||
        cell.physicalVariant !== undefined || cell.orientation !== undefined ||
        cell.role !== (z === 3 ? 'suspended-light-no-emission' : 'noninteractive-market-lantern')) return null;
    matches++;
  }
  if (matches !== 1 || blueprint.openings.some(o => o.x === x && o.z === z &&
      o.y <= y - 1 && o.y + (o.clearHeightCells ?? 2) > y - 1)) return null;
  return { at: [x, y - 1, z], lantern: [...lantern], asset: 'live:wood',
    reason: 'creator-approved-solid-wood-under-original-lantern' };
}

// Use original-general-store's exterior-facing rule on the two exact
// unprofiled plaster banks. Fablegrove's interior posts have no exterior
// edge. Retain the stock yaw zero for those same-cell solid plaster cubes.
export function bankStructuralChoices(blueprint, plan) {
  const arcade = blueprint?.id === 'r2:bank:enchanted-forest:small:02';
  if (!arcade && blueprint?.id !== 'r2:bank:enchanted-forest:medium:01') return [];
  if (!bankLanternSupport(blueprint, plan)) return null;
  const occupied = new Set(blueprint.voxels.map(v => [v.x, v.y, v.z].join(',')));
  if (occupied.size !== blueprint.voxels.length) return null;
  const choices = [];
  let interior = 0;
  for (const cell of blueprint.voxels) {
    if (cell.material !== 'pack5:079') continue;
    if (cell.kind !== 'wall' || cell.physicalVariant !== undefined || cell.orientation !== undefined) return null;
    const { x, y, z } = cell;
    const outside = [[0, -1, 2], [0, 1, 0], [-1, 0, 1], [1, 0, 3]]
      .find(([dx, dz]) => !occupied.has([x + dx, 1, z + dz].join(',')));
    if (!outside) {
      if (!arcade) return null;
      interior++;
    }
    choices.push({ at: [x, y, z], asset: cell.material, variant: 'chalk-lime-oak-backed',
      orientation: outside?.[2] ?? 0, authoredUse: 'structural-wall' });
  }
  if (arcade) return choices.length === 3156 && interior === 581 ? choices : null;
  return choices.length === 507 ? choices : null;
}
