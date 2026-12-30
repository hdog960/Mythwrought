import {practicalForgePin} from './practical-forge-bearing-pins.mjs';
// One solid wood block beneath the suspended Pack 4 lantern in each pinned
// original. Coordinates stay local. This table confers no bank eligibility.
// The stock bank receiver authenticates the complete original before placement.
// Each row binds the source, dimensions, lantern, voxel and opening counts.
const originals = new Map([
  ['r2:bank:desert:large:01', ['33c0ef960e1b78ef25f69a8d37daa6484ff2097bac199057b3034dab3bd8b80a', [24, 15, 22], [11, 9, 3], 2707, 15]],
  ['r2:bank:desert:large:02', ['7b55fdeaec8c20ff268367ac7998167b05e5a4b43b7dabe6e7d2e336ac7eaf52', [27, 18, 25], [13, 10, 3], 3157, 16]],
  ['r2:bank:desert:small:02', ['effd70c8655cc302e450b7f5637f11511cf9cbc036fb546618ec09c1fb4a6661', [47, 30, 48], [22, 13, 5], 15558, 37]],
  ['r2:bank:enchanted-forest:large:01', ['2f1d7c0be7a3c46a6b7b10fd8a9914d78b09ad1390bb59ccc129ccdac66f9505', [26, 16, 24], [12, 9, 3], 3144, 15]],
  ['r2:bank:enchanted-forest:medium:01', ['3c525b681a50cbf2bd1292e9300e3e78d538219648df48897532425ee656d30b', [20, 13, 19], [9, 8, 3], 1834, 12]],
  ['r2:bank:enchanted-forest:medium:03', ['3e0a733152f98c255f30465459ab7da021774c5ebf79e0e9d23b1634aa7e43d2', [72, 23, 42], [36, 13, 5], 19530, 20]],
  ['r2:bank:enchanted-forest:small:02', ['00c25f3b7bceb27af94662a73163a24725ecd3680166710a73f638998cd3b884', [44, 23, 46], [21, 12, 5], 11688, 58]],
  ['r2:bank:mountain:large:01', ['d2fab0f351e51c44038696d8c8f5c8d87be8653ea8a0f73399541b726dcefce8', [24, 15, 23], [11, 9, 3], 2620, 13]],
  ['r2:bank:mountain:large:02', ['125c004ae31e92f0fcb1f4e337a27a9e367a19fbc8ddfedd44b8c7f1e20777fa', [69, 19, 56], [33, 12, 5], 19510, 20]],
  ['r2:bank:mountain:medium:02', ['81699d4a345c981c39e695f7ab389686828132ca064d53f632469625b5389fb5', [48, 44, 44], [22, 13, 5], 16393, 20]],
  ['r2:bank:mountain:small:01', ['47baba4d5d7cbd5440a260c81f69508ec6122adddc29225c7e5c065f1d747483', [18, 13, 18], [9, 7, 3], 1603, 15]],
  ['r2:bank:snow:large:01', ['9de8bb1b10830c73d98b423f41113869cbc74eb99c050c0c9526a6fadda926b2', [76, 25, 64], [37, 16, 5], 29892, 20]],
  ['r2:bank:snow:large:02', ['79e8030ff3a8c3ee47a929bc89196b9bc2a820ba88cc19f542f01519a5b25e3c', [33, 20, 30], [16, 11, 3], 4439, 16]],
  ['r2:bank:snow:medium:01', ['53820e0a9a6042283b2e88513e1532b7da57e4dc600c226a5c03ad3c91ea4275', [21, 14, 20], [10, 8, 3], 2145, 15]],
  ['r2:bank:snow:small:01', ['092f4fd511d7a23676b586913da95ae77b18b0f5ae1554225f96bc91126b561f', [28, 17, 37], [14, 9, 3], 4417, 16]],
  ['r2:bank:temperate:large:03', ['65c233aa302f7640372aa9a67f409136f9044320dac8418cbbbd06ae85af786b', [39, 21, 36], [19, 12, 3], 6420, 16]],
  ['r2:bank:temperate:medium:01', ['80843803105abe9efd53d7576ec4ee56f742fe7591ab5e8d6b9db34567c165b4', [22, 14, 20], [11, 8, 3], 2266, 15]],
  ['r2:bank:temperate:medium:03', ['42f5c7ef238b976cc03aa4155e751bce52664812c3e216d9a05eb9fb8bad5ca8', [52, 19, 51], [24, 11, 5], 14235, 20]],
  ['r2:bank:temperate:small:01', ['b66e022ef13bc56d8f48ae3e0f78668a02e8c23a78423c6f32ebb5cc57e3f7d1', [55, 23, 70], [26, 14, 5], 21517, 18]],
  ['r2:bank:temperate:small:02', ['a76b99b155e4fe1da3d5e05b7fcf36942e27ce661684d628e25c3200f4dca13d', [43, 29, 44], [20, 12, 5], 12591, 18]],
]);

export const requiresBankLanternSupport = id => originals.has(id);

export function bankLanternSupport(blueprint, plan) {
  const pin = originals.get(blueprint?.id);
  if (!pin || plan?.canonicalId !== blueprint.id || (pin[0] !== plan.sourceVersion && !(()=>{const p=practicalForgePin(blueprint.id);return blueprint.id==='r2:bank:enchanted-forest:small:02'&&p?.previous===pin[0]&&p.sourceVersion===plan.sourceVersion&&JSON.stringify(blueprint.localBearings)===JSON.stringify(p.profile)})()) ||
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
