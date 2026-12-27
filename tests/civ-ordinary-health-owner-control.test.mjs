import assert from 'node:assert/strict';
import test from 'node:test';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createWorldHealthHost,validWorldHealth} from '../src/age-of-integration/world-health-owner.mjs';
import {createLiveMobSession} from '../src/mobs/live-game.mjs';

// Isolated stock-owner component control, not installed player/site evidence.
test('single real stock owner binds measured baseline and restores its durable non-full health',async()=>{
  const seed=27194,scope={worldId:'world:'+seed,profileId:'mythwrought-world-ascension-v120',generation:'ordinary-health-control'};
  const actorId='ordinary-player',namespace='ordinary-health-control';
  let active=true,raw;
  const world={seed,get:()=>0};
  const makeSession=()=>createLiveMobSession({world,seed,storage:{getItem:()=>null},resident:()=>true,biomeAt:()=> 'temperate',
    skyAt:()=>1,caveAt:()=>false,playerAt:()=>[.5,9,.5]});
  let session=makeSession();
  const hit=Object.freeze({type:'damage',target:'player',source:'isolated-stock-control',amount:7});
  const construct=()=>createWorldHealthHost({scope,
    readContext:()=>({...scope,actorId,mode:'survival',active,writable:active}),
    canInitialize:()=>active,validateState:bytes=>validWorldHealth(JSON.parse(bytes)),
    initialState:'{}',plan:()=>null,commitGuard:()=>false},
  {namespace,actorId,legacyHealth:()=>session.status().health,authorizeDamage:event=>event===hit,
    candidateRespawn:()=>false,now:()=>5000});
  const {host,bind}=construct();
  const run=(kind,request)=>{
    const transition=gameplayTransition(raw,{kind,request},host);
    if(Object.hasOwn(transition,'next'))raw=transition.next;
    return transition.result;
  };
  const transactions={read:async()=>run('read'),snapshot:async()=>run('snapshot'),
    commit:async request=>run('commit',request),recover:async request=>run('recover',request)};
  try{
    assert.ok(run('initialize').ok);
    assert.equal(session.status().health,100);
    assert.equal(session.status().healthAuthority,undefined);
    const owner=await bind(transactions);
    assert.ok(session.useCanonicalHealth(owner));
    assert.equal(session.status().healthAuthority,'canonical');
    assert.equal(session.status().health,100);
    // Stock owner is lazily durable. Merely binding does NOT initialize health.
    assert.equal(Object.hasOwn(JSON.parse(run('read').state),'health'),false);
    const duplicate=await bind(transactions);
    assert.equal(session.useCanonicalHealth(duplicate),false);
    duplicate.retire();
    assert.equal(await session.settleDamage({...hit}),null);
    assert.equal(run('read').revision,0);
    await session.settleDamage(hit);
    assert.equal(session.status().health,93);
    assert.equal(JSON.parse(run('read').state).health.health,93);
    const saved=raw;
    owner.retire();session.dispose();
    session=makeSession();
    assert.equal(session.status().health,100); // stock legacy spawn, not authority
    const reopened=await bind(transactions);
    assert.ok(session.useCanonicalHealth(reopened));
    assert.equal(session.status().healthAuthority,'canonical');
    assert.equal(session.status().health,93);
    assert.equal(raw,saved);
    active=false;
    assert.equal(await session.settleDamage(hit),null);
    assert.equal(raw,saved);
    reopened.retire();
  }finally{session.dispose();}
});
