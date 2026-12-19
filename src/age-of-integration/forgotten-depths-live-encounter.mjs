import { bossArena } from '../forgotten-depths/bosses.mjs';
import { dungeonBossProfile } from '../forgotten-depths/dungeon-boss-combat.mjs';
import { createDungeonEncounterAuthority } from '../forgotten-depths/encounter-authority.mjs';
import { compileLiveDungeonEncounters } from '../forgotten-depths/encounters.mjs';
import { dungeonCreatureProfile } from '../forgotten-depths/dungeon-creature-combat.mjs';
import { spectralArcherProfile } from '../forgotten-depths/spectral-archer.mjs';
import { vaultKeeperProfile } from '../forgotten-depths/vault-keeper.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { isGeneratedDungeonGenerator } from '../environment-ground.mjs';

export function createForgottenDepthsLiveEncounter({ world, owner, readPlayer, readSession, resident, isCurrent }) {
  const { graph, geometry, furnishing, binding, roomAt } = world.forgottenDepthsLayout;
  const generated = isGeneratedDungeonGenerator(binding.identity.profile);
  const treasury = graph.digest === 'fd1:ea34827bc9b99ae0';
  if (!generated && !treasury && graph.digest !== 'fd1:5023b94cfabe1726') return null;
  const encounters = compileLiveDungeonEncounters(world.forgottenDepthsLayout);
  const candidateFor = (row, member, profile) => ({ actorId: graph.dungeonId + '/' + graph.digest + '/' + member.id,
    encounterId: row.id, roomId: row.roomId, profile, ...(row.deceptionId ? { deceptionId: row.deceptionId } : {}) });
  let regular, archer, keeper;
  if (generated) {
    regular = encounters.rows.flatMap(row => row.members.flatMap(member => {
      const profile = member.speciesId === spectralArcherProfile.id ? spectralArcherProfile :
        member.speciesId === vaultKeeperProfile.id ? vaultKeeperProfile : dungeonCreatureProfile(member.speciesId);
      return profile ? [candidateFor(row, member, profile)] : [];
    }));
    archer = regular.find(candidate => candidate.profile === spectralArcherProfile);
    keeper = regular.find(candidate => candidate.profile === vaultKeeperProfile);
  } else {
    function findCandidates(roomId, profile) {
      const row = encounters.rows.find(value => value.roomId === roomId);
      const members = row?.members.filter(value => value.speciesId === profile.id);
      if (!members?.length) throw Error('Original signed ' + profile.displayName + ' socket is unavailable');
      return members.map(member => candidateFor(row, member, profile));
    }
    archer = treasury ? findCandidates('r0.2', spectralArcherProfile)[0] : null;
    const keepers = findCandidates(treasury ? 'r0.7' : 'r0.3', vaultKeeperProfile);
    keeper = keepers[0];
    const hall = treasury ? findCandidates('r0.12', vaultKeeperProfile) : [];
    const mixedRooms = treasury ? [
      ['r0.4', ['cursed-scholar', 'rune-wraith']],
      ['r0.5', ['ironbound-construct', 'crystal-corruptor', 'bone-construct']],
    ] : [
      ['r0.2', ['drowned-revenant', 'hollow-beast']],
      ['r0.3', ['hollow-sentinel']],
    ];
    const mixed = mixedRooms.flatMap(([roomId, species]) => species.flatMap(id =>
      findCandidates(roomId, dungeonCreatureProfile('fd-species:' + id))));
    const bridges = encounters.rows.filter(row => row.deceptionId).flatMap(row => row.members.map(member =>
      candidateFor(row, member, dungeonCreatureProfile(member.speciesId))));
    regular = [...(archer ? [archer] : []), ...keepers, ...hall, ...mixed, ...bridges];
  }
  const arena = bossArena(graph, geometry, furnishing, binding);
  const bossProfile = dungeonBossProfile(arena.plan.type.id, binding.identity.profile);
  const boss = bossProfile ? { actorId: arena.plan.actorId,
    encounterId: arena.plan.id, roomId: arena.plan.roomId, profile: bossProfile } : null;
  const candidates = boss ? [...regular, boss] : regular;
  const byRoom = new Map();
  for (const candidate of candidates) {
    if (!byRoom.has(candidate.roomId)) byRoom.set(candidate.roomId, []);
    byRoom.get(candidate.roomId).push(candidate);
  }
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
    readAdmittedDeception: id => owner.readAdmittedDeception?.(id),
    verifyRestore: () => false,
  });

  function admit() {
    const lease = readLease(), session = readSession(), engine = session?.engine;
    const group = lease && byRoom.get(lease.roomId);
    if (!group || typeof session?.admitDungeonEncounter !== 'function') return null;
    const eligible = group.filter(candidate => !engine.get(candidate.actorId) &&
      owner.isEncounterTerminal(candidate.actorId, candidate.encounterId) === false);
    if (!eligible.length) return null;
    const actors = engine.all(), counts = engine.counts();
    const occupied = actors.map(({ position: [x,y,z], species: { body: { radius, height } } }) =>
      [x-radius,y,z-radius,x+radius,y+height,z+radius]);
    const observation = { ...scope, revision: lease.revision, roomId: lease.roomId, player: lease.player,
      live: counts.total, awake: counts.awake, existingIds: actors.map(actor => actor.id), occupied };
    const dungeon = owner.read().dungeon;
    const proposals = group[0] === boss ? [arena.admission(dungeon, observation, readCell, readRevision).request] :
      encounters.propose(dungeon, observation, readCell, readRevision).requests;
    let first = null;
    for (const proposal of proposals) {
      if (!proposal || !eligible.some(candidate => candidate.actorId === proposal.id)) continue;
      const admitted = session.admitDungeonEncounter({ id: proposal.id, modelId: proposal.speciesId ?? proposal.archetype,
        center: proposal.center, revision: proposal.sourceRevision ?? proposal.revision });
      first ??= admitted;
    }
    for (const candidate of eligible) {
      if (!candidate.deceptionId) continue;
      const proposal = owner.readAdmittedDeception?.(candidate.deceptionId);
      if (!proposal) {
        owner.requestDeceptionActor?.(candidate.deceptionId);
        continue;
      }
      const admitted = session.admitDungeonEncounter({ id: candidate.actorId, modelId: proposal.speciesId,
        center: proposal.center, revision: lease.revision });
      first ??= admitted;
    }
    return first;
  }

  return { world, authority, readRevision, admit, archer, keeper, boss,
    candidate: id => candidates.find(value => value.actorId === id) };
}
