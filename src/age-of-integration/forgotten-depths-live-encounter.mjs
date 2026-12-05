import { bossArena } from '../forgotten-depths/bosses.mjs';
import { boneArchitectProfile } from '../forgotten-depths/bone-architect.mjs';
import { createDungeonEncounterAuthority } from '../forgotten-depths/encounter-authority.mjs';
import { compileEncounters } from '../forgotten-depths/encounters.mjs';
import { spectralArcherProfile } from '../forgotten-depths/spectral-archer.mjs';
import { vaultKeeperProfile } from '../forgotten-depths/vault-keeper.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';

export function createForgottenDepthsLiveEncounter({ world, owner, readPlayer, readSession, resident, isCurrent }) {
  const { graph, geometry, furnishing, binding, roomAt } = world.forgottenDepthsLayout;
  const encounters = compileEncounters(graph, geometry, furnishing, binding);
  function findCandidate(roomId, profile) {
    const row = encounters.rows.find(value => value.roomId === roomId);
    const member = row?.members.find(value => value.speciesId === profile.id);
    if (!member) throw Error('Original signed ' + profile.displayName + ' socket is unavailable');
    return { actorId: graph.dungeonId + '/' + graph.digest + '/' + member.id,
      encounterId: row.id, roomId, profile };
  }

  const archer = findCandidate('r0.2', spectralArcherProfile);
  const keeper = findCandidate('r0.7', vaultKeeperProfile);
  const arena = bossArena(graph, geometry, furnishing, binding);
  const boss = arena.plan.type.id === boneArchitectProfile.id ? { actorId: arena.plan.actorId,
    encounterId: arena.plan.id, roomId: arena.plan.roomId, profile: boneArchitectProfile } : null;
  const candidates = [archer, keeper, boss].filter(Boolean);
  const byRoom = new Map(candidates.map(candidate => [candidate.roomId, candidate]));
  const profiles = new Map(candidates.map(candidate => [candidate.actorId, candidate.profile]));
  const scope = { ...binding.identity, generation: binding.identity.sourceVersion };
  const readEpoch = createMobSourceRevision(world);
  const readRevision = () => graph.digest + '/' + readEpoch();
  const readCell = (...cell) => resident(cell) ? world.get(...cell) : null;
  const readEngine = () => readSession()?.engine;

  function readLease() {
    if (!isCurrent()) return null;
    const player = readPlayer(), room = roomAt(player);
    if (!room || !byRoom.has(room.id) || !owner.read().dungeon.discovered.includes(room.id) || !resident(room.cell)) return null;
    const floor = room.cell[1], feet = Math.abs(player.feet - floor) < .001 ? floor : player.feet;
    return { ...scope, authorized: true, active: true, revision: readRevision(), roomId: room.id,
      player: [player.x, feet, player.z], residentAt: point => resident(point.map(Math.floor)) };
  }

  const authority = createDungeonEncounterAuthority({ scope, encounters, arena,
    readLease, readState: () => owner.read().dungeon, readCell, readRevision, readEngine,
    readApprovedProfile: (id, modelId) => profiles.get(id)?.id === modelId ? profiles.get(id) : null,
    readTerminal: owner.isEncounterTerminal,
    verifyRestore: () => false,
  });

  function admit() {
    const lease = readLease(), session = readSession(), engine = session?.engine;
    const candidate = lease && byRoom.get(lease.roomId);
    if (!candidate || typeof session?.admitDungeonEncounter !== 'function' || engine.get(candidate.actorId) ||
        owner.isEncounterTerminal(candidate.actorId, candidate.encounterId) !== false) return null;
    const actors = engine.all(), counts = engine.counts();
    const occupied = actors.map(({ position: [x,y,z], species: { body: { radius, height } } }) =>
      [x-radius,y,z-radius,x+radius,y+height,z+radius]);
    const observation = { ...scope, revision: lease.revision, roomId: lease.roomId, player: lease.player,
      live: counts.total, awake: counts.awake, existingIds: actors.map(actor => actor.id), occupied };
    const dungeon = owner.read().dungeon;
    const proposal = candidate === boss ? arena.admission(dungeon, observation, readCell, readRevision).request :
      encounters.propose(dungeon, observation, readCell, readRevision).requests.find(request => request.id === candidate.actorId);
    return proposal ? session.admitDungeonEncounter({ id: proposal.id, modelId: proposal.speciesId ?? proposal.archetype,
      center: proposal.center, revision: proposal.sourceRevision ?? proposal.revision }) : null;
  }

  return { world, authority, readRevision, admit, archer, keeper, boss };
}
