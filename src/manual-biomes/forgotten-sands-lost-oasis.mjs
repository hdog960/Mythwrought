// Weathered waystones on the dry approach to an existing Desert oasis.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { OASIS_WATER } from './environment-oasis.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';
import { openDesertDiscoveryWitness } from './forgotten-sands-small-discoveries.mjs';

const caps = new Set([rock.pale, rock.red, rock.hardpan, rock.salt, rock.sandstone, rock.banded, rock.mud]);
const waystones = [[-4, 7, 3], [-4, 8, 2], [-5, 7, 1], [4, 7, 3], [4, 8, 2], [5, 7, 1]];

export function surveyLostOasis(world, { x, z, turn, reservedAt = () => false }) {
  if (![x, z, turn].every(Number.isSafeInteger) || turn < 0 || turn > 3 || typeof reservedAt !== 'function') return null;
  const biome = v6BiomeAt(x, z, world.seed), oasis = world._oasisNear(x, z, 0, biome);
  if (biome?.name !== 'desert' || biome.weight < .88 || oasis?.center[0] !== x || oasis?.center[2] !== z || oasis.water.length !== 49)
    return null;
  const waterY = oasis.center[1];
  const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
  const at = (run, cross) => [x + run * dx - cross * dz, z + run * dz + cross * dx];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  if (oasis.water.some(([a, y, b]) => protectedAt(a, y, b) || world.get(a, y, b) !== OASIS_WATER.id)) return null;
  const vacant = (a, y, b) => !protectedAt(a, y, b) && world.get(a, y, b) === BLOCK.AIR;
  function floor(a, b) {
    const region = v6BiomeAt(a, b, world.seed);
    if (region?.name !== 'desert' || region.weight < .85) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    if (y < waterY || y > waterY + 4 || !caps.has(world.get(a, y, b)) || protectedAt(a, y, b) ||
        protectedAt(a, y - 1, b) || world.get(a, y - 1, b) === BLOCK.AIR) return null;
    return y;
  }
  const approach = [], cells = [], footings = [];
  for (let run = -5; run <= 5; run++) {
    const [a, b] = at(run, 6), y = floor(a, b);
    if (y === null || (approach.length && Math.abs(y + 1 - approach.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, y + dy, b))) return null;
    approach.push([a, y + 1, b]);
  }
  for (const [run, cross, height] of waystones) {
    const [a, b] = at(run, cross), y = floor(a, b);
    if (y === null || oasis.columns.has(a + ',' + b)) return null;
    footings.push([a, y, b]);
    for (let dy = 1; dy <= height; dy++) {
      if (!vacant(a, y + dy, b)) return null;
      cells.push([a, y + dy, b, dy === height ? rock.banded : rock.sandstone]);
    }
  }
  return { name: 'Lost Oasis', origin: [x, waterY, z], axis: turn % 2 === 0 ? 'x' : 'z', cells, footings,
    approach, water: oasis.water.map(cell => cell.slice(0, 3)) };
}

export const openLostOasisWitness = openDesertDiscoveryWitness;
