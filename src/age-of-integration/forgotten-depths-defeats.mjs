import { compileDefeatProgression } from '../forgotten-depths/bosses.mjs';
import { compileLiveDungeonEncounters } from '../forgotten-depths/encounters.mjs';
import { MobEngine } from '../mobs/engine.mjs';
import { createDungeonDefeatSettlement, DUNGEON_DEFEAT_SOURCE } from './dungeon-defeat-settlement.mjs';

export function createForgottenDepthsDefeats({ world, scope, actorId, readPlayer, readEngine, resident, isCurrent }) {
  const { graph, geometry, furnishing, binding, roomAt } = world.forgottenDepthsLayout;
  const encounters = compileLiveDungeonEncounters(world.forgottenDepthsLayout);
  const progression = compileDefeatProgression(graph, geometry, furnishing, binding);
  const rows = new Map(progression.rows.flatMap(row => row.actorIds.map(id => [id, row])));
  const prefix = graph.dungeonId + '/' + graph.digest + '/';
  for (const row of encounters.rows.filter(row => row.kind === 'ordinary')) {
    for (const member of row.members) {
      const id = prefix + member.id;
      rows.set(id, { id: row.id, roomId: row.roomId, kind: 'ordinary', actorIds: [id] });
    }
  }
  let tick = 0;
  const recovery = createDungeonDefeatSettlement({ scope, encounters, progression, resolveDefeat });

  function observe(id) {
    const row = rows.get(id);
    const presence = isCurrent() ? roomAt(readPlayer()) : null;
    if (!row || presence?.id !== row.roomId || !resident(presence.cell)) return null;
    const engine = readEngine();
    if (!(engine instanceof MobEngine)) return null;
    const actors = row.actorIds.map(actor => engine.get(actor));
    if (actors.some(actor => actor?.encounter !== true || actor.state !== 'downed' || actor.health !== 0 ||
        !resident(actor.position.map(Math.floor)))) return null;
    return { row, actors, attempt: row.kind === 'ordinary' ? id : row.id };
  }

  function resolveDefeat(request) {
    const observation = observe(request.evidence);
    if (!observation || request.attemptId !== observation.attempt || request.actorId !== actorId ||
        request.sourceRevision !== graph.digest) return null;
    return { ...scope, actorId, attemptId: request.attemptId, sourceRevision: graph.digest,
      active: true, authorized: true, creative: false, encounterId: observation.row.id,
      actors: observation.actors, tick };
  }

  function settle(request, dungeon) {
    // The inherited planner is pure and expects the dungeon in an aggregate envelope.
    // The existing dungeon owner repacks the result with its current adjacent progress.
    const checked = recovery.plan(request, JSON.stringify({ dungeon }));
    return checked && { claim: checked.claim, dungeon: JSON.parse(checked.state).dungeon, outcome: checked.outcome };
  }

  function terminalSnapshot(aggregate, raw, host, dungeon, count) {
    if (aggregate.receipts.filter(entry => entry.request.source === DUNGEON_DEFEAT_SOURCE).length !== count) return null;
    if (count) {
      const result = recovery.recover(raw, host, actorId);
      if (!result || result.revision !== aggregate.revision ||
          aggregate.receipts.some(entry => entry.request.source === DUNGEON_DEFEAT_SOURCE && !result.verifyReceipt(entry))) return null;
      return result;
    }
    return dungeon.defeatedBosses.length === 0 ? { terminal: (id, encounterId) =>
      rows.get(id)?.id === encounterId ? false : null } : null;
  }

  function submit(id, commit) {
    const observation = observe(id);
    if (!observation) return false;
    tick++;
    return commit(DUNGEON_DEFEAT_SOURCE, observation.attempt, id);
  }

  function next(terminal) {
    const engine = readEngine();
    if (!(engine instanceof MobEngine)) return null;
    return engine.all().find(actor => actor.encounter === true && actor.state === 'downed' &&
      terminal?.terminal(actor.id, rows.get(actor.id)?.id) === false && observe(actor.id))?.id ?? null;
  }

  return { source: DUNGEON_DEFEAT_SOURCE, settle, terminalSnapshot, submit, next };
}
