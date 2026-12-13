import assert from 'node:assert/strict';
import test from 'node:test';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { createAetherwildsHealthHost, validAetherwildsHealth } from '../src/world-ascension/aetherwilds-health-owner.mjs';
import { createPrivateAetherwildsOre } from '../src/world-ascension/aetherwilds-ore.mjs';

test('gateway ore settles once when a real health reservation makes settlement stale', async () => {
  const seed = 38612, cell = [97, -21, 147], actorId = 'ordinary-player';
  const site = { id: 'aw:gateway:v2:38612:95:-28:150', origin: { x: 95, y: -28, z: 150 } };
  const scope = { worldId: 'world:38612', profileId: 'aetherwilds:gateway', generation: 'v104' };
  let terrain = { schema: 1, seed, edits: [] };
  let raw, damageResult, staleResult, mineCalls = 0, readDuringHealth = false;
  const reservedHealth = Promise.withResolvers(), resumeHealth = Promise.withResolvers();
  const ore = createPrivateAetherwildsOre({ site, actorId,
    observeOre: () => terrain.edits.length ? null : { symbol: 'aw:veil-metal', revision: 2 },
    readDurableWorld: () => terrain, currentIsAir: () => terrain.edits.length > 0 });
  const initialState = JSON.stringify({ inventory: { aetherheart: 1 }, ore: { mined: [], pending: null } });
  const base = { scope, initialState, canInitialize: () => true,
    readContext: () => ({ ...scope, actorId, active: true, writable: true, mode: 'survival' }),
    validateState(value) {
      const state = JSON.parse(value);
      return ore.validate(state.ore) && validAetherwildsHealth(state);
    },
    plan: (request, value) => ore.plan(request, JSON.parse(value)),
    commitGuard: (before, _after, request) => Boolean(ore.plan(request, JSON.parse(JSON.parse(before).state))),
  };
  const event = { type: 'damage', amount: 8, source: 'mob-tsk-u', target: 'player' };
  const health = createAetherwildsHealthHost(base, { actorId, legacyHealth: () => 100,
    authorizeDamage: candidate => candidate === event, candidateRespawn: () => false, now: () => 2000 });
  function run(kind, request) {
    const transition = gameplayTransition(raw, { kind, request }, health.host);
    if (Object.hasOwn(transition, 'next')) raw = transition.next;
    return transition.result;
  }
  assert.ok(run('initialize').ok);
  const owner = {
    async read() {
      const saved = run('read');
      if (staleResult && JSON.parse(saved.state).healthPending) {
        readDuringHealth = true;
        resumeHealth.resolve();
      }
      return saved;
    },
    snapshot: async () => run('snapshot'),
    async commit(request) {
      if (request.source === 'aetherwilds:ore-settlement' && !damageResult) {
        damageResult = playerHealth.settleDamage(event);
        await reservedHealth.promise;
        staleResult = run('commit', request);
        return staleResult;
      }
      if (request.source === 'health:event') await resumeHealth.promise;
      const result = run('commit', request);
      if (request.source === 'health:reserve') reservedHealth.resolve(result);
      return result;
    },
    recover: async request => run('recover', request),
  };
  const playerHealth = await health.bind(owner);
  let result;
  try {
    result = await ore.harvest(owner, cell, () => {
      mineCalls++;
      terrain = { ...terrain, edits: [[...cell, BLOCK.AIR]] };
    });
  } finally {
    resumeHealth.resolve();
    if (damageResult) await damageResult;
  }
  assert.equal(staleResult.reason, 'stale-revision');
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.ok(readDuringHealth);
  assert.deepEqual(JSON.parse(result.receipt.outcome), { item: 'veil-metal', cell, quantity: 1 });
  const state = JSON.parse(run('read').state);
  assert.equal(state.health.health, 92);
  assert.equal(state.healthPending, null);
  assert.deepEqual(state.inventory, { aetherheart: 1, 'veil-metal': 1 });
  assert.deepEqual(state.ore, { mined: [cell.join(',')], pending: null });
  assert.deepEqual(JSON.parse(raw).receipts.map(row => row.request.source), [
    'aetherwilds:ore-reservation', 'aetherwilds:initialize-health', 'health:reserve',
    'health:event', 'health:clear', 'aetherwilds:ore-settlement',
  ]);
  const committed = raw;
  assert.deepEqual(await ore.recover(owner), { ok: true });
  assert.equal((await ore.harvest(owner, cell, () => mineCalls++)).ok, false);
  assert.equal(raw, committed);
  assert.equal(mineCalls, 1);
});
