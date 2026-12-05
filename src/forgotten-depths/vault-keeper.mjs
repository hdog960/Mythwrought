import { getSpecies, normalizeSpecies } from '../mobs/species.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../voxel.mjs';
import { creatureHazard } from './creature-content.mjs';
import { FD_SPECIES } from './encounters.mjs';

const original = FD_SPECIES.find(spec => spec.id === 'fd-species:vault-keeper');
const baseline = getSpecies('troll');

// The signed guard uses the existing heavy hostile balance and original three-cell ring.
export const vaultKeeperProfile = normalizeSpecies({
  ...baseline,
  id: original.id,
  displayName: original.name,
  body: { ...baseline.body, radius: original.radius, height: original.height },
  render: { ...baseline.render, model: original.id },
  combat: { ...baseline.combat, reach: 4.8 },
  interactions: [],
  lifecycle: { replenishes: false, persistence: 'transient' },
}, { dungeon: true });

export function vaultStomp({ world, actor, tick, readRevision, resident }) {
  const { id, combat } = vaultKeeperProfile;
  if (actor?.encounter !== true || actor.species?.id !== id ||
      !Object.keys(combat).every(key => actor.species.combat[key] === combat[key]) || !resident(actor.position)) return null;
  return creatureHazard(original, {
    speciesId: id, ability: original.ability, phase: 'strike', actorId: actor.id,
    actionId: actor.id + '/stomp/' + tick, tick, revision: readRevision(),
    origin: actor.position.map(Math.floor), facing: [1, 0],
  }, (...cell) => resident(cell) ? world.get(...cell) : null, readRevision);
}

export function intersectsVaultStomp(hazard, [x, feet, z]) {
  const body = [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
  return hazard?.cells.some(cell => cell.every((coordinate, axis) => body[axis] < coordinate + 1 && body[axis + 3] > coordinate)) === true;
}
