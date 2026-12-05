import { bossArena } from '../forgotten-depths/bosses.mjs';
import { createDungeonEncounterAuthority } from '../forgotten-depths/encounter-authority.mjs';
import { compileEncounters } from '../forgotten-depths/encounters.mjs';
import { spectralArcherProfile } from '../forgotten-depths/spectral-archer.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';

export function createForgottenDepthsLiveEncounter({ world, owner, readPlayer, readSession, resident, isCurrent }) {
  const { graph, geometry, furnishing, binding, roomAt } = world.forgottenDepthsLayout;
  const encounters = compileEncounters(graph, geometry, furnishing, binding);
  const row = encounters.rows.find(value => value.roomId === 'r0.2');
  const member = row?.members.find(value => value.speciesId === spectralArcherProfile.id);
  if (!member) throw Error('Original signed Spectral Archer socket is unavailable');
  const actorId = graph.dungeonId + '/' + graph.digest + '/' + member.id;
  const scope = { ...binding.identity, generation: binding.identity.sourceVersion };
  const readEpoch = createMobSourceRevision(world);
  const readRevision = () => graph.digest + '/' + readEpoch();
  const readCell = (...cell) => resident(cell) ? world.get(...cell) : null;
  const readEngine = () => readSession()?.engine;

  function readLease() {
    if (!isCurrent()) return null;
    const player = readPlayer(), room = roomAt(player);
    if (!room || room.id !== row.roomId || !owner.read().dungeon.discovered.includes(room.id) || !resident(room.cell)) return null;
    return { ...scope, authorized: true, active: true, revision: readRevision(), roomId: room.id,
      player: [player.x, player.feet, player.z], residentAt: point => resident(point.map(Math.floor)) };
  }

  const authority = createDungeonEncounterAuthority({ scope, encounters, arena: bossArena(graph, geometry, furnishing, binding),
    readLease, readState: () => owner.read().dungeon, readCell, readRevision, readEngine,
    readApprovedProfile: (id, modelId) => id === actorId && modelId === spectralArcherProfile.id ? spectralArcherProfile : null,
    readTerminal: owner.isEncounterTerminal,
    verifyRestore: () => false,
  });

  function admit() {
    const lease = readLease(), session = readSession(), engine = session?.engine;
    if (!lease || typeof session?.admitDungeonEncounter !== 'function' || engine.get(actorId) ||
        owner.isEncounterTerminal(actorId, row.id) !== false) return null;
    const actors = engine.all(), counts = engine.counts();
    const occupied = actors.map(({ position: [x,y,z], species: { body: { radius, height } } }) =>
      [x-radius,y,z-radius,x+radius,y+height,z+radius]);
    const observation = { ...scope, revision: lease.revision, roomId: lease.roomId, player: lease.player,
      live: counts.total, awake: counts.awake, existingIds: actors.map(actor => actor.id), occupied };
    const proposal = encounters.propose(owner.read().dungeon, observation, readCell, readRevision).requests.find(request => request.id === actorId);
    return proposal ? session.admitDungeonEncounter({ id: proposal.id, modelId: proposal.speciesId,
      center: proposal.center, revision: proposal.sourceRevision ?? proposal.revision }) : null;
  }

  return { world, authority, readRevision, admit, actorId, encounterId: row.id };
}
