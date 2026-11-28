// Two D8 formations built on existing dry caps beside a clear approach.
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from './desert-m3.mjs';
import { v6BiomeAt } from './v6-balanced-biomes.mjs';
import { openDesertCelestialWitness } from './forgotten-sands-three-moon-observatory.mjs';

const dry = new Set([rock.pale, rock.red, rock.hardpan, rock.salt, rock.sandstone, rock.banded]);
const forms = {
  'singing-spires': {
    name: 'Singing Spires', body: rock.sandstone, top: rock.banded,
    columns: [[-5, -4, 7], [-5, -3, 3], [-4, -4, 4], [-2, 4, 9], [-2, 5, 4], [-1, 4, 4],
      [0, -5, 11], [0, -6, 5], [1, -5, 5], [3, 4, 8], [3, 5, 3], [4, 4, 4], [6, -3, 5], [7, -3, 2]]
  },
  'serpent-altars': {
    name: 'Serpent Altars', body: rock.varnish, top: rock.banded,
    columns: [[-6, -4, 1], [-5, -4, 2], [-4, -4, 2], [-3, -4, 2], [-3, -5, 2], [-2, -5, 3],
      [-1, -5, 3], [0, -5, 3], [0, -4, 3], [1, -4, 3], [1, -3, 3], [2, -3, 3], [3, -3, 3],
      [3, -2, 4], [4, -2, 5], [5, -2, 4], [4, -3, 3], [-2, 3, 2], [-1, 3, 2], [3, 3, 2], [4, 3, 2]]
  }
};

export function surveyDesertCelestialForm(world, { x, z, axis, family, reservedAt = () => false }) {
  if (![x, z].every(Number.isSafeInteger) || !['x', 'z'].includes(axis) ||
      !Object.hasOwn(forms, family) || typeof reservedAt !== 'function') return null;
  const form = forms[family];
  const at = (along, across) => axis === 'x' ? [x + along, z + across] : [x + across, z + along];
  const protectedAt = (a, y, b) => world.edits.has(worldKey(a, y, b)) || reservedAt(a, y, b) ||
    world.environmentCaves.get(a, y, b) !== undefined;
  const vacant = (a, y, b) => world.get(a, y, b) === BLOCK.AIR && !protectedAt(a, y, b);
  function cap(a, b) {
    const biome = v6BiomeAt(a, b, world.seed);
    if (biome?.name !== 'desert' || biome.weight < .89 || world._oasisNear(a, b, 3, biome)) return null;
    const column = world._columnPlan(a, b), y = Math.max(...column.keys());
    if (y < 3 || y > 12 || !dry.has(column.get(y)) || world.get(a, y, b) !== column.get(y) ||
        protectedAt(a, y, b) || protectedAt(a, y - 1, b) || world.get(a, y - 1, b) === BLOCK.AIR) return null;
    return y;
  }
  const floor = cap(x, z);
  if (floor === null || floor + Math.max(...form.columns.map(row => row[2])) > 19) return null;
  const route = [], cells = [], footings = [];
  for (let along = -6; along <= 6; along++) {
    const [a, b] = at(along, 0), y = cap(a, b);
    if (y === null || Math.abs(y - floor) > 1 || (route.length && Math.abs(y + 1 - route.at(-1)[1]) > 1) ||
        ![1, 2, 3].every(dy => vacant(a, y + dy, b))) return null;
    route.push([a, y + 1, b]);
  }
  for (const [along, across, height] of form.columns) {
    const [a, b] = at(along, across), ground = cap(a, b), crest = floor + height;
    if (ground === null || Math.abs(ground - floor) > 2 || ground >= crest) return null;
    footings.push([a, ground, b]);
    for (let y = ground + 1; y <= crest; y++) {
      if (!vacant(a, y, b)) return null;
      cells.push([a, y, b, y === crest ? form.top : form.body]);
    }
  }
  const crest = cells.reduce((highest, row) => row[1] > highest[1] ? row : highest).slice(0, 3);
  return { name: form.name, family, origin: [x, floor, z], axis, cells, footings, route, crest };
}

export const openDesertCelestialFormWitness = (world, plan) => openDesertCelestialWitness(world, plan, plan.name);
