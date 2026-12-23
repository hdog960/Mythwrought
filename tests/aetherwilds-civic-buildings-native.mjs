import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { architecture9, reinforce8 } from '../src/aetherwilds/architecture-nine.mjs';
import { architecture10 } from '../src/aetherwilds/architecture-ten.mjs';
import { architecture11 } from '../src/aetherwilds/architecture-eleven.mjs';
import { architecture12 } from '../src/aetherwilds/architecture-twelve.mjs';
import { architecture13 } from '../src/aetherwilds/architecture-thirteen.mjs';
import { architecture14 } from '../src/aetherwilds/architecture-fourteen.mjs';
import { architecture15 } from '../src/aetherwilds/architecture-fifteen.mjs';
import { architecture16 } from '../src/aetherwilds/architecture-sixteen.mjs';
import { architecture17 } from '../src/aetherwilds/architecture-seventeen.mjs';
import { architecture18 } from '../src/aetherwilds/architecture-eighteen.mjs';
import { architecture19 } from '../src/aetherwilds/architecture-nineteen.mjs';
import { architecture20 } from '../src/aetherwilds/architecture-twenty.mjs';
import { architecture21 } from '../src/aetherwilds/architecture-twentyone.mjs';
import { createComposedWorld } from '../src/aetherwilds/composed-world.mjs';
import { createAetherwildsProvider } from '../src/aetherwilds/provider.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { collides } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';

const cohort = process.argv.includes('--early-architecture') ? 'early-civic-building-survey' :
  process.argv.includes('--later-architecture') ? 'later-civic-building-survey' : 'civic-building-survey';
const evidence = name => JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/aetherwilds-' + name + '.json', import.meta.url), 'utf8'));
const reports = process.argv.includes('--remaining-architecture') ?
  ['mid-civic-building-survey', 'legacy-civic-building-survey'] : [cohort];
const sources = new Map([
  [8, reinforce8], [9, architecture9], [10, architecture10], [11, architecture11],
  [12, architecture12], [13, architecture13], [14, architecture14], [15, architecture15],
  [16, architecture16], [17, architecture17], [18, architecture18],
  [19, architecture19], [20, architecture20], [21, architecture21],
]);
const seed = 19;
const sites = reports.flatMap(name => {
  const report = evidence(name);
  assert.equal(report.seed, seed);
  return report.sites;
});
const raw = createComposedWorld(createAetherwildsProvider({ worldSeed: seed, isolatedCandidate: true }),
  { expandedMorphology: true });
const terrain = createAetherwildsArrival(seed);
const { world } = terrain;
const symbolAt = (x, y, z) => terrain.material(terrain.getVisual(x, y, z))?.id ?? 'aw:air';
assert.equal(terrain.civicResidentCount(), 0);

function walk(axis, entry, site) {
  const [x, y, z] = entry;
  const player = { x: x + .5, feet: y + .001, z: z + .5, yaw: 0, pitch: 0,
    vX: 0, vY: 0, vZ: 0, onGround: true, coyote: .09, jumpBuffer: 0 };
  for (const cell of axis) {
    for (let tick = 0; tick < 60; tick++) {
      const distance = cell + .5 - player.z;
      if (Math.abs(distance) < .1 && player.onGround) break;
      player.yaw = distance > 0 ? 0 : Math.PI;
      stepPlayer(world, player, { forward: Math.min(1, Math.abs(distance) * 6), strafe: 0, jump: false }, 1 / 60);
      assert.equal(collides(world, player.x, player.feet, player.z), false, site.id);
    }
    assert.ok(Math.abs(player.z - cell - .5) < .1 && player.onGround, JSON.stringify({ id: site.id, cell, player }));
  }
  return player;
}

const results = [];
const mountedCells = new Set();
let peakCivicResidents = 0;
for (const site of sites) {
  const [x, y, z] = site.center;
  const build = sources.get(site.kind);
  const room = build(site.region, site.variant);
  assert.equal(room.id, site.id);
  const changed = new Set();
  for (const cell of room.cells) {
    const point = [x + cell.x, y + cell.y, z + cell.z];
    assert.equal(raw.cell(...point), 'aw:air', site.id);
    assert.equal(symbolAt(...point), cell.material, site.id);
    changed.add(point.join(','));
  }
  const columns = new Set(room.cells.filter(cell => cell.y === 0).map(cell => [x + cell.x, z + cell.z].join(',')));
  for (const approach of site.approaches) {
    for (const [px, , pz] of approach) columns.add([px, pz].join(','));
  }
  for (const column of columns) {
    const [px, pz] = column.split(',').map(Number);
    const ground = raw.surface(px, pz).height;
    for (let py = ground + 1; py <= y; py++) {
      const before = raw.cell(px, py, pz), after = symbolAt(px, py, pz);
      if (before === after) continue;
      assert.equal(before, 'aw:air', site.id);
      changed.add([px, py, pz].join(','));
    }
  }
  assert.equal(changed.size, site.additions, site.id);
  for (const point of changed) {
    assert.ok(!mountedCells.has(point), site.id + ' shares ' + point);
    mountedCells.add(point);
  }

  const near = site.approaches[0].at(-1), far = site.approaches[1].at(-1);
  const axis = Array.from({ length: far[2] - near[2] + 1 }, (_, offset) => near[2] + offset);
  walk(axis, near, site);
  walk([...axis].reverse(), far, site);
  assert.equal(terrain.nearbyLandmark({ x: x + .5, feet: y + 1, z: z + .5, onGround: true }), site.name);
  peakCivicResidents = Math.max(peakCivicResidents, terrain.civicResidentCount());
  results.push({ id: site.id, name: site.name, center: site.center, authored: room.cells.length,
    additions: changed.size, nativeStations: axis.length });
}
assert.equal(peakCivicResidents, 4);
const first = sites[0], [x, y, z] = first.center;
const oldMesh = terrain.meshChunk(Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y + 1));
assert.equal(terrain.nearbyLandmark({ x: x + .5, feet: y + 1, z: z + .5, onGround: true }), first.name);
const coldTerrain = createAetherwildsArrival(seed);
assert.equal(coldTerrain.civicResidentCount(), 0);
const coldMesh = coldTerrain.meshChunk(Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y + 1));
assert.deepEqual(oldMesh, coldMesh);
console.log(JSON.stringify({ seed, results, peakCivicResidents, reopenedMeshBytes: oldMesh.byteLength }, null, 2));
