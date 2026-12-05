// Drives the exact physics and normal IndexedDB owner before a targeted deep
// browser check, so the renderer need not redraw every previously tested hall.
import { openForgottenDepthsDiscovery } from '../../src/age-of-integration/forgotten-depths-discovery.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { compileKeyProgression } from '../../src/forgotten-depths/key-progression.mjs';
import { physicalRoute } from '../../src/forgotten-depths/traversal.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8DatabaseFactory, mountainV8Storage } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { stepPlayer } from '../../src/physics.mjs';

export async function prepareBrowserExpedition(seed, roomId) {
  const storage = mountainV8Storage(localStorage);
  const base = openM2World(storage, planM2WorldChoice(String(seed))).world;
  const world = mountClosedV41Entrance(base, storage);
  const { graph, geometry, furnishing, binding } = world.forgottenDepthsLayout;
  const rooms = new Map(geometry.rooms.map(room => [room.id, room]));
  const destination = rooms.get(roomId);
  if (!destination) throw Error('Unknown original expedition room ' + roomId);
  const keys = compileKeyProgression(graph, geometry, furnishing, binding);
  const player = { x: 389.5, feet: -121, z: 123.5, yaw: 0, vX: 0, vY: 0, vZ: 0,
    onGround: true, coyote: 0, jumpBuffer: 0 };
  let active = true, from = null, frames = 0, nativeMs = 0;
  const owner = await openForgottenDepthsDiscovery({
    indexedDB: mountainV8DatabaseFactory(indexedDB), world, isCurrent: () => active,
    readPlayer: () => player, resident: () => true, canAccept: () => false, readGate: () => null,
    onProgress(doors, walkways, retractions, floods, platforms, ambushes) {
      world.forgottenDepthsLayout.projectOpenDoors(doors);
      world.forgottenDepthsLayout.projectWalkways(walkways);
      world.forgottenDepthsLayout.projectRetractions(retractions);
      world.forgottenDepthsLayout.projectFloods(floods);
      world.forgottenDepthsLayout.projectPlatforms(platforms);
      world.forgottenDepthsLayout.projectAmbushDoors(ambushes);
    },
    notify: () => {},
  });

  function walk(x, z, feet = null) {
    for (let index = 0; index < 2400; index++) {
      const dx = x - player.x, dz = z - player.z, distance = Math.hypot(dx, dz);
      owner.sampleRoute(nativeMs);
      if (distance < .095 && player.onGround && (feet === null || Math.abs(player.feet - feet) < .04)) return;
      player.yaw = Math.atan2(dx, dz);
      stepPlayer(world, player, { forward: Math.min(1, distance * 2.8) }, 1 / 60);
      nativeMs += 1000 / 60;
      frames++;
    }
    throw Error('Original expedition leg blocked while walking to ' + [x, feet, z]);
  }

  async function enter(id) {
    if (!owner.read().dungeon.discovered.includes(id) && !await owner.recordRoom())
      throw Error('Original room owner refused the witnessed route to ' + id);
    from = id;
    nativeMs += 100;
    owner.sampleRoute(nativeMs);
  }

  async function travel(to) {
    const route = physicalRoute(graph, geometry, furnishing, from, to, owner.read().dungeon.openDoors);
    if (!route) throw Error('No original connected route from ' + from + ' to ' + to);
    for (const leg of route.legs) {
      const initial = rooms.get(leg.from);
      let x = initial.x + .5, z = initial.z + .5;
      for (const [index, [axis, coordinate]] of leg.points.entries()) {
        if (axis === 'x') x = coordinate;
        else z = coordinate;
        walk(x, z, index === leg.points.length - 1 ? leg.feet : null);
      }
      await enter(leg.to);
    }
  }

  try {
    if (owner.read().revision !== 0) throw Error('Expedition requires a fresh browser test profile');
    const entrance = rooms.get(graph.entrance);
    walk(389.5, 124.5, -121);
    walk(390.5, 124.5, -121);
    walk(entrance.x + .5, entrance.z + .5, entrance.y + 1);
    await enter(entrance.id);
    for (const row of keys.rows.slice(0, destination.floor)) {
      await travel(row.roomId);
      const key = owner.keyInteraction();
      if (key?.id !== row.keyId || !await owner.useKeyInteraction(key)) throw Error('Original key owner refused ' + row.keyId);
      await travel(row.upperRoom);
      const [x,y,z] = row.hatchCell;
      walk(x + .5, z + .5, y);
      const hatch = owner.keyInteraction();
      if (hatch?.id !== row.gateId || !await owner.useKeyInteraction(hatch)) throw Error('Original hatch owner refused ' + row.gateId);
      const upper = rooms.get(row.upperRoom);
      walk(upper.x + .5, upper.z + .5, y);
      await travel(geometry.stairs.find(stair => stair.id === row.gateId).lower);
    }
    await travel(roomId);
    const snapshot = owner.read();
    return { frames, revision: snapshot.revision, rooms: snapshot.dungeon.discovered, openDoors: snapshot.dungeon.openDoors };
  } finally {
    active = false;
    owner.dispose();
  }
}
