// U10 deep crystal outcrop trial inside a supported native chamber.
import { BLOCK, worldKey } from '../voxel.mjs';
import { surveySupportedNetworkChamber } from './supported-network-chamber.mjs';

const clusters = [[-6, -5, 4], [5, -5, 5], [-5, 6, 4], [6, 5, 4]];

export function surveyChamberCrystalDiscovery(world, options) {
  if (options.layer !== 3) return null;
  const chamber = surveySupportedNetworkChamber(world, options);
  if (!chamber) return null;
  const { hub, feet } = chamber, cells = new Map(), roots = [];
  for (const [dx, dz, height] of clusters) {
    const x = hub.x + dx, z = hub.z + dz;
    const ribs = [[0, 0, height], [-Math.sign(dx), 0, height - 2], [0, Math.sign(dz), height - 2], [Math.sign(dx), 0, height - 3]];
    for (const [a, b, h] of ribs) {
      const px = x + a, pz = z + b, support = chamber.witness.get(px, feet - 1, pz);
      if (support !== BLOCK.DEEPSTONE && support !== BLOCK.STONE) return null;
      roots.push([px, feet - 1, pz]);
      if (chamber.witness.get(px, feet + h, pz) !== BLOCK.AIR) return null;
      for (let y = feet; y < feet + h; y++) {
        const key = worldKey(px, y, pz);
        if (cells.has(key) || chamber.witness.get(px, y, pz) !== BLOCK.AIR || world.edits.has(key)) return null;
        cells.set(key, [px, y, pz, BLOCK.CRYSTAL]);
      }
    }
  }
  const read = (x, y, z) => cells.get(worldKey(x, y, z))?.[3] ?? chamber.witness.get(x, y, z);
  const witness = Object.create(chamber.witness, { get: { value: read }, naturalAndLandmarkBlock: { value: read } });
  return { chamber, roots, cells: [...cells.values()], witness };
}
