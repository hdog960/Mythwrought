import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK } from '../../src/voxel.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { MobEngine, FIXED_STEP } from '../../src/mobs/engine.mjs';
import { BehaviorController } from '../../src/mobs/behavior.mjs';
import { MobCombat, DemoTarget, ObjectAccess } from '../../src/mobs/combat.mjs';
import { openCanonicalLiveMobSession } from '../../src/mobs/live-game.mjs';
import { gameplayTransition } from '../../src/age-of-integration/gameplay-transactions.mjs';
import { createHealthReservationHost } from '../../src/age-of-integration/health-reservation.mjs';
import { createPlayerHealthLifecyclePlan, createPlayerTreatment } from '../../src/age-of-integration/player-health-lifecycle.mjs';
import { archipelagoWildlife } from '../../src/veilreach-expansion/frontier-archipelago-wildlife.mjs';
import { arena } from './fixture.mjs';

const clear = () => ({ biome: 'cave', light: .4, hazard: false });

function encounters(world = arena()) {
  const query = createWorldQuery(world, { resident: () => true, observe: clear });
  const engine = new MobEngine(query);
  const goblin = engine.spawn('goblin', [-2.5, -34, .5]);
  const behavior = new BehaviorController(engine, query);
  const combat = new MobCombat(engine, query, behavior);
  const target = new DemoTarget([1.5, -34, .5]);
  return { world, query, engine, goblin, behavior, combat, target };
}

test('Goblin pursues, visibly winds up, applies damage with cooldown and disengages', () => {
  const { combat, goblin, engine, target, behavior } = encounters();
  let windup = false;
  const hits = [];
  for (let i = 0; i < 170; i++) {
    combat.advance(FIXED_STEP, target);
    windup ||= behavior.state(goblin) === 'prepare-attack';
    if (combat.events.some(event => event.type === 'damage')) hits.push(i);
  }
  assert.ok(windup && hits.length >= 2);
  assert.ok(hits[1] - hits[0] >= 33);
  assert.equal(target.health, 100 - hits.length * 7);
  assert.ok(engine.get(goblin).position[0] > -1);
  let disengaged = false;
  for (let i = 0; i < 170; i++) {
    combat.advance(FIXED_STEP);
    disengaged ||= behavior.state(goblin) === 'disengage';
  }
  assert.ok(disengaged);
  assert.equal(target.health, 100 - hits.length * 7);
});

test('the authorized flight-only Bellfloat pursues, strikes and returns through air', () => {
  const { species } = archipelagoWildlife.find(row => row.species.id === 'frontier-astral-bellfloat');
  const world = arena();
  const query = createWorldQuery(world, { resident: () => true, observe: clear });
  const engine = new MobEngine(query, 179, { resolveSpecies: id => id === species.id ? species : null });
  const origin = [-2.5, -33, .5];
  const id = engine.spawn(species.id, origin);
  assert.ok(id);
  const behavior = new BehaviorController(engine, query);
  const combat = new MobCombat(engine, query, behavior);
  const target = new DemoTarget([1.5, -34, .5]);
  const before = JSON.stringify(world.save());
  for (let tick = 0; tick < 150; tick++) combat.advance(FIXED_STEP, target);
  assert.equal(target.health, 100);
  assert.equal(behavior.state(id) === 'pursue', false);
  const context = { territorialCombat: mob => mob.id === id };
  let pursuedInFlight = false, prepared = false, strike;
  for (let tick = 0; tick < 240 && !strike; tick++) {
    combat.advance(FIXED_STEP, target, context);
    pursuedInFlight ||= behavior.state(id) === 'pursue' && engine.get(id).motionMode === 'fly';
    prepared ||= behavior.state(id) === 'prepare-attack';
    strike = combat.events.find(event => event.type === 'damage');
  }
  assert.equal(pursuedInFlight, true);
  assert.equal(prepared, true);
  assert.deepEqual(strike, { type: 'damage', source: id, target: target.id, amount: 2 });
  assert.equal(target.health, 98);
  let returnedInFlight = false;
  for (let tick = 0; tick < 300; tick++) {
    combat.advance(FIXED_STEP, null, context);
    returnedInFlight ||= behavior.state(id) === 'return' && engine.get(id).motionMode === 'fly';
    if (returnedInFlight && behavior.state(id) === 'idle') break;
  }
  assert.equal(returnedInFlight, true);
  assert.ok(Math.hypot(...engine.get(id).position.map((value, axis) => value - origin[axis])) <= .45);
  assert.equal(JSON.stringify(world.save()), before);
});

test('adding a solid wall during a windup prevents the hit and changes no save bytes', () => {
  const { combat, goblin, world, target, behavior } = encounters();
  target.place([-1.3, -34, .5]);
  for (let i = 0; i < 20; i++) combat.advance(FIXED_STEP, target);
  assert.equal(behavior.state(goblin), 'prepare-attack');
  for (const y of [-34, -33]) world.set(-2, y, 0, BLOCK.STONE);
  const original = JSON.stringify(world.base.save());
  for (let i = 0; i < 45; i++) combat.advance(FIXED_STEP, target);
  assert.equal(target.health, 100);
  assert.equal(JSON.stringify(world.base.save()), original);
});

test('live combat projects health only after an original durable damage acknowledgement', async () => {
  const scope = { worldId: 'world:179', profileId: 'fixture:mob-health', generation: 'g1' };
  const actorId = 'player', effects = [];
  let raw, sourceId, witnessed, resumeDamage, lease = true;
  const health = createPlayerHealthLifecyclePlan({ scope, resolveEvent: request => witnessed && ({
    ...scope, actorId, sourceId: request.source, attemptId: request.attemptId, healthRevision: request.sourceRevision,
    authorized: request.evidence === JSON.stringify(witnessed), active: lease, creative: false,
    claim: 'fixture:' + request.attemptId, activeMs: 1000, kind: 'damage', amount: witnessed.amount,
  }) });
  const host = { scope, readContext: () => ({ ...scope, actorId, mode: 'survival', writable: lease, active: lease }),
    canInitialize: () => lease, validateState: state => Boolean(JSON.parse(state).health),
    initialState: JSON.stringify({ health: { health: 100, healthMax: 100, healthRevision: 'initial',
      lastActiveMs: 0, cooldownUntilMs: 0 } }),
    ...createHealthReservationHost({ plan: health, authorizeReserve: () => lease, authorizeClear: () => lease }),
  };
  const run = (kind, request) => {
    const transition = gameplayTransition(raw, { kind, request }, host);
    if (Object.hasOwn(transition, 'next')) raw = transition.next;
    return transition.result;
  };
  assert.ok(run('initialize').ok);
  const transactions = { snapshot: async () => run('snapshot'), async commit(request) {
    if (request.source === 'health:event') await new Promise(resolve => { resumeDamage = resolve; });
    return run('commit', request);
  } };
  const authority = { transactions, host, reservationMode: true, verifyMount: () => lease, lease: () => lease,
    makeRequest(event, kind, snapshot, currentHealth) {
      if (kind !== 'damage' || event.source !== sourceId || event.target !== actorId || event.amount !== 7) return null;
      witnessed = event;
      return { actorId, source: 'health:event', sourceRevision: currentHealth.healthRevision,
        attemptId: 'hit:' + snapshot.revision, expectedRevision: snapshot.revision + 1, evidence: JSON.stringify(event) };
    },
    makeBookkeeping: ({ source, pending, revision, evidence }) => ({ actorId, source,
      sourceRevision: pending.request.sourceRevision, attemptId: source + ':' + revision, expectedRevision: revision, evidence }),
  };
  const storage = new Map(), mobWorld = arena();
  const session = await openCanonicalLiveMobSession({ world: mobWorld, seed: 179,
    storage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    resident: () => true, biomeAt: () => 'cave', skyAt: () => .4, caveAt: () => true,
    playerAt: () => [-1.3, -34, .5], onPlayerDamage: event => effects.push(event),
  }, authority);
  try {
    sourceId = session.engine.spawn('goblin', [-2.5, -34, .5]);
    assert.ok(sourceId);
    for (let tick = 0; tick < 120 && !resumeDamage; tick++) {
      session.advance(FIXED_STEP);
      await new Promise(resolve => setImmediate(resolve));
    }
    assert.equal(typeof resumeDamage, 'function');
    assert.equal(run('read').revision, 1);
    assert.equal(session.status().health, 100);
    assert.deepEqual(effects, []);
    resumeDamage();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(effects, [{ health: 93, amount: 7, down: false }]);
    assert.equal(session.status().health, 93);
    assert.equal(run('read').revision, 3);
    const state = JSON.parse(run('read').state);
    assert.equal(state.healthPending, null);
    assert.equal(state.health.healthRevision, 'health:2');
    assert.equal(storage.size, 0);
  } finally {
    lease = false;
    session.dispose();
  }
});

test('treatment rechecks the visit and keeps the remaining damage cooldown', () => {
  const scope = { worldId: 'world:-743', profileId: 'fixture:mob-health', generation: 'g1' };
  const actorId = 'civ-builder', source = 'civ:avalanche-hospital-aid';
  const health = { health: 93, healthMax: 100, healthRevision: 'health:8', lastActiveMs: 750, cooldownUntilMs: 1450 };
  const state = { settlement: 'hospital', health, healthPending: null };
  const ward = { point: [2811, 13, 3445], sourceRevision: '4' };
  let observation = ward;
  const { plan } = createPlayerTreatment({ scope, actorId, source, observe: () => observation,
    isPresent: current => current.settlement === 'hospital' });
  const request = { actorId, source, sourceRevision: health.healthRevision,
    attemptId: '10', expectedRevision: 9, evidence: JSON.stringify(ward) };
  const result = plan(request, JSON.stringify(state));
  assert.deepEqual(JSON.parse(result.state).health, { ...health, health: 100, healthRevision: 'health:10' });
  assert.equal(plan(request, JSON.stringify({ ...state, healthPending: {} })), null);
  assert.equal(plan(request, JSON.stringify({ ...state, settlement: 'other' })), null);
  assert.equal(plan(request, result.state), null);
  observation = { ...ward, sourceRevision: '5' };
  assert.equal(plan(request, JSON.stringify(state)), null);
});

test('approved nearby doors are requested through a capability gate without mining', () => {
  const world = arena();
  assert.ok(world.placePack2(0, -34, 0, 67, { rotation: 0, open: false }));
  world.set(1, -34, 0, BLOCK.STONE);
  const original = JSON.stringify(world.base.save());
  const door = { id: 'demo-door', kind: 'door', position: [.5, -34, .5] };
  const query = createWorldQuery(world, { resident: () => true,
    observe: () => ({ ...clear(), objects: [door, { ...door, id: 'wall', kind: 'mine' }] }) });
  const engine = new MobEngine(query);
  const goblin = engine.spawn('goblin', [.5, -34, -.5]);
  const deer = engine.spawn('deer', [.5, -34, -1.5]);
  const access = new ObjectAccess(query, (id, action) =>
    id === 'demo-door' && action === 'open' &&
    world.updatePack2State(0, -34, 0, { rotation: 0, open: true }));
  assert.equal(access.request(engine.get(goblin), 'wall'), false);
  assert.equal(access.request(engine.get(goblin), 'forged'), false);
  assert.equal(access.request(engine.get(deer), 'demo-door'), false);
  assert.equal(access.request(engine.get(goblin), 'demo-door'), true);
  assert.equal(world.getPack2State(0, -34, 0).open, true);
  assert.equal(JSON.stringify(world.base.save()), original);
});
