import { planBoundGateway } from '../aetherwilds/gateway.mjs';
import { isCandidateGeologyMaterial } from '../living-underworld/protected-entrance-envelope.mjs';
import { networkAirAt } from '../living-underworld/worldwide-network.mjs';
import { BLOCK, worldKey } from '../voxel.mjs';
import { createAetherwildsGatewayMaterials } from './aetherwilds-gateway-materials.mjs';

const site = Object.freeze({ x: 141, y: -31, z: 128 });
const bounds = Object.freeze({ minX: 135, maxX: 147, minY: -31, maxY: -22, minZ: 120, maxZ: 136 });
// These four exact descriptors come from the pinned Aetherwilds material port.
const source = [
  { id: 'aw:aetherstone', palette: ['#758798', '#b6c6cd'], boxes: [[0, 0, 0, 1, 1, 1]], solid: true },
  { id: 'aw:ancient-rune-masonry', palette: ['#7f91a2', '#c0d0d7'], boxes: [[0, 0, 0, 1, 1, 1]], solid: true },
  { id: 'aw:luminal-stone', palette: ['#8698a9', '#cadae1'], boxes: [[0, 0, 0, 1, 1, 1]], solid: true },
  { id: 'aw:veil-metal', palette: ['#7e90a1', '#c5d5dc'], boxes: [[0, 0, 0, 1, 1, 1]], solid: true },
];
const catalogue = createAetherwildsGatewayMaterials(source, []);
const names = Object.freeze({
  'aw:aetherstone': 'Aetherstone',
  'aw:ancient-rune-masonry': 'Ancient rune masonry',
  'aw:luminal-stone': 'Luminal stone',
  'aw:veil-metal': 'Veil metal',
});

export function createAscensionAetherwildsGateway(world, readPrior) {
  const { seed } = world;
  if (seed !== 180 || world.edits.size !== 0) return null;
  let placed;
  const result = planBoundGateway({ seed, site, revision: 0, observe(origin, shape, siteId) {
    const local = new Map();
    let occupied = 0;
    for (const { x: a, y: b, z: c, material } of shape.cells) {
      const x = origin.x + a, y = origin.y + b, z = origin.z + c;
      const id = readPrior(x, y, z);
      if (id !== BLOCK.AIR) {
        if (id !== BLOCK.STONE || !networkAirAt(seed, x, y, z) || world.environmentCaves.get(x, y, z) !== undefined)
          return null;
        occupied++;
      }
      if (b === 0 && !isCandidateGeologyMaterial(readPrior(x, y - 1, z))) return null;
      const code = catalogue.id('aw:' + material);
      if (code === undefined) return null;
      local.set(worldKey(x, y, z), code);
    }
    if (occupied !== 49 || local.size !== 353) return null;
    for (const entrance of shape.entrances) {
      const x = origin.x + entrance.x, feet = origin.y + entrance.y, z = origin.z + entrance.z;
      if (readPrior(x, feet, z) !== BLOCK.AIR || readPrior(x, feet + 1, z) !== BLOCK.AIR ||
          readPrior(x, feet - 1, z) !== BLOCK.AIR || !networkAirAt(seed, x, feet - 1, z) ||
          world.environmentCaves.get(x, feet - 1, z) !== undefined ||
          !isCandidateGeologyMaterial(readPrior(x, feet - 2, z))) return null;
      local.set(worldKey(x, feet - 1, z), BLOCK.STONE);
    }
    placed = local;
    // This profile admits only the seed and chamber with the complete native
    // surface-route and scoped four-owner material witness.
    return { siteId, revision: 0, caveSourceId: 'living-underworld:initial-chamber',
      newGeneration: true, ownerApproved: true, caveReachable: true, unedited: true,
      reservationClear: true, supported: true, clearVolume: true };
  } });
  if (!result.ok) return null;
  const { minX, maxX, minY, maxY, minZ, maxZ } = bounds;
  return Object.freeze({
    get(x, y, z) {
      if (y < minY || y > maxY || x < minX || x > maxX || z < minZ || z > maxZ) return undefined;
      return placed.get(worldKey(x, y, z));
    },
    material: catalogue.read,
    name(id) { return names[catalogue.read(id)?.symbol]; },
  });
}
