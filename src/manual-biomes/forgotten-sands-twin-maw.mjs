// Two adjacent sandstone mouths on intact Desert ground.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';
import { openDesertDiscoveryWitness } from './forgotten-sands-small-discoveries.mjs';

const caps = new Set([rock.pale, rock.red, rock.hardpan, rock.salt, rock.sandstone, rock.banded]);

export function surveyTwinMawSentinel(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (run, cross) => axis === 'x' ? [x + run, z + cross] : [x + cross, z + run];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const air = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .88 || world._oasisNear(a, b, 2, biome)) return null;
    const y = Math.max(...world._columnPlan(a, b).keys());
    return y >= 4 && y <= 13 && caps.has(world.get(a, y, b)) && !protectedAt(a, y, b) &&
      !protectedAt(a, y - 1, b) && world.get(a, y - 1, b) !== BLOCK.AIR ? y : null;
  }
  const basal = cap(x, z);
  if (basal === null) return null;
  const cells = new Map(), footings = [], routes = [], crests = [];
  function add(run, cross, bottom, top, id) {
    const [a, b] = at(run, cross);
    for (let y = bottom; y <= top; y++) {
      if (!air(a, y, b)) return false;
      cells.set(worldKey(a, y, b), [a, y, b, id]);
    }
    return true;
  }
  for (const center of [-3, 3]) {
    const route = [];
    for (let run = -6; run <= 6; run++) {
      const [a, b] = at(run, center), ground = cap(a, b);
      if (ground === null || Math.abs(ground - basal) > 1 || (route.length && Math.abs(ground + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => air(a, ground + dy, b))) return null;
      route.push([a, ground + 1, b]);
    }
    routes.push(route);
    for (let run = -1; run <= 1; run++) {
      for (const side of [-2, 2]) {
        const [a, b] = at(run, center + side), ground = cap(a, b);
        if (ground === null || Math.abs(ground - basal) > 1 ||
          !add(run, center + side, ground + 1, basal + 5, rock.sandstone)) return null;
        footings.push([a, ground, b]);
      }
      for (const side of [-1, 0, 1]) {
        const lintel = basal + (side === 0 ? 5 : 4);
        if (!add(run, center + side, lintel, basal + 6, side === 0 ? rock.banded : rock.sandstone)) return null;
      }
    }
    for (const side of [-1, 1]) {
      if (!add(-2, center + side, basal + 5, basal + 6, rock.varnish) ||
        !add(-1, center + side, basal + 7, basal + 7, rock.banded)) return null;
    }
    const [a, b] = at(-1, center);
    crests.push([a, basal + 6, b]);
  }
  return { name: 'Twin-Maw Sentinel', origin: [x, basal, z], axis, cells: [...cells.values()], footings, routes, crests };
}

export function openTwinMawSentinelWitness(world, plan, physicalRegionAt) {
  if (typeof physicalRegionAt !== 'function') throw new TypeError('Use the released physical height owner');
  const overlay = openDesertDiscoveryWitness(world, plan), occupied = new Set();
  for (const [x, y, z] of plan.cells) {
    const owner = physicalRegionAt(x, y, z);
    if (owner.kind === 'upper') occupied.add(owner.key);
  }
  return Object.create(overlay, {
    upperNaturalOccupied: { value: key => occupied.has(key) || overlay.upperNaturalOccupied(key) }
  });
}
