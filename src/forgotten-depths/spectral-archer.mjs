import { getSpecies, normalizeSpecies } from '../mobs/species.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../voxel.mjs';
import { creatureHazard } from './creature-content.mjs';
import { FD_SPECIES } from './encounters.mjs';

const original = FD_SPECIES.find(spec => spec.id === 'fd-species:spectral-archer');
const baseline = getSpecies('skeleton');

// Signed Alpha balance uses the existing ranged hostile, with the authored dungeon body and spell.
export const spectralArcherProfile = normalizeSpecies({
  ...baseline,
  id: original.id,
  displayName: original.name,
  body: { ...baseline.body, radius: original.radius, height: original.height },
  render: { ...baseline.render, model: original.id },
  interactions: [],
  lifecycle: { replenishes: false, persistence: 'transient' },
}, { dungeon: true });

export function spectralArcherVolley({ world, actor, target, tick, readRevision, resident }) {
  const { id, combat } = spectralArcherProfile;
  if (actor?.encounter !== true || actor.species?.id !== id ||
      !Object.keys(combat).every(key => actor.species.combat[key] === combat[key]) ||
      !Array.isArray(target) || target.length !== 3 || !target.every(Number.isFinite) ||
      !resident(actor.position) || !resident(target)) return null;
  const origin = actor.position.map(Math.floor);
  const dx = target[0] - actor.position[0], dz = target[2] - actor.position[2];
  if (!dx && !dz) return null;
  const facing = Math.abs(dx) >= Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
  const observation = { speciesId: id, ability: original.ability, phase: 'strike', actorId: actor.id,
    actionId: actor.id + '/volley/' + tick, tick, revision: readRevision(), origin, facing };
  const hazard = creatureHazard(original, observation,
    (...cell) => resident(cell) ? world.get(...cell) : null, readRevision);
  if (!hazard) return null;
  const [x, feet, z] = target;
  const body = [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
  const hit = hazard.cells.some(cell => cell.every((coordinate, axis) => body[axis] < coordinate + 1 && body[axis + 3] > coordinate));
  return { ...hazard, hit };
}
