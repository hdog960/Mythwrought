import { biome130Block, isBiome130BlockId } from '../../src/biome130-registry.mjs';
import { createWallPlacementContract, planWallPlacement } from '../../src/building-pool/unified/wall-placement.mjs';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { environmentGround } from '../../src/environment-ground.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };

/** Build a read-only plan using the disposable generated-world fixture adapter. */
export function planNativeWallSite(blueprint, sourceVersion, site, natural) {
  const biome = blueprint.biome === 'enchanted-forest' ? 'enchanted' : blueprint.biome;
  const contract = createWallPlacementContract(blueprint, {
    sourceVersion, orientations: [site.turns], surfaceKinds: [biome],
    maxFoundationDepth: site.maximumFillDepth, maxFoundationCells: site.foundationFill,
    maxSurfaceRise: site.maximumFillDepth,
  });
  const surfaceCache = new Map();
  function surfaceAt(x, z) {
    const key = x + ',' + z;
    if (surfaceCache.has(key)) return surfaceCache.get(key);
    const kind = v6BiomeAt(x, z, natural.seed)?.name;
    let surface = null;
    for (let y = WORLD_MAX_Y; y >= -4; y--) {
      const id = natural.get(x, y, z);
      if (id === BLOCK.AIR) continue;
      const bearing = isBiome130BlockId(id) ? biome130Block(id).solid
        : environmentGround(id) || [BLOCK.STONE, BLOCK.DIRT, BLOCK.GRASS].includes(id);
      surface = { kind, topY: y, bearing: Boolean(bearing && collides(natural, x + .5, y + .9, z + .5)) };
      break;
    }
    surfaceCache.set(key, surface);
    return surface;
  }

  function isClear({ min: [x0, y0, z0], max: [x1, y1, z1] }) {
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      for (let y = y0; y < y1; y++) if (natural.get(x, y, z) !== BLOCK.AIR) return false;
    }
    return true;
  }

  const approachCache = new Map();
  function approach({ at, facing }) {
    const [x, y, z] = at;
    const key = at.join(',') + ':' + facing;
    if (approachCache.has(key)) return approachCache.get(key);
    const [dx, dz] = directions[facing];
    const lane = [];
    const fill = [];
    let lastFeet = y;
    for (let step = 1; step <= 10; step++) {
      const wx = x + step * dx;
      const wz = z + step * dz;
      const surface = surfaceAt(wx, wz);
      if (!surface?.bearing || surface.kind !== biome) return null;
      const naturalFeet = surface.topY + 1;
      const feet = Math.max(naturalFeet, y - step);
      if (Math.abs(feet - lastFeet) > 1 ||
          !isClear({ min: [wx, naturalFeet, wz], max: [wx + 1, feet + 2, wz + 1] })) return null;
      if (feet > naturalFeet) fill.push({ x: wx, z: wz, fromY: naturalFeet, toYExclusive: feet });
      lane.push([wx, feet, wz]);
      lastFeet = feet;
    }
    const result = { lane, fill };
    approachCache.set(key, result);
    return result;
  }

  const plan = planWallPlacement(contract, site, {
    surfaceAt, isClear,
    canUseEntrance: anchor => approach(anchor) !== null,
    canConnectRoad: anchor => approach(anchor) !== null,
  });
  if (!plan.ok) return { contract, plan };
  const approaches = [];
  const approachFill = [];
  for (const anchor of plan.entrances) {
    const { lane, fill } = approach(anchor);
    approaches.push({ openingId: anchor.openingId, threshold: anchor.at, lane });
    approachFill.push(...fill);
  }
  return { contract, plan, approaches, approachFill };
}
