import assert from 'node:assert/strict';
import test from 'node:test';
import { dungeonCreatureHazard, dungeonCreatureProfile, dungeonHazardHits } from '../src/forgotten-depths/dungeon-creature-combat.mjs';

test('signed grounded creatures use their original occluded hazards', () => {
  const scenarios = [
    ['ironbound-construct', 'piston-strike', [3.5,-121,.5], [1,-121,0]],
    ['crystal-corruptor', 'crystal-fan', [4.5,-121,.5], [1,-120,0]],
    ['bone-construct', 'bone-slam', [1.5,-121,.5], [1,-121,0]],
    ['cursed-scholar', 'rune-bolt', [3.5,-121,.5], [1,-120,0]],
    ['hollow-sentinel', 'heavy-sweep', [2.5,-121,.5], [1,-121,0]],
    ['drowned-revenant', 'dragging-swipe', [2.5,-121,.5], [1,-121,0]],
    ['hollow-beast', 'straight-charge', [5.5,-121,.5], [1,-121,0]],
    ['dungeon-mimic', 'snap-lunge', [1.5,-121,.5], [1,-120,0]],
  ];
  for (const [id, ability, target, cover] of scenarios) {
    const species = dungeonCreatureProfile('fd-species:' + id);
    const actor = { id, species, encounter: true, position: [.5,-121,.5] };
    const input = { target, actor, tick: 8, readRevision: () => 'original-workshop', resident: () => true };
    const hazard = dungeonCreatureHazard({ ...input, world: { get: () => 0 } });
    assert.equal(hazard.ability, ability);
    assert.equal(dungeonHazardHits(hazard, target), true);
    const covered = dungeonCreatureHazard({ ...input,
      world: { get: (...cell) => cell.every((coordinate, axis) => coordinate === cover[axis]) ? 3 : 0 } });
    assert.equal(dungeonHazardHits(covered, target), false);
    assert.equal(dungeonCreatureHazard({ ...input, world: { get: () => 0 }, resident: point => point !== target }), null);
    assert.equal(dungeonCreatureHazard({ ...input, world: { get: () => 0 }, actor: { ...actor, encounter: false } }), null);
  }
});

test('Rune Wraith preserves its elevated authored orbit and physical cover', () => {
  const species = dungeonCreatureProfile('fd-species:rune-wraith');
  assert.deepEqual(species.movement.capabilities, ['fly']);
  const input = { actor: { id: 'rune-wraith', species, encounter: true, position: [.5,-120,.5] },
    target: [2.5,-120.4,.5], tick: 10, readRevision: () => 'original-archive', resident: () => true };
  const hazard = dungeonCreatureHazard({ ...input, world: { get: () => 0 } });
  assert.equal(hazard.ability, 'arcane-orbit');
  assert.equal(dungeonHazardHits(hazard, input.target), true);
  assert.equal(dungeonHazardHits(hazard, [2.5,-121,.5]), false);
  const covered = dungeonCreatureHazard({ ...input,
    world: { get: (x,y,z) => x === 1 && y === -119 && z === 0 ? 3 : 0 } });
  assert.equal(dungeonHazardHits(covered, input.target), false);
});
