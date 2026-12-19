// Drives the exact physics and normal IndexedDB owner before a targeted deep
// browser check, so the renderer need not redraw every previously tested hall.
import { openForgottenDepthsDiscovery } from '../../src/age-of-integration/forgotten-depths-discovery.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { compileKeyProgression } from '../../src/forgotten-depths/key-progression.mjs';
import { physicalRoute } from '../../src/forgotten-depths/traversal.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8DatabaseFactory, mountainV8Storage } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { bossArena } from '../../src/forgotten-depths/bosses.mjs';
import { dungeonBossProfile } from '../../src/forgotten-depths/dungeon-boss-combat.mjs';
import { vaultKeeperProfile } from '../../src/forgotten-depths/vault-keeper.mjs';
import { createDungeonEncounterAuthority } from '../../src/forgotten-depths/encounter-authority.mjs';
import { compileEncounters, FD_SPECIES } from '../../src/forgotten-depths/encounters.mjs';
import { createDungeonRenderModels } from '../../src/forgotten-depths/render-models.mjs';
import { compileRewardSites } from '../../src/forgotten-depths/rewards.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { createLiveMobRenderer } from '../../src/mobs/live-render.mjs';
import { getSpecies } from '../../src/mobs/species.mjs';

export async function prepareBrowserExpedition(seed, roomId, { qualifyDefeat = false, qualifyDraw = false,
  selectAmbush = false, selectBridge = false, selectCoffer = false, native = null, resume = null, recordCourse = false } = {}) {
  const storage = native ? native.storage : mountainV8Storage(localStorage);
  const world = native?.world ?? mountClosedV41Entrance(openM2World(storage, planM2WorldChoice(String(seed))).world, storage);
  const { graph, geometry, furnishing, binding, nativeApproach, ambushes, mimicBridges, mimicChests } = world.forgottenDepthsLayout;
  const ambush = selectAmbush && ambushes.find(spec => {
    const distance = Math.hypot(...spec.socket.center.map((value, axis) => value - spec.approach[axis] - (axis === 1 ? 0 : .5)));
    return distance >= 2 && distance <= 8;
  });
  if (selectAmbush) {
    if (!ambush) throw Error('No original alcove admits an actor from its approach');
    roomId = ambush.roomId;
  }
  const bridge = selectBridge && mimicBridges[0];
  if (selectBridge) {
    if (!bridge) throw Error('No original mimic bridge in this generated dungeon');
    roomId = bridge.roomId;
  }
  const coffer = selectCoffer && mimicChests.find(spec => spec.roomId === roomId);
  if (selectCoffer && !coffer) throw Error('No original mimic coffer in ' + roomId);
  const rooms = new Map(geometry.rooms.map(room => [room.id, room]));
  const destination = rooms.get(roomId);
  if (!destination) throw Error('Unknown original expedition room ' + roomId);
  const keys = compileKeyProgression(graph, geometry, furnishing, binding);
  const [startX,startFeet,startZ] = nativeApproach[0];
  const { x = startX + .5, feet = startFeet, z = startZ + .5, yaw = 0 } = resume?.pose ?? {};
  const player = { x, feet, z, yaw, vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  const course = recordCourse ? [] : null;
  let active = true, from = null, frames = 0, nativeMs = 0, mobSession = null;
  const owner = await openForgottenDepthsDiscovery({
    indexedDB: native ? native.indexedDB : mountainV8DatabaseFactory(indexedDB), world, isCurrent: () => active,
    readPlayer: () => player, resident: () => true, canAccept: () => false, readGate: () => null,
    readEncounterEngine: () => mobSession?.engine,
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
      if (distance < .095 && player.onGround && (feet === null || Math.abs(player.feet - feet) < .04)) {
        course?.push({ kind: 'walk', point: [x - .5, feet ?? player.feet, z - .5] });
        return;
      }
      player.yaw = Math.atan2(dx, dz);
      stepPlayer(world, player, { forward: Math.min(1, distance * 2.8) }, 1 / 60);
      nativeMs += 1000 / 60;
      frames++;
    }
    throw Error('Original expedition leg blocked while walking to ' + [x, feet, z]);
  }

  async function enter(id) {
    if (!owner.read().dungeon.discovered.includes(id)) {
      if (!await owner.recordRoom()) throw Error('Original room owner refused the witnessed route to ' + id);
      course?.push({ kind: 'observe', id, revision: owner.read().revision });
    }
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

  async function qualifyControlledEncounter() {
    const encounters = compileEncounters(graph, geometry, furnishing, binding);
    const arena = bossArena(graph, geometry, furnishing, binding);
    const boss = roomId === arena.plan.roomId;
    if (boss) walk(arena.plan.center[0] + 7, arena.plan.center[2], arena.plan.center[1]);
    const revision = graph.digest, scope = { ...binding.identity, generation: binding.identity.sourceVersion };
    const position = () => {
      const floor = world.forgottenDepthsLayout.roomAt(player)?.cell[1];
      const feet = Math.abs(player.feet - floor) < .001 ? floor : player.feet;
      return [player.x, feet, player.z];
    };
    const readCell = (...cell) => world.get(...cell);
    const dungeon = owner.read().dungeon;
    const witness = { ...scope, revision, roomId, player: position(), live: 0, awake: 0, existingIds: [], occupied: [] };
    const observed = boss ? arena.admission(dungeon, witness, readCell, () => revision) :
      encounters.propose(dungeon, witness, readCell, () => revision);
    const request = boss ? observed.request : observed.requests[0];
    if (!request) throw Error('Original room did not propose an encounter: ' + observed.reason);
    const authored = FD_SPECIES.find(spec => spec.id === request.speciesId), base = getSpecies('goblin');
    const profile = boss ? dungeonBossProfile(arena.plan.type.id, binding.identity.profile) : authored.id === vaultKeeperProfile.id ? vaultKeeperProfile : { ...base, id: authored.id, displayName: authored.name,
      body: { ...base.body, radius: authored.radius, height: authored.height },
      render: { ...base.render, model: authored.id }, interactions: [],
      lifecycle: { replenishes: false, persistence: 'transient' } };
    const proposal = { id: request.id, modelId: request.speciesId ?? request.archetype, center: request.center, revision };
    const encounterId = boss ? arena.plan.id : encounters.rows.find(row => row.roomId === roomId).id;
    let leaseActive = true;
    const authority = createDungeonEncounterAuthority({ scope, encounters, arena,
      readLease: () => ({ ...scope, revision, player: position(), roomId, active: active && leaseActive, authorized: true, residentAt: () => true }),
      readState: () => owner.read().dungeon, readCell, readRevision: () => revision, readEngine: () => mobSession.engine,
      readApprovedProfile: (id, modelId) => id === proposal.id && modelId === proposal.modelId ? profile : null,
      readTerminal: owner.isEncounterTerminal, verifyRestore: () => false,
    });
    mobSession = createLiveMobSession({ world, seed, storage, resident: () => true,
      biomeAt: () => 'cave', caveAt: () => ({ underground: true }), skyAt: () => ({ light: .25, dayPhase: 'night' }),
      playerAt: position, sourceRevision: () => revision, encounterAuthority: authority });
    if (mobSession.admitDungeonEncounter(proposal) !== proposal.id || await owner.recordEncounterDefeat())
      throw Error('Defeat owner admitted an alive creature');
    if (qualifyDraw) {
      const models = new Map(Object.entries(createDungeonRenderModels()));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
      if (!gl) throw Error('Dungeon creature draw requires actual WebGL2');
      const renderer = createLiveMobRenderer(gl, models);
      try {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const [x,y,z] = proposal.center;
        const view = { eye: [x,y + .95,z + 3], forward: [0,0,-1], right: [-1,0,0], up: [0,1,0],
          aspect: 1, light: [1,1,1], fog: [0,0,0], time: 1 };
        const actors = mobSession.drawEntities(), drawn = renderer.render(actors, view);
        const pixels = new Uint8Array(canvas.width * canvas.height * 4);
        gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let painted = 0;
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i] || pixels[i+1] || pixels[i+2]) painted++;
        if (actors.length !== 1 || actors[0].id !== proposal.id || drawn.actors !== 1 || drawn.models !== 1 || !painted || gl.getError() !== gl.NO_ERROR)
          throw Error('Original dungeon creature did not draw through the current renderer');
        leaseActive = false;
        const retired = renderer.render(mobSession.drawEntities(), view);
        if (retired.actors !== 0 || !mobSession.engine.get(proposal.id)) throw Error('Revoked dungeon frame remained visible');
        return { encounterId, proposal, drawn, painted, catalog: models.size, retired, controlledCombatProfile: true };
      } finally { renderer.dispose(); }
    }
    const reward = compileRewardSites(graph, geometry, furnishing, binding).rows.find(site => site.defeat === encounterId);
    if (reward) {
      const [x,y,z] = reward.cell;
      walk(x + .5, z + .5, y);
      if (owner.rewardProposal()) throw Error('Reward unlocked before the terminal receipt');
    }
    if (!mobSession.engine.damage(proposal.id, profile.combat.health) ||
        mobSession.engine.get(proposal.id)?.state !== 'downed' || mobSession.reconcileDungeonEncounters() !== 0)
      throw Error('Creature was not retained pending its defeat receipt');
    const priorRevision = owner.read().revision;
    if (!await owner.recordEncounterDefeat() || owner.isEncounterTerminal(proposal.id, encounterId) !== true ||
        mobSession.reconcileDungeonEncounters() !== 1 || mobSession.engine.get(proposal.id) ||
        mobSession.admitDungeonEncounter(proposal) || await owner.recordEncounterDefeat())
      throw Error('Native defeat was not settled exactly once');
    return { encounterId, proposal, priorRevision, controlledCombatProfile: true,
      ...(reward ? { reward, lockedBeforeDefeat: true } : {}) };
  }

  try {
    const initial = owner.read();
    if (resume) {
      const room = rooms.get(resume.room);
      if (!room || room.floor !== 0 || resume.pose?.seed !== seed || resume.pose?.onGround !== true ||
          ![x, feet, z, yaw].every(Number.isFinite) || world.forgottenDepthsLayout.roomAt(player)?.id !== room.id ||
          initial.revision !== resume.revision || !initial.dungeon.discovered.includes(room.id) || initial.dungeon.openDoors.length)
        throw Error('Expedition resume requires the exact verified original first-floor journal and grounded stance');
      await enter(room.id);
    } else {
      if (initial.revision !== 0) throw Error('Expedition requires a fresh browser test profile');
      const entrance = rooms.get(graph.entrance);
      for (const [x,y,z] of nativeApproach.slice(1)) walk(x + .5, z + .5, y);
      walk(entrance.x + .5, entrance.z + .5, entrance.y + 1);
      await enter(entrance.id);
    }
    for (const row of keys.rows.slice(0, destination.floor)) {
      await travel(row.roomId);
      const key = owner.keyInteraction();
      if (key?.id !== row.keyId || !await owner.useKeyInteraction(key)) throw Error('Original key owner refused ' + row.keyId);
      course?.push({ kind: 'key', id: row.keyId, revision: owner.read().revision });
      await travel(row.upperRoom);
      const [x,y,z] = row.hatchCell;
      walk(x + .5, z + .5, y);
      const hatch = owner.keyInteraction();
      if (hatch?.id !== row.gateId || !await owner.useKeyInteraction(hatch)) throw Error('Original hatch owner refused ' + row.gateId);
      course?.push({ kind: 'hatch', id: row.gateId, revision: owner.read().revision });
      const upper = rooms.get(row.upperRoom);
      walk(upper.x + .5, upper.z + .5, y);
      await travel(geometry.stairs.find(stair => stair.id === row.gateId).lower);
    }
    await travel(roomId);
    const qualification = qualifyDefeat || qualifyDraw ? await qualifyControlledEncounter() : null;
    const snapshot = owner.read();
    return { frames, revision: snapshot.revision, rooms: snapshot.dungeon.discovered, openDoors: snapshot.dungeon.openDoors,
      ...(course && { course }),
      ...(native ? { groundedPose: { ...player } } : {}),
      ...(ambush ? { ambush: { id: ambush.id, roomId, approach: ambush.approach, door: ambush.door, socket: ambush.socket.center } } : {}),
      ...(bridge ? { bridge: { id: bridge.id, roomId, walkway: bridge.walkway, socket: bridge.socket.center } } : {}),
      ...(coffer ? { coffer: { id: coffer.id, roomId, approach: coffer.approach, socket: coffer.socket.center } } : {}),
      ...(qualification ? { [qualifyDraw ? 'draw' : 'defeat']: qualification } : {}) };
  } finally {
    active = false;
    mobSession?.dispose();
    owner.dispose();
  }
}
