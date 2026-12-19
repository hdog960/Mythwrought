import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createAetherwildsProvider } from '../../src/aetherwilds/provider.mjs';
import { createComposedWorld } from '../../src/aetherwilds/composed-world.mjs';
import { RESOURCE_FAMILIES10 } from '../../src/aetherwilds/content-ten.mjs';
import { WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { raycastShapes } from '../../src/voxel-shape-interactions.mjs';
import { createAetherwildsArrival } from '../../src/world-ascension/aetherwilds-arrival.mjs';
import { SURVEYED_AETHERWILDS_GATEWAY_SEED as seed } from '../../src/world-ascension/aetherwilds-gateway.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Provide a path for the regional mining survey');
const terrain = createAetherwildsArrival(seed, { generator });
const provider = createAetherwildsProvider({ worldSeed: seed, isolatedCandidate: true });
const source = createComposedWorld(provider, { expandedMorphology: true });
const savedRanges = new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v877-aetherwilds-native-flora.json', import.meta.url);
const { ranges } = JSON.parse(await readFile(savedRanges, 'utf8'));
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const position = ([x, feet, z]) => ({ x, feet, z });

function stanceAt(x, y, z) {
  const { height } = source.surface(x, z);
  const feet = [height + 1, y, y - 1, y + 1, y - 2, y + 2, y - 3, y + 3].find(f =>
    !collides(terrain.world, x + .5, f, z + .5) && collides(terrain.world, x + .5, f - .025, z + .5));
  return feet === undefined ? null : [x, feet, z];
}

function exposedSite(material, biome, cell) {
  const [x, y, z] = cell;
  if (terrain.material(terrain.getVisual(...cell))?.id !== material) return null;
  const aim = cell.map(n => n + .5);
  const cut = { get: (px, py, pz) => px === x && py === y && pz === z ? BLOCK.AIR : terrain.world.get(px, py, pz) };
  const readShape = (px, py, pz) => terrain.material(terrain.getVisual(px, py, pz)) ?? null;
  for (const [dx, dz] of directions) {
    if (source.cell(x + dx, y, z + dz) !== 'aw:air' && source.cell(x, y + 1, z) !== 'aw:air') continue;
    for (const offset of [1, 2, 3]) {
      const stance = stanceAt(x + offset * dx, y, z + offset * dz);
      const start = stanceAt(x + (offset + 1) * dx, y, z + (offset + 1) * dz);
      if (!stance || !start || source.surface(stance[0], stance[2]).biome !== biome) continue;
      const eye = [stance[0] + .5, stance[1] + 1.55, stance[2] + .5];
      const delta = aim.map((n, i) => n - eye[i]), length = Math.hypot(...delta);
      if (length > 4.5 || !collides(cut, eye[0], stance[1] - .05, eye[2])) continue;
      const hit = raycastShapes(eye, delta.map(n => n / length), readShape, 4.5);
      if (!hit?.cell.every((n, i) => n === cell[i])) continue;
      const route = [start, stance].map(position);
      const forward = traverseRetainedDescent(terrain.world, route);
      const reverse = traverseRetainedDescent(terrain.world, route.toReversed());
      if (forward.ok && reverse.ok) return { cell, stance, start, aim, hitDistance: hit.distance, forward, reverse };
    }
  }
  return null;
}

const cases = [];
for (const { id, biome, material } of RESOURCE_FAMILIES10.filter(row => row.method === 'mining' && row.biome !== 'verdant-highlands')) {
  const { center } = ranges.find(row => row.biome === biome);
  let inspected = 0, site = null;
  const shallow = material === 'aw:living-bark';
  search: for (let radius = 0; radius <= 60; radius++) {
    for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
      const x = center[0] + dx, z = center[1] + dz, field = source.surface(x, z);
      if (field.biome !== biome) continue;
      const adjacent = directions.map(([ox, oz]) => source.surface(x + ox, z + oz).height);
      if (!shallow && Math.min(...adjacent) > field.height - 4) continue;
      for (let y = field.height; y >= field.height - (shallow ? 2 : 8); y--) {
        if (source.cell(x, y, z) !== material) continue;
        inspected++;
        site = exposedSite(material, biome, [x, y, z]);
        if (site) break search;
      }
    }
  }
  cases.push({ id, biome, material, center, inspected, site });
}
await writeFile(output, JSON.stringify({ seed, generator, cases }, null, 2) + '\n');
console.log('Surveyed original surface exposures for ' + cases.length + ' regional mining families');
