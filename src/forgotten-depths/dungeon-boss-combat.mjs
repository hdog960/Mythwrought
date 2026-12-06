import { getSpecies, normalizeSpecies } from '../mobs/species.mjs';
import { BODY_HEIGHT, BODY_RADIUS, outlineVertices } from '../voxel.mjs';
import { advanceBoss, FD_BOSSES, initialBossProgress } from './bosses.mjs';

const baseline = getSpecies('troll');

// Signed boss balance uses existing health and damage. Shape and timing come from each original arena.
const profiles = new Map(['bone-architect', 'forbidden-archivist'].map(id => {
  const original = FD_BOSSES.find(boss => boss.id === id);
  return [id, normalizeSpecies({
    ...baseline, id, displayName: original.name,
    body: { ...baseline.body, radius: original.radius, height: original.height },
    render: { ...baseline.render, model: id },
    interactions: [], lifecycle: { replenishes: false, persistence: 'transient' },
  }, { dungeon: true })];
}));
export const dungeonBossProfile = id => profiles.get(id) ?? null;

export function createDungeonBossBattle({ plan, world, readRevision, resident }) {
  const profile = dungeonBossProfile(plan.type.id);
  if (!profile) return null;
  const read = (...cell) => resident(cell) ? world.get(...cell) : null;
  let progress = initialBossProgress(plan), visible = null, latest = null, tick = 0;

  function step(actor, player) {
    if (actor?.encounter !== true || actor.id !== plan.actorId || actor.species.id !== profile.id ||
        actor.species.combat.health !== profile.combat.health ||
        actor.species.combat.damage !== profile.combat.damage || actor.health <= 0) {
      visible = latest = null;
      return null;
    }
    const observation = { ...plan, player, tick: ++tick, healthFraction: actor.health / actor.species.combat.health,
      revision: readRevision() };
    const result = advanceBoss(plan, progress, observation, read, readRevision);
    progress = result.progress;
    if (result.cue) visible = { key: result.cue.id,
      vertices: Float32Array.from(result.cue.cells.filter(cell => read(...cell) === 0)
        .flatMap(cell => Array.from(outlineVertices(cell, [1,.56,.28])))) };
    else if (progress.mode !== 'warning') visible = null;

    const intent = result.intent;
    let hit = false;
    if (intent && player) {
      const [x,feet,z] = player;
      const body = [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
      hit = intent.cells.some(cell => cell.every((coordinate, axis) => body[axis] < coordinate + 1 && body[axis + 3] > coordinate));
    }
    latest = { actorId: plan.actorId, phase: progress.phase, mode: progress.mode, ability: plan.patterns[progress.phase].name,
      serial: progress.serial, tick: progress.tick, lastPulse: intent ? { hit, cells: intent.cells.length } : latest?.lastPulse ?? null };
    return hit ? actor.id : null;
  }

  return { actorId: plan.actorId, step, picture: () => visible, status: () => latest };
}
