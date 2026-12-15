import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gameplayTransition } from '../src/age-of-integration/gameplay-transactions.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, collides } from '../src/voxel.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { createAetherwildsCrossingOwner } from '../src/world-ascension/aetherwilds-crossing-owner.mjs';
import { createAetherwildsHealthHost, validAetherwildsHealth } from '../src/world-ascension/aetherwilds-health-owner.mjs';
import { aetherwildsRodPair } from '../src/world-ascension/aetherwilds-rod.mjs';
import {runInNewContext} from 'node:vm';
import {watchGatewayColdNotice} from './helpers/aetherwilds-cold-notice.mjs';

test('the original pair can recover a return interrupted by canonical health', async () => {
  const evidence = name => readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-04/' + name + '.json', import.meta.url));
  const bytes = evidence('v257-seed19-expedition-crossing-browser');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '3c1fc85c3d14003755cde080df2cc502bc42a89309781e5661084eb7306e6ef9');
  const fixture = JSON.parse(bytes);
  const { canonical } = fixture, prior = JSON.parse(canonical.state);
  const seed = 19, [worldId, profileId, generator] = JSON.parse(canonical.scope);
  const scope = { worldId, profileId, generation: generator };
  const actorId = canonical.receipts.at(-1).request.actorId;
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const main = new Pack2LiveWorld(base), wilds = createAetherwildsArrival(seed, { generator });
  const terrainBefore = JSON.stringify(main.save());
  assert.equal(base.aetherwildsGatewaySite.id, fixture.site);
  const pair = aetherwildsRodPair(base.aetherwildsGatewaySite, wilds.arrival);
  assert.deepEqual(pair, prior.rodInstallation);
  const landing = { main: prior.crossing.player, [pair.b.dimension]: prior.firstPair.arrival };
  for (const rod of [pair.a, pair.b]) {
    const terrain = rod.dimension === 'main' ? main : wilds.world;
    const { x, y, z } = landing[rod.dimension];
    assert.equal(terrain.get(rod.x, rod.y, rod.z), BLOCK.AIR);
    assert.notEqual(terrain.get(rod.x, rod.y - 1, rod.z), BLOCK.AIR);
    assert.equal(collides(terrain, x + .5, y, z + .5), false);
    assert.equal(collides(terrain, x + .5, y - .05, z + .5), true);
  }
  const healthBytes = evidence('aetherwilds-canonical-health-browser');
  assert.equal(createHash('sha256').update(healthBytes).digest('hex'), 'bc56c855544f8bcba10a977401a9a6d92c6a22ba61df7f4a032f969662e05212');
  const { firstDamage } = JSON.parse(healthBytes);
  const { amount, source } = JSON.parse(firstDamage.request.evidence);
  const event = { type: 'damage', amount, source, target: 'player' };
  let pose = landing.main, raw = JSON.stringify(canonical), observedDamage, staleFinish;
  const mountCrossing = () => createAetherwildsCrossingOwner({ pair, actorId, readPose: () => pose,
    observe: rod => ({ loaded: true, rod: true, safe: true, landing: landing[rod.dimension] }) });
  let crossing = mountCrossing();
  const host = { scope, canInitialize: () => false,
    readContext: () => ({ ...scope, actorId, active: true, writable: true, mode: 'survival' }),
    validateState(value) {
      const state = JSON.parse(value);
      return crossing.validate(state.crossing) && validAetherwildsHealth(state);
    },
    plan: (request, value) => crossing.plan(request, JSON.parse(value)),
    commitGuard: (before, _after, request) => crossing.verifiesPrior(before, request) &&
      Boolean(crossing.plan(request, JSON.parse(JSON.parse(before).state))),
  };
  const health = createAetherwildsHealthHost(host, { actorId, legacyHealth: () => 100,
    authorizeDamage: candidate => candidate === event, candidateRespawn: () => false, now: () => 2689 });
  function run(kind, request) {
    const transition = gameplayTransition(raw, { kind, request }, health.host);
    if (Object.hasOwn(transition, 'next')) raw = transition.next;
    return transition.result;
  }
  const owner = { read: async () => run('read'), snapshot: async () => run('snapshot'),
    async commit(request) {
      if (request.source === 'aetherwilds:crossing-settled' && pose.dimension === pair.b.dimension && !observedDamage) {
        observedDamage = await authority.settleDamage(event);
        staleFinish = run('commit', request);
        return staleFinish;
      }
      return run('commit', request);
    },
    recover: async request => run('recover', request),
  };
  const authority = await health.bind(owner);
  const outbound = await crossing.use(owner);
  assert.equal(outbound.ok, true);
  pose = JSON.parse(outbound.receipt.outcome).destination;
  assert.deepEqual(pose, landing[pair.b.dimension]);
  const interrupted = await crossing.use(owner);
  assert.deepEqual(interrupted, staleFinish);
  assert.equal(interrupted.reason, 'stale-revision');
  assert.equal(observedDamage.status, 'committed');
  const pending = JSON.parse(run('read').state).crossing;
  assert.equal(pending.pending.id, 'crossing:21');
  assert.deepEqual(pending.player, pose);

  crossing = mountCrossing();
  const interruptedBytes = raw;
  const late = await owner.commit({ actorId, source: 'aetherwilds:crossing-settled',
    expectedRevision: run('read').revision, sourceRevision: 'pair:' + pair.id,
    attemptId: pending.pending.id, evidence: JSON.stringify(pending.pending) });
  assert.equal(late.reason, 'owner-denied');
  assert.equal(raw, interruptedBytes);
  const missingProof = JSON.parse(interruptedBytes);
  missingProof.receipts[pending.pending.revision].outcome = '{}';
  raw = JSON.stringify(missingProof);
  const unsupported = raw;
  assert.equal((await crossing.recover(owner)).reason, 'commit-guard-denied');
  assert.equal(raw, unsupported);
  raw = interruptedBytes;
  const recovered = await crossing.recover(owner);
  assert.equal(recovered.ok, true, JSON.stringify(recovered));
  assert.deepEqual(JSON.parse(recovered.state).crossing, { ...pending, pending: null });
  const cancelled = raw;
  assert.equal((await crossing.recover(owner)).state, recovered.state);
  assert.equal(raw, cancelled);
  const returned = await crossing.use(owner);
  assert.equal(returned.ok, true);
  assert.deepEqual(JSON.parse(returned.receipt.outcome).destination, landing.main);
  const final = JSON.parse(raw), state = JSON.parse(final.state);
  assert.deepEqual(final.receipts.slice(0, 19), canonical.receipts);
  assert.deepEqual(final.receipts.slice(19).map(row => row.request.source), [
    'aetherwilds:crossing-reserved', 'aetherwilds:crossing-settled', 'aetherwilds:crossing-reserved',
    'aetherwilds:initialize-health', 'health:reserve', 'health:event', 'health:clear',
    'aetherwilds:crossing-cancelled', 'aetherwilds:crossing-reserved', 'aetherwilds:crossing-settled',
  ]);
  assert.deepEqual(state.crossing, { player: landing.main, pending: null, lastCrossingId: 'crossing:27' });
  assert.equal(state.health.health, 100 - event.amount);
  assert.deepEqual(state.inventory, prior.inventory);
  assert.equal(JSON.stringify(main.save()), terrainBefore);
  const completedBytes = raw;
  crossing = mountCrossing();
  assert.deepEqual(JSON.parse((await crossing.recover(owner)).state).crossing, state.crossing);
  assert.equal(raw, completedBytes);
  authority.retire();
});

test('cold gateway observer records the exact recovery announcement before a competing cave notice',()=>{
  const document={},window={};
  const recovery='Recovered the gateway crossing', cave='Natural cave passage discovered ? explore carefully';
  const status={id:'status',textContent:cave};
  let deliver, disconnected=false;
  class Observer {
    constructor(callback){deliver=callback;}
    observe(node,options){
      assert.equal(node,document);
      assert.equal(options.childList,true);
      assert.equal(options.subtree,true);
    }
    disconnect(){disconnected=true;}
  }
  runInNewContext('('+watchGatewayColdNotice.toString()+')('+JSON.stringify(recovery)+')',
    {window,document,MutationObserver:Observer});
  deliver([{target:{id:'unrelated'},addedNodes:[{textContent:recovery}]},{target:status,addedNodes:[{textContent:cave}]}]);
  assert.equal(window.aetherwildsColdNotice,null);
  assert.equal(disconnected,false);
  deliver([{target:status,addedNodes:[{textContent:recovery}]},{target:status,addedNodes:[{textContent:cave}]}]);
  assert.equal(window.aetherwildsColdNotice,recovery);
  assert.equal(status.textContent,cave);
  assert.equal(disconnected,true);
});
