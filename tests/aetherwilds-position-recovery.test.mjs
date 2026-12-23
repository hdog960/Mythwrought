import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { collides } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsHealthHost, validAetherwildsHealth } from '../src/world-ascension/aetherwilds-health-owner.mjs';
import { createAetherwildsPositionOwner } from '../src/world-ascension/aetherwilds-position.mjs';

function evidence(name, digest) {
  const bytes = readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-04/' + name + '.json', import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
  return JSON.parse(bytes);
}

const { canonical, firstDamage } = evidence('aetherwilds-canonical-health-browser',
  'bc56c855544f8bcba10a977401a9a6d92c6a22ba61df7f4a032f969662e05212');
const { record } = evidence('aetherwilds-field-position-browser',
  '3afe08d604f2ec0a0c2b6f8c6168979ce65f0fafccf00883e5c8e75641abbeec');
const [worldId, profileId, generator] = JSON.parse(canonical.scope);
const seed = 19, scope = { worldId, profileId, generation: generator };
const { world, arrival } = createAetherwildsArrival(seed, { generator });
const { amount, source } = JSON.parse(firstDamage.request.evidence);
const actorId = firstDamage.request.actorId;
const event = { type: 'damage', amount, source, target: 'player' };
const positionSource = 'aetherwilds:save-position';
const startingState = JSON.parse(canonical.state);
const landing = { x: arrival.x, feet: arrival.feet, z: arrival.z, yaw: 0, pitch: 0 };
const recordEvidence = 'sha256:' + createHash('sha256').update(JSON.stringify({ pose: record.pose })).digest('hex');
const grounded = ({ x, feet, z }) => !collides(world, x, feet, z) && collides(world, x, feet - .05, z);
assert.ok(grounded(record.pose) && grounded(landing));

for (const moved of [false, true]) test(moved ? 'a moved pose cannot borrow an earlier Save request' :
  'the original grounded Save survives a concurrent canonical health receipt', async () => {
  let pose = record.pose, raw = JSON.stringify(canonical), damage, stale;
  const reserved = Promise.withResolvers(), resume = Promise.withResolvers();
  const mount = () => createAetherwildsPositionOwner(actorId, seed, () => pose, () => null, undefined, undefined, { generator });
  let position = mount();
  const base = { scope, canInitialize: () => false,
    readContext: () => ({ ...scope, actorId, active: true, writable: true, mode: 'survival' }),
    validateState(value) {
      const state = JSON.parse(value);
      return validAetherwildsHealth(state) && (!state.aetherwildsPosition || position.validate(state.aetherwildsPosition));
    },
    plan: (request, value) => position.plan(request, JSON.parse(value)),
    commitGuard: (before, _after, request) => Boolean(position.plan(request, JSON.parse(JSON.parse(before).state))),
  };
  const health = createAetherwildsHealthHost(base, { actorId, legacyHealth: () => 100,
    authorizeDamage: candidate => candidate === event, candidateRespawn: () => false, now: () => 4000 });
  function run(kind, request) {
    const transition = gameplayTransition(raw, { kind, request }, health.host);
    if (Object.hasOwn(transition, 'next')) raw = transition.next;
    return transition.result;
  }
  const owner = {
    async read() {
      const saved = run('read');
      if (stale && JSON.parse(saved.state).healthPending) resume.resolve();
      return saved;
    },
    snapshot: async () => run('snapshot'),
    async commit(request) {
      if (request.source === positionSource && !damage) {
        damage = authority.settleDamage(event);
        await reserved.promise;
        stale = run('commit', request);
        if (moved) pose = landing;
        return stale;
      }
      if (request.source === 'health:event') await resume.promise;
      const result = run('commit', request);
      if (request.source === 'health:reserve') reserved.resolve();
      return result;
    },
    recover: async request => run('recover', request),
  };
  const authority = await health.bind(owner);
  let outcome;
  try { outcome = await position.save(owner); }
  finally { resume.resolve(); if (damage) await damage; }
  assert.equal(stale?.reason, 'stale-revision');
  assert.equal(outcome.ok, !moved, JSON.stringify(outcome));
  const final = JSON.parse(raw), state = JSON.parse(final.state);
  assert.deepEqual(final.receipts.slice(0, canonical.revision), canonical.receipts);
  assert.deepEqual(final.receipts.slice(canonical.revision).map(row => row.request.source),
    ['health:reserve', 'health:event', 'health:clear', ...(moved ? [] : [positionSource])]);
  assert.equal(state.health.health, startingState.health.health - amount);
  assert.equal(state.healthPending, null);
  assert.deepEqual(state.crossing, startingState.crossing);
  assert.deepEqual(state.inventory, startingState.inventory);
  if (moved) {
    assert.equal(outcome.reason, 'position-unavailable');
    assert.equal(state.aetherwildsPosition, undefined);
  } else {
    assert.deepEqual(outcome.position, { crossingId: startingState.crossing.lastCrossingId, pose: record.pose });
    assert.deepEqual(state.aetherwildsPosition, outcome.position);
    assert.equal(outcome.receipt.request.evidence, recordEvidence);
    const saved = raw;
    position = mount();
    assert.deepEqual(await position.save(owner), { ok: true, unchanged: true });
    assert.equal(raw, saved);
  }
  authority.retire();
});
