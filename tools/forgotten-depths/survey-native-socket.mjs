import assert from 'node:assert/strict';
import { candidateForRegion } from '../../src/forgotten-depths/foundation.mjs';
import { buildGraph } from '../../src/forgotten-depths/graph.mjs';
import { buildDungeonGeometry, verifyGeometry } from '../../src/forgotten-depths/geometry.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { naturalCaveCorridor } from '../../src/exploration-cues.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';

const args = process.argv.slice(2);
assert.ok(args.length === 0 || args.length === 3 && args.every(value => /^-?\d+$/.test(value)),
  'Pass a candidate seed and two region coordinates, or use the signed survey set');
const candidates = args.length ? [args.map(Number)] : [[180, -1, 0], [-743, -1, -1], [19, -1, 0], [19, 0, -1]];
const rows = [];

for (const [seed, rx, rz] of candidates) {
  const candidate = candidateForRegion(seed, rx, rz);
  if (!candidate) {
    rows.push({ seed, rx, rz, state: 'no-original-candidate' });
    continue;
  }
  const graph = buildGraph(candidate);
  const geometry = buildDungeonGeometry(candidate, graph);
  const geometryAudit = verifyGeometry(geometry);
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const original = JSON.stringify(world.save());
  const [socketX, socketY, socketZ] = geometry.entrySocket.cell;
  let checked = 0;
  const supported = [], natural = [];
  for (let dx = 1; dx <= 56; dx++) {
    for (let dz = -14; dz <= 14; dz++) {
      for (let dy = -6; dy <= 6; dy++) {
        const x = socketX - dx, y = socketY + dy, z = socketZ + dz;
        checked++;
        if (world.get(x, y, z) !== BLOCK.AIR || world.get(x, y + 1, z) !== BLOCK.AIR ||
            world.get(x, y - 1, z) === BLOCK.AIR) continue;
        if (collides(world, x + .5, y, z + .5) || !collides(world, x + .5, y - .025, z + .5)) continue;
        const stance = { cell: [x, y, z], distance: dx + Math.abs(dy) + Math.abs(dz) };
        supported.push(stance);
        if (naturalCaveCorridor(world, { x: x + .5, feet: y, z: z + .5 })) natural.push(stance);
      }
    }
  }
  assert.equal(JSON.stringify(world.save()), original);
  const nearest = set => set.sort((a, b) => a.distance - b.distance).slice(0, 8);
  rows.push({ candidate, layoutDigest: graph.digest, geometryAudit, bounds: geometry.reservation,
    socket: geometry.entrySocket, checked, supportedCount: supported.length, naturalCount: natural.length,
    nearestSupported: nearest(supported), nearestNatural: nearest(natural),
    state: natural.length ? 'potential-connection-needs-native-route' : 'held-no-supported-cave', savePreserved: true });
}

console.log(JSON.stringify({ generator, source: '2416c0584455cd34e0a965134e9048b5d7d56525', rows }, null, 2));
