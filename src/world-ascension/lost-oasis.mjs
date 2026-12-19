// Original Forgotten Sands waystones from the protected 51f2c39ca source.
// Weathered waystones on the dry approach to an existing Desert oasis.
import { WORLD_MAX_Y } from '../depth.mjs';
import { BLOCK, worldKey } from '../voxel.mjs';
import { M3_DESERT_IDS as rock } from '../manual-biomes/desert-m3.mjs';
import { OASIS_WATER, oasisSites } from '../manual-biomes/environment-oasis.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { stepPlayer } from '../physics.mjs';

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

const tileSize = 128, margin = 20;
const radius = Math.max(...waystones.map(([run, cross]) => Math.max(Math.abs(run), Math.abs(cross))));
const regionSamples = [0, 64, 127], cacheTiles = 32;

// Keep the original catalog's straight walk and settled end pose for deciding
// which approach to mount. A successful waypoint walk alone can select a different bank.
export function walkDesertDiscoveryApproach(world, route, axis) {
  const [x, feet, z] = route[0], end = route.at(-1), component = axis === 'x' ? 0 : 2;
  const direction = Math.sign(end[component] - route[0][component]);
  const yaw = axis === 'x' ? direction * Math.PI / 2 : direction > 0 ? 0 : Math.PI;
  const actor = { x: x + .5, feet, z: z + .5, yaw, vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  const goal = end[component] + .5, along = () => component === 0 ? actor.x : actor.z;
  let frames = 0;
  while ((goal - along()) * direction > .1 && frames < 400) {
    if (stepPlayer(world, actor, { forward: 1 }, 1 / 60).hitWall) return false;
    frames++;
  }
  for (let i = 0; i < 25; i++) stepPlayer(world, actor, {}, 1 / 60);
  return frames < 400 && actor.onGround && Math.abs(actor.feet - end[1]) < .16 && Math.abs(goal - along()) < .5;
}

export function desertApproachCells(routes) {
  const reserved = new Set();
  for (const route of routes) for (const [x, feet, z] of route)
    for (const dy of [-1, 0, 1, 2]) reserved.add(worldKey(x, feet + dy, z));
  return reserved;
}

function oasisCandidates(seed, tx, tz) {
  const west = tx * tileSize, north = tz * tileSize, centers = new Map();
  for (const x of regionSamples) for (const z of regionSamples) {
    const biome = v6BiomeAt(west + x, north + z, seed);
    if (biome?.name === 'desert') centers.set(biome.center.join(','), biome.center);
  }
  const candidates = new Map();
  for (const center of centers.values()) for (const [x, z] of oasisSites(center, seed)) {
    if (x >= west + margin && x < west + tileSize - margin && z >= north + margin && z < north + tileSize - margin)
      candidates.set(`${x},${z}`, [x, z]);
  }
  return candidates.values();
}

export function createAscensionLostOases(world, readNatural, reservedAt) {
  const source = { seed: world.seed, get: readNatural, edits: new Map(), environmentCaves: world.environmentCaves,
    _columnPlan: world._columnPlan.bind(world), _oasisNear: world._oasisNear.bind(world) };
  const tiles = new Map();
  let lastTileX, lastTileZ, lastResult;

  function surveyTile(tx, tz) {
    for (const [x, z] of oasisCandidates(source.seed, tx, tz)) for (const turn of [0, 1, 2, 3]) {
      const plan = surveyLostOasis(source, { x, z, turn, reservedAt });
      if (!plan || plan.cells.some(([, y]) => y > WORLD_MAX_Y)) continue;
      const cells = new Map(plan.cells.map(([x, y, z, id]) => [worldKey(x, y, z), id]));
      const view = { get: (x, y, z) => cells.get(worldKey(x, y, z)) ?? readNatural(x, y, z) };
      if (walkDesertDiscoveryApproach(view, plan.approach, plan.axis) && walkDesertDiscoveryApproach(view, plan.approach.toReversed(), plan.axis))
        return { cells, x, z, reserved: desertApproachCells([plan.approach]),
          low: Math.min(...plan.cells.map(cell => cell[1])), high: Math.max(...plan.cells.map(cell => cell[1])) };
    }
    return null;
  }

  function tileAt(tx, tz) {
    if (tx !== lastTileX || tz !== lastTileZ) {
      if (Math.max(Math.abs(tx), Math.abs(tz)) > 7800) return null;
      const key = tx + ',' + tz;
      if (!tiles.has(key)) {
        if (tiles.size === cacheTiles) tiles.delete(tiles.keys().next().value);
        tiles.set(key, surveyTile(tx, tz));
      }
      lastTileX = tx;
      lastTileZ = tz;
      lastResult = tiles.get(key);
    }
    return lastResult;
  }

  return Object.freeze({
    get(x, y, z) {
      if (y < 3 || y > WORLD_MAX_Y || !Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !Number.isSafeInteger(z)) return undefined;
      const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize);
      const localX = x - tx * tileSize, localZ = z - tz * tileSize, edge = margin - radius;
      if (localX < edge || localZ < edge || localX >= tileSize - edge || localZ >= tileSize - edge) return undefined;
      const found = tileAt(tx, tz);
      if (!found || y < found.low || y > found.high || Math.abs(x - found.x) > radius || Math.abs(z - found.z) > radius)
        return undefined;
      return found.cells.get(worldKey(x, y, z));
    },
    reserves(x, y, z) {
      return tileAt(Math.floor(x / tileSize), Math.floor(z / tileSize))?.reserved.has(worldKey(x, y, z)) === true;
    },
  });
}
