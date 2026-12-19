import assert from 'node:assert/strict';
import test from 'node:test';
import { createForgottenDepthsTraps } from '../src/age-of-integration/forgotten-depths-traps.mjs';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { createWorldHealthHost, validWorldHealth } from '../src/age-of-integration/world-health-owner.mjs';
import { review as temperateTown } from '../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../src/environment-ground.mjs';
import { mountClosedV41Entrance } from '../src/forgotten-depths/closed-v41-entrance.mjs';
import { trapCatalog } from '../src/forgotten-depths/traps.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';

test('signed dungeon traps accept one native health effect per original cycle', () => {
  const seed = 180;
  const base = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const mounted = mountClosedV41Entrance(base, { getItem: () => null });
  const { geometry, furnishing } = mounted.forgottenDepthsLayout;
  const expectedDamage = new Map([
    ['freezing-vent', 5], ['electric-arc', 6], ['magical-pulse', 8], ['flame-vent', 7], ['falling-rubble', 9],
  ]);
  const catalog = trapCatalog(geometry, furnishing);
  assert.deepEqual(new Set(catalog.map(site => site.family)), new Set(expectedDamage.keys()));

  for (const site of catalog) {
    const room = geometry.rooms.find(room => room.id === site.roomId);
    const player = { x: room.x + .5, feet: room.y + 1, z: room.z + .5, onGround: true };
    let isResident = true, active = true, cover = null;
    const emitted = [];
    const traps = createForgottenDepthsTraps({
      world: { forgottenDepthsLayout: mounted.forgottenDepthsLayout,
        get: (x, y, z) => cover?.[0] === x && cover[1] === y && cover[2] === z ? 8 : mounted.get(x, y, z) },
      readPlayer: () => player, isCurrent: () => active, resident: () => isResident,
      notify: () => {}, deliverAlarm: () => false,
    });
    const discovered = { discovered: [site.roomId], disarmedTraps: [] };
    const apply = amount => { emitted.push(amount); return true; };

    if (site.family === 'electric-arc') {
      cover = site.path[0];
      for (let frame = 0; frame <= site.timing.warning + site.timing.active; frame++) {
        traps.step(discovered);
        assert.equal(traps.consumeDamage(apply), false);
      }
      cover = null;
      for (let frame = 0; frame < site.timing.cooldown; frame++) traps.step(discovered);
    } else traps.step(discovered);

    assert.equal(traps.status()?.phase, 'warning');
    assert.equal(traps.consumeDamage(apply), false);
    for (let frame = 0; frame < site.timing.warning + site.timing.active && !traps.status().exposure.length; frame++)
      traps.step(discovered);
    assert.ok(traps.status().exposure.length, site.id);
    isResident = false;
    assert.equal(traps.consumeDamage(apply), false);
    isResident = true;
    active = false;
    assert.equal(traps.consumeDamage(apply), false);
    active = true;
    assert.equal(traps.consumeDamage(() => false), false);
    assert.equal(traps.consumeDamage(apply), true);
    for (let frame = 0; frame < site.timing.active; frame++) {
      traps.step(discovered);
      assert.equal(traps.consumeDamage(apply), false);
    }
    assert.deepEqual(emitted, [expectedDamage.get(site.family)], site.id);
  }
});

async function verifyCanonicalTrapHealth({loseInitializationReply = false, loseRecoveryReply = false} = {}) {
  const { seed, generator } = temperateTown.scope;
  const base = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const world = mountClosedV41Entrance(base, { getItem: () => null });
  const { geometry, furnishing } = world.forgottenDepthsLayout;
  const spec = trapCatalog(geometry, furnishing).find(trap => trap.roomId === 'r2.11');
  assert.equal(spec.family, 'cursed-tiles');
  const room = geometry.rooms.find(row => row.id === spec.roomId);
  const pose = { x: room.x + .5, feet: room.y + 1, z: room.z + .5, onGround: true };
  const effects = [], actorId = 'ordinary-player';
  const scope = { worldId: 'world:' + seed, profileId: generator, generation: 'clinic-trap-test' };
  let raw, tick = 0, active = true;
  const lease = () => active;
  const traps = createForgottenDepthsTraps({ world, readPlayer: () => pose, resident: () => true,
    isCurrent: lease, notify: () => {}, deliverAlarm: () => false });
  const makeSession = () => createLiveMobSession({ world, seed,
    storage: { getItem: () => null }, resident: () => true, biomeAt: () => 'cave', skyAt: () => .4,
    caveAt: () => true, playerAt: () => [pose.x, pose.feet, pose.z], onPlayerDamage: effect => effects.push(effect) });
  let session = makeSession();
  const { host, bind } = createWorldHealthHost({ scope,
    readContext: () => ({ ...scope, actorId, mode: 'survival', active: lease(), writable: lease() }),
    canInitialize: lease, validateState: bytes => validWorldHealth(JSON.parse(bytes)),
    initialState: '{}', plan: () => null, commitGuard: () => false,
  }, { namespace: 'clinic-trap-test', actorId, legacyHealth: () => session.status().health,
    authorizeDamage: traps.authorizesDamage, candidateRespawn: () => false, now: () => tick * 17 });
  const run = (kind, request) => {
    const transition = gameplayTransition(raw, { kind, request }, host);
    if (Object.hasOwn(transition, 'next')) raw = transition.next;
    return transition.result;
  };
  const initializationRequests = [], recoveryRequests = [];
  const initializationSource = 'clinic-trap-test:initialize-health';
  const transactions = {
    read: async () => run('read'), snapshot: async () => run('snapshot'),
    async commit(request) {
      const result = run('commit', request);
      if (request.source === initializationSource) {
        initializationRequests.push(request);
        if (loseInitializationReply && initializationRequests.length === 1) {
          assert.ok(result.ok);
          throw Error('Lost initialization reply after commit');
        }
      }
      return result;
    },
    async recover(request) {
      if (request.source === initializationSource) {
        recoveryRequests.push(request);
        if (loseRecoveryReply && recoveryRequests.length === 1) throw Error('Recovery temporarily unavailable');
      }
      return run('recover', request);
    },
  };
  assert.ok(run('initialize').ok);
  const authority = await bind(transactions);
  assert.ok(session.useCanonicalHealth(authority));
  const observed = { discovered: [spec.roomId], disarmedTraps: [] };
  for (; tick < spec.timing.warning + spec.timing.active && !traps.status()?.exposure.length; tick++) traps.step(observed);
  assert.ok(traps.status()?.exposure.length);
  const copiedHit = { type: 'damage', target: 'player', source: 'dungeon-trap:trap:r2.11:1', amount: 6 };
  assert.equal(await session.settleDamage(copiedHit), null);
  assert.equal(run('read').revision, 0);
  if (loseRecoveryReply) {
    assert.equal(await traps.settleDamage(session.settleDamage), false);
    assert.equal(run('read').revision, 1);
    assert.equal(session.status().health, 100);
    assert.deepEqual(effects, []);
  }
  const first = traps.settleDamage(session.settleDamage);
  assert.equal(await traps.settleDamage(session.settleDamage), false);
  assert.equal(await first, true);
  assert.equal(initializationRequests.length, 1);
  assert.deepEqual(recoveryRequests, loseInitializationReply ? initializationRequests : []);
  assert.equal(await traps.settleDamage(session.settleDamage), false);
  assert.deepEqual(effects, [{ health: 94, amount: 6, down: false }]);
  assert.equal(session.status().health, 94);
  const ledger = JSON.parse(raw);
  assert.deepEqual(ledger.receipts.map(row => row.request.source),
    ['clinic-trap-test:initialize-health', 'health:reserve', 'health:event', 'health:clear']);
  assert.equal(JSON.parse(ledger.receipts[2].request.evidence).source, copiedHit.source);
  assert.equal(JSON.parse(ledger.state).healthPending, null);
  const saved = raw;
  authority.retire();
  session.dispose();
  session = makeSession();
  const reopened = await bind(transactions);
  assert.ok(session.useCanonicalHealth(reopened));
  assert.equal(session.status().health, 94);
  assert.equal(raw, saved);
  active = false;
  assert.equal(await session.settleDamage(copiedHit), null);
  reopened.retire();
  session.dispose();
}

test('the reviewed Temperate Town trap settles once through the attached canonical health owner',
  () => verifyCanonicalTrapHealth());

test('the same canonical trap hit survives a lost health initialization reply',
  () => verifyCanonicalTrapHealth({loseInitializationReply: true}));

test('the next eligible trap hit binds durable health after initialization and recovery replies are lost',
  () => verifyCanonicalTrapHealth({loseInitializationReply: true, loseRecoveryReply: true}));
