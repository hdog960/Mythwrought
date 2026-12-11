import { getSpecies, normalizeSpecies } from '../mobs/species.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../voxel.mjs';
import { creatureHazard } from './creature-content.mjs';
import { FD_SPECIES } from './encounters.mjs';

// The original encounter bodies use existing native hostile balance.
const roles = [
  ['ironbound-construct', 'troll', 4.5],
  ['crystal-corruptor', 'skeleton', 4.9],
  ['bone-construct', 'troll', 1.86],
  ['cursed-scholar', 'skeleton', 4.9],
  ['rune-wraith', 'wraith', 2.85],
  ['hollow-sentinel', 'troll', 3.15],
  ['drowned-revenant', 'zombie', 2.9],
  ['hollow-beast', 'troll', 5],
  ['dungeon-mimic', 'mimic'],
  ['forgotten-knight', 'hollowbound', 3.15],
  ['crypt-stalker', 'shardmaw', 2.15],
  ['soulbound-guardian', 'troll', 2.9],
  ['abyssal-warden', 'troll', 3.2],
  ['ancient-executioner', 'troll', 2.15],
  ['grave-crawler', 'giant-spider'],
  ['chainbound-horror', 'troll', 2.9],
  ['lantern-shade', 'wraith', 3.15],
  ['tomb-weaver', 'giant-spider', 3.2],
];
const entries = roles.map(([id, baselineId, reach]) => {
  const source = FD_SPECIES.find(spec => spec.id === 'fd-species:' + id);
  const baseline = getSpecies(baselineId);
  const profile = normalizeSpecies({
    ...baseline, id: source.id, displayName: source.name,
    body: { ...baseline.body, radius: source.radius, height: source.height },
    render: { ...baseline.render, model: source.id },
    combat: { ...baseline.combat, reach: reach ?? baseline.combat.reach },
    interactions: [], lifecycle: { replenishes: false, persistence: 'transient' },
  }, { dungeon: true });
  return [profile.id, { profile, source }];
});
const bySpecies = new Map(entries);
export const dungeonCreatureProfile = id => bySpecies.get(id)?.profile ?? null;

export function dungeonCreatureHazard({ world, actor, target, tick, readRevision, resident }) {
  const entry = bySpecies.get(actor?.species?.id);
  if (!entry || actor.encounter !== true || !resident(actor.position) || !resident(target) ||
      !Object.keys(entry.profile.combat).every(key => actor.species.combat[key] === entry.profile.combat[key])) return null;
  const [x,,z] = actor.position, dx = target[0] - x, dz = target[2] - z;
  if (!dx && !dz) return null;
  const facing = Math.abs(dx) >= Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
  const { source } = entry;
  return creatureHazard(source, {
    speciesId: source.id, ability: source.ability, phase: 'strike', actorId: actor.id,
    actionId: actor.id + '/' + source.ability + '/' + tick, tick, revision: readRevision(),
    origin: actor.position.map(Math.floor), facing,
  }, (...cell) => resident(cell) ? world.get(...cell) : null, readRevision);
}

export function dungeonHazardHits(hazard, [x, feet, z]) {
  const body = [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
  return hazard?.cells.some(cell => cell.every((coordinate, axis) => body[axis] < coordinate + 1 && body[axis + 3] > coordinate)) === true;
}
