import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { openDesertDiscoveryWitness } from './forgotten-sands-small-discoveries.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';

const dry = new Set([rock.pale, rock.red, rock.hardpan, rock.sandstone, rock.banded, rock.varnish]);
const excavatable = new Set([...dry, BLOCK.DIRT, BLOCK.STONE]);

export function surveyLostTemple(world, { x, z, axis, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) || typeof reservedAt !== 'function') return null;
  const at = (run, side) => axis === 'x' ? [x + run, z + side] : [x + side, z + run];
  const protectedAt = (a, y, b) => reservedAt(a, y, b) || world.edits.has(worldKey(a, y, b)) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .91 || world._oasisNear(a, b, 3, biome)) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    return dry.has(column.get(y)) && world.get(a, y, b) === column.get(y) ? y : null;
  }
  const top = cap(x, z);
  if (top === null || top < 8 || top > 14) return null;
  const cells = [], footings = [], roof = [], route = [], floor = top - 4;
  for (let run = -9; run <= 7; run++) {
    // Leave two low, open stations beyond the steps so a running player
    // can land before entering beneath the retained roof.
    const covered = run >= -1;
    const level = top - Math.min(4, Math.max(0, run + 7));
    const width = run >= 0 ? 3 : 1;
    for (let side = -width; side <= width; side++) {
      const [a, b] = at(run, side), surface = cap(a, b);
      if (surface === null || Math.abs(surface - top) > 1 ||
          !excavatable.has(world.get(a, level, b)) || protectedAt(a, level, b)) return null;
      footings.push([a, level, b]);
      if (side === 0) route.push([a, level + 1, b]);
      const ceiling = covered ? floor + 4 : Math.max(surface + 1, level + 3);
      for (let y = level + 1; y <= ceiling; y++) {
        const id = world.get(a, y, b);
        if (protectedAt(a, y, b)) return null;
        if (covered && y === ceiling) {
          if (!excavatable.has(id)) return null;
          roof.push([a, y, b]);
        } else if (excavatable.has(id)) {
          cells.push([a, y, b, BLOCK.AIR]);
        } else if (covered || id !== BLOCK.AIR) return null;
      }
    }
  }
  // Retain the chamber enclosure and expose six banded sandstone pilasters.
  for (let run = -3; run <= 8; run++) {
    const sides = run === 8 ? [-3, -2, -1, 0, 1, 2, 3] :
      run === -1 ? [-3, -2, 2, 3] : run < 0 ? [-2, 2] : [-4, 4];
    for (const side of sides) {
      const [a, b] = at(run, side);
      if (cap(a, b) < top) return null;
      for (let y = floor; y <= top; y++) {
        if (!excavatable.has(world.get(a, y, b)) || protectedAt(a, y, b)) return null;
        if ([1, 4, 7].includes(run) && y > floor && y < top) {
          cells.push([a, y, b, y === top - 1 ? rock.banded : rock.sandstone]);
        }
      }
    }
  }
  return { name: 'Lost Temple', origin: [x, top, z], axis, cells, footings, roof, route };
}

export const openLostTempleWitness = openDesertDiscoveryWitness;
