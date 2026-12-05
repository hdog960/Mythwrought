import assert from 'node:assert/strict';
import test from 'node:test';
import { createForgottenDepthsWeaponAction } from '../src/age-of-integration/forgotten-depths-weapon-action.mjs';
import { aimedCreature } from '../src/mobs/behavior.mjs';

test('original weapons keep distinct timing, power and reach in the dungeon', () => {
  const expected = [
    ['flint-dirk', 12, 2.49, 433],
    ['flint-knife', 11, 2.34, 333],
    ['splitwood-sword', 10, 2.74, 500],
    ['stoneback-seax', 14, 2.6, 667],
  ];
  for (const [name, damage, reach, duration] of expected) {
    let item = 'artifice:equipment:' + name;
    const weapon = createForgottenDepthsWeaponAction(() => item);
    const stance = [0, 0, 0], eye = [0, 1.55, 0], forward = [1, 0, 0];
    const action = weapon.equipped();
    const { windupMs, activeMs, recoveryMs } = action.timing;
    assert.equal(windupMs + activeMs + recoveryMs, duration);
    assert.equal(action.reach, reach);
    assert.equal(weapon.begin('target', eye, forward, stance), true);
    assert.equal(weapon.begin('target', eye, forward, stance), false);
    const impacts = [];
    const record = (...impact) => impacts.push(impact);
    weapon.advance(.1, stance, record);
    assert.deepEqual(impacts, []);
    weapon.advance(1, [1, 0, 0], record);
    assert.deepEqual(impacts, [['target', [1, 1.55, 0], forward, damage, action.item.name, reach]]);
    assert.equal(weapon.begin('target', eye, forward, stance), true);
    item = name === 'flint-knife' ? 'artifice:equipment:flint-dirk' : 'artifice:equipment:flint-knife';
    weapon.advance(1, stance, record);
    assert.equal(impacts.length, 1);
    assert.equal(weapon.begin('target', eye, forward, stance), true);
  }
});

test('weapon reach applies to admitted encounters and preserves ordinary aim', () => {
  const open = { lineOfSight: () => true }, eye = [0, .58, 0], forward = [1, 0, 0];
  const actor = (distance, encounter) => ({ position: [distance, 0, 0], species: { body: { height: 1 } }, encounter });
  const close = actor(2.5, true), far = actor(2.7, true);
  assert.equal(aimedCreature([close], open, eye, forward, 2.49), null);
  assert.equal(aimedCreature([far], open, eye, forward, 2.74), far);
  assert.equal(aimedCreature([far], { lineOfSight: () => false }, eye, forward, 2.74), null);
  const ordinary = actor(2.5, false);
  assert.equal(aimedCreature([ordinary], open, eye, forward, 2.49), ordinary);
  assert.equal(aimedCreature([actor(2.7, false)], open, eye, forward, 2.74), null);
});
