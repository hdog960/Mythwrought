import assert from 'node:assert/strict';
import test from 'node:test';
import { dungeonHazardHits, groundCreatureHazard, groundCreatureProfiles } from '../src/forgotten-depths/ground-creature-combat.mjs';

test('signed workshop creatures use their distinct original occluded hazards', () => {
  const scenarios = [
    ['ironbound-construct', 'piston-strike', [3.5,-121,.5], [1,-121,0]],
    ['crystal-corruptor', 'crystal-fan', [4.5,-121,.5], [1,-120,0]],
    ['bone-construct', 'bone-slam', [1.5,-121,.5], [1,-121,0]],
  ];
  for (const [id, ability, target, cover] of scenarios) {
    const species = groundCreatureProfiles.find(profile => profile.id === 'fd-species:' + id);
    const actor = { id, species, encounter: true, position: [.5,-121,.5] };
    const input = { target, actor, tick: 8, readRevision: () => 'original-workshop', resident: () => true };
    const hazard = groundCreatureHazard({ ...input, world: { get: () => 0 } });
    assert.equal(hazard.ability, ability);
    assert.equal(dungeonHazardHits(hazard, target), true);
    const covered = groundCreatureHazard({ ...input,
      world: { get: (...cell) => cell.every((coordinate, axis) => coordinate === cover[axis]) ? 3 : 0 } });
    assert.equal(dungeonHazardHits(covered, target), false);
    assert.equal(groundCreatureHazard({ ...input, world: { get: () => 0 }, resident: point => point !== target }), null);
    assert.equal(groundCreatureHazard({ ...input, world: { get: () => 0 }, actor: { ...actor, encounter: false } }), null);
  }
});
