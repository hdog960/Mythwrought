import assert from 'node:assert/strict';
import test from 'node:test';
import { dungeonCreatureHazard, dungeonCreatureProfile, dungeonHazardHits } from '../src/forgotten-depths/dungeon-creature-combat.mjs';
import { FD_SPECIES } from '../src/forgotten-depths/encounters.mjs';
import { spectralArcherProfile } from '../src/forgotten-depths/spectral-archer.mjs';
import { vaultKeeperProfile } from '../src/forgotten-depths/vault-keeper.mjs';

test('the original dungeon roster has native bodies and movement', () => {
  const specialized = new Map([spectralArcherProfile, vaultKeeperProfile].map(profile => [profile.id, profile]));
  for (const original of FD_SPECIES) {
    const profile = specialized.get(original.id) ?? dungeonCreatureProfile(original.id);
    assert.ok(profile, original.id);
    assert.equal(profile.body.radius, original.radius);
    assert.equal(profile.body.height, original.height);
    assert.equal(profile.render.model, original.id);
    assert.equal(profile.movement.capabilities.includes('fly'), original.medium === 'hover');
  }
});

test('dungeon creatures use their original occluded hazards', () => {
  const scenarios = [
    ['ironbound-construct', 'piston-strike', [3.5,-121,.5], [1,-121,0]],
    ['crystal-corruptor', 'crystal-fan', [4.5,-121,.5], [1,-120,0]],
    ['bone-construct', 'bone-slam', [1.5,-121,.5], [1,-121,0]],
    ['cursed-scholar', 'rune-bolt', [3.5,-121,.5], [1,-120,0]],
    ['hollow-sentinel', 'heavy-sweep', [2.5,-121,.5], [1,-121,0]],
    ['drowned-revenant', 'dragging-swipe', [2.5,-121,.5], [1,-121,0]],
    ['hollow-beast', 'straight-charge', [5.5,-121,.5], [1,-121,0]],
    ['dungeon-mimic', 'snap-lunge', [1.5,-121,.5], [1,-120,0]],
    ['forgotten-knight', 'guarded-lunge', [3.5,-121,.5], [1,-120,0]],
    ['crypt-stalker', 'low-pounce', [2.5,-121,.5], [1,-120,0]],
    ['soulbound-guardian', 'ward-pulse', [2.5,-121,.5], [1,-121,0]],
    ['abyssal-warden', 'chain-sweep', [3.5,-121,.5], [1,-120,0]],
    ['ancient-executioner', 'overhead-cleave', [2.5,-121,.5], [1,-119,0]],
    ['grave-crawler', 'skitter-bite', [1.5,-121,.5], [1,-120,0]],
    ['chainbound-horror', 'chain-ring', [2.5,-121,.5], [1,-121,0]],
    ['lantern-shade', 'lantern-flare', [3.5,-120,.5], [1,-120,0]],
    ['tomb-weaver', 'silk-field', [3.5,-121,.5], [1,-121,0]],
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
