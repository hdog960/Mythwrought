import assert from 'node:assert/strict';
import { candidateForRegion, assessReservation } from '../../src/forgotten-depths/foundation.mjs';
import { buildGraph } from '../../src/forgotten-depths/graph.mjs';
import { buildDungeonGeometry, CELLS, verifyGeometry } from '../../src/forgotten-depths/geometry.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR,
  WORLD_ASCENSION_LOWEST_STAIR_GENERATOR } from '../../src/environment-ground.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, collides, worldKey } from '../../src/voxel.mjs';
import { stepPlayer } from '../../src/physics.mjs';

const useFurnishing = process.argv.includes('--furnished');
const generatedFlag = process.argv.find(value => value.startsWith('--generated-v46='));
const generator = generatedFlag ? WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR :
  process.argv.includes('--profile=v43') ? WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR :
  WORLD_ASCENSION_LOWEST_STAIR_GENERATOR;
const secondSeed = process.argv.includes('--seed=-743');
const signedSite = secondSeed ? {
  seed: -743, region: [-1,-1], connection: [-111,-149,375], socket: [-67,-149,375],
  approach: [[-112,-149,375]], revision: 'fd-v41-relocated-candidate-r2',
} : {
  seed: 180, region: [-1,0], connection: [390,-121,124], socket: [434,-121,124],
  approach: [[389,-121,123], [389,-121,124]], revision: 'fd-v41-relocated-candidate-r1',
};
function proposedSite(flag) {
  const fields = flag.slice('--generated-v46='.length).split(',');
  assert.ok(fields.length === 7 && fields.every(field => /^-?\d+$/.test(field)),
    'Use --generated-v46=seed,regionX,regionZ,connectionX,connectionY,connectionZ,passageLength');
  const [seed, rx, rz, x, y, z, length] = fields.map(Number);
  assert.ok([seed, rx, rz, x, y, z, length].every(Number.isSafeInteger) && length > 0 && length <= 128);
  return { seed, region: [rx, rz], connection: [x, y, z], socket: [x + length, y, z],
    approach: [[x - 1, y, z]], revision: 'fd-v46-generated-site-review' };
}
const site = generatedFlag ? proposedSite(generatedFlag) : signedSite;
const { seed, region, connection, socket, approach, revision } = site;
const candidate = candidateForRegion(seed, ...region);
assert.ok(candidate, 'No original Forgotten Depths candidate in this region');
const graph = buildGraph(candidate);
const original = buildDungeonGeometry(candidate, graph);
const source = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const before = JSON.stringify(source.save());
const offset = socket.map((value, axis) => value - original.entrySocket.cell[axis]);
const [dx, dy, dz] = offset;
const { minX, minY, minZ, maxX, maxY, maxZ } = candidate.bounds;
const relocated = { ...candidate, x: candidate.x + dx, z: candidate.z + dz,
  bounds: { minX: minX + dx, minY: minY + dy, minZ: minZ + dz, maxX: maxX + dx, maxY: maxY + dy, maxZ: maxZ + dz } };
const geometry = buildDungeonGeometry(relocated, graph);
assert.deepEqual(geometry.entrySocket.cell, socket);
const layoutAudit = verifyGeometry(geometry);
const authored = useFurnishing ? await import('../../src/forgotten-depths/interior.mjs') : null;
const furnishing = authored?.furnishDungeon(geometry, { architectureVersion: 6 });
const interior = furnishing?.view();
const gateAudit = authored?.verifyGatePlanes(geometry, furnishing);

let audited = 0;
const b = relocated.bounds;
for (let y = b.minY; y <= b.maxY; y++) {
  for (let z = b.minZ; z <= b.maxZ; z++) {
    for (let x = b.minX; x <= b.maxX; x++) {
      if (geometry.cell(x, y, z) === CELLS.outside) continue;
      assert.equal(source.get(x, y, z), BLOCK.DEEPSTONE, 'Reserved volume intersects native content at ' + [x, y, z]);
      audited++;
    }
  }
}

const [caveX, level, row] = connection;
const socketX = socket[0];
assert.equal(source.base.naturalUnderworldCutAt(...connection), true);
const tunnel = new Set();
for (let x = caveX + 1; x <= socketX; x++) {
  const shoulders = x >= socketX - 3 ? [-1, 0, 1] : [0];
  for (const side of shoulders) {
    for (let height = 0; height < 3; height++) {
      const cell = [x, level + height, row + side];
      if (x < socketX) {
        assert.equal(source.get(...cell), BLOCK.DEEPSTONE, 'New passage crosses native content at ' + cell);
        for (const above of [1, 2])
          assert.equal(source.base.naturalUnderworldCutAt(x, cell[1] + above, cell[2]), false,
            'New passage undermines native cave terrain at ' + cell);
      }
      tunnel.add(worldKey(...cell));
    }
  }
}

const terrain = {
  seed: source.seed,
  get(x, y, z) {
    if (tunnel.has(worldKey(x, y, z))) return BLOCK.AIR;
    if (interior) return interior.materialAt(x, y, z) ?? source.get(x, y, z);
    const cell = geometry.cell(x, y, z);
    if (cell === CELLS.air) return BLOCK.AIR;
    if (cell === CELLS.masonry) return BLOCK.DEEPSTONE;
    return source.get(x, y, z);
  },
  getPack2State: (...cell) => source.getPack2State(...cell),
};

const entrance = geometry.rooms.find(room => room.id === graph.entrance);
const hub = geometry.rooms.find(room => room.floor === 0 && room.role === 'hub');
const stations = [...approach, connection, [socketX - 1, level, row],
  [entrance.x, entrance.y + 1, entrance.z], [hub.x, hub.y + 1, hub.z]];
for (const [x, feet, z] of stations) {
  assert.equal(collides(terrain, x + .5, feet, z + .5), false);
  assert.equal(collides(terrain, x + .5, feet - .025, z + .5), true);
}
const [x, feet, z] = stations[0];
const player = { x: x + .5, feet: feet + .0001, z: z + .5,
  yaw: 0, vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
function walk(route) {
  const ticks = [];
  for (const [x, feet, z] of route) {
    let step = 0;
    for (; step < 1700; step++) {
      const dx = x + .5 - player.x, dz = z + .5 - player.z;
      const distance = Math.hypot(dx, dz);
      if (distance < .088 && Math.abs(feet - player.feet) < .04 && player.onGround) break;
      player.yaw = Math.atan2(dx, dz);
      stepPlayer(terrain, player, { forward: Math.min(1, distance * 2.8) }, 1 / 60);
    }
    assert.ok(step < 1700, 'Failed native approach to ' + [x, feet, z]);
    ticks.push(step);
  }
  return ticks;
}
const outbound = walk(stations.slice(1));
const inbound = walk(stations.toReversed().slice(1));
assert.equal(JSON.stringify(source.save()), before);
const assessment = assessReservation(candidate, {
  candidateId: candidate.id, generationVersion: candidate.version, worldSeed: candidate.seed,
  worldProfile: generator, revision, newWorldEligible: source.save().edits.length === 0,
  volumeFits: b.minY >= -210 && b.maxY < -3, terrainUnmodified: JSON.stringify(source.save()) === before,
  noStructureConflict: audited > 0, oneConnectedCaveSocket: outbound.length === stations.length - 1 &&
    inbound.length === stations.length - 1, surfacePreserved: b.maxY < -3,
});
assert.equal(assessment.status, 'eligible-for-review');
console.log(JSON.stringify({ assessment, source: '2416c0584455cd34e0a965134e9048b5d7d56525', generator,
  candidate: candidate.id, graph: graph.digest, ...(generatedFlag ? { seed, region, connection } : {}),
  originalSocket: original.entrySocket.cell, socket, offset,
  reservation: geometry.reservation, audited, layoutAudit, tunnelCells: tunnel.size, stations, outbound, inbound,
  ...(furnishing ? { architecture: furnishing.architectureVersion, theme: furnishing.theme,
    templates: furnishing.templates.length, structures: furnishing.structures.length,
    corridorReliefs: furnishing.vaults.length, ceilingReliefs: furnishing.reliefs.length, gateAudit } : {}),
  originalSavePreserved: true }, null, 2));
