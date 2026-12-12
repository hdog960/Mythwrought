import test from 'node:test';
import assert from 'node:assert/strict';
import { saveFingerprint } from '../../src/persistence.mjs';
import { MobEngine, FIXED_STEP } from '../../src/mobs/engine.mjs';
import { BehaviorController } from '../../src/mobs/behavior.mjs';
import { MobCombat, DemoTarget } from '../../src/mobs/combat.mjs';
import { CompanionManager } from '../../src/mobs/companion.mjs';
import { AnimalInteractions } from '../../src/mobs/animal-interactions.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { serializeRoster, restoreRoster } from '../../src/mobs/roster-persistence.mjs';
import { createMobHostView } from '../../src/mobs/host-view.mjs';
import { arena } from './fixture.mjs';

function runtime(resident=()=>true) {
  const base = arena({floor:-3});
  const query = createWorldQuery(base,{
    resident, observe:()=>({biome:'meadow',light:.65,hazard:false})
  });
  const engine = new MobEngine(query,42);
  const control = new BehaviorController(engine,query);
  const combat = new MobCombat(engine,query,control);
  const companions = new CompanionManager(engine,query,combat);
  const animals = new AnimalInteractions(engine,query);
  return {base,query,engine,companions,animals};
}
const owner = new DemoTarget([-.5,-2,.5]);

test('a versioned mob snapshot restores identities, companions and tames without writing world saves',()=>{
  const first=runtime();
  const earlier=JSON.stringify(first.base.base.save());
  const glow=first.engine.spawn('glownewt',[.5,-2,.5]);
  const horse=first.engine.spawn('horse',[-.5,-2,1.5]);
  const voidmoth=first.engine.spawn('voidmoth',[2.5,-2,2.5],{dormant:true});
  assert.ok(first.companions.befriend(glow,owner));
  assert.ok(first.companions.command(glow,owner,'stay'));
  assert.ok(first.companions.hurt(glow,60));
  assert.ok(first.animals.tame(horse,owner));
  const wrongScope={worldId:'world:42',profileId:'legacy-world',generation:'normal',actorId:'someone-else'};
  assert.equal(first.animals.command(horse,owner,'stay',wrongScope),false);
  assert.equal(first.animals.isStaying(horse),false);
  for(let i=0;i<38;i++) first.companions.advance(FIXED_STEP);
  const blob=serializeRoster(first);
  const resumed=restoreRoster(blob,first.query);
  assert.equal(resumed.engine.get(glow).state,'downed');
  assert.equal(resumed.engine.get(voidmoth).state,'dormant');
  assert.deepEqual(resumed.companions.slots(),first.companions.slots());
  assert.ok(resumed.animals.isTamed(horse,owner));
  assert.deepEqual(serializeRoster(resumed),blob);
  assert.ok(resumed.companions.rescue(glow,owner));
  assert.notEqual(resumed.engine.spawn('deer',[4,-2,2]),glow);
  assert.equal(JSON.stringify(first.base.base.save()),earlier);
});

test('bad version, damaged bytes and duplicate identities are rejected atomically',()=>{
  const fixture=runtime();
  fixture.engine.spawn('deer',[.5,-2,.5]);
  const bytes=serializeRoster(fixture);
  const original=JSON.parse(bytes);
  assert.throws(()=>restoreRoster(bytes.replace('deer','wolf'),fixture.query),/checksum/);
  assert.throws(()=>restoreRoster(JSON.stringify({...original,schema:99}),fixture.query),/schema/);
  const payload=JSON.parse(original.payload);
  payload.engine.entities[0].scaledJuvenile=true;
  const forged=JSON.stringify(payload);
  assert.throws(()=>restoreRoster(JSON.stringify({...original,payload:forged,checksum:saveFingerprint(forged)}),
    fixture.query),/juvenile body profile/);
  delete payload.engine.entities[0].scaledJuvenile;
  payload.engine.entities.push({...payload.engine.entities[0]});
  const text=JSON.stringify(payload);
  assert.throws(()=>restoreRoster(JSON.stringify({schema:1,payload:text,checksum:saveFingerprint(text)}),fixture.query),/identity/);
  assert.equal(fixture.engine.counts().total,1);
});

test('restored bodies stay dormant when their chunk is not currently resident',()=>{
  const fixture=runtime();
  const id=fixture.engine.spawn('deer',[.5,-2,.5]);
  const unavailable=runtime(()=>false);
  const resumed=restoreRoster(serializeRoster(fixture),unavailable.query);
  assert.equal(resumed.engine.get(id).state,'dormant');
  assert.equal(resumed.engine.transition(id,'idle'),false);
});

test('a breeding cooldown survives the original roster save and keeps its remaining time',()=>{
  const first=runtime();
  const cow=first.engine.spawn('cow',[.5,-2,.5]);
  const mate=first.engine.spawn('cow',[1.6,-2,.5]);
  const child=first.animals.breed(cow,mate);
  assert.ok(child);
  const legacyJuvenileBytes=serializeRoster(first);
  const legacyJuvenile=restoreRoster(legacyJuvenileBytes,first.query);
  assert.deepEqual(legacyJuvenile.engine.get(child).species.body,first.engine.get(cow).species.body);
  assert.equal(serializeRoster(legacyJuvenile),legacyJuvenileBytes);
  assert.equal(first.engine.transition(child,'removed'),true);
  for(let i=0;i<10;i++)first.animals.advance(.2);
  const raw=serializeRoster(first);
  const restored=restoreRoster(raw,first.query);
  assert.deepEqual(restored.animals.breedingCheckpoint(),[[cow,16000],[mate,16000]]);
  assert.equal(serializeRoster(restored),raw);
  assert.equal(restored.animals.breed(cow,mate),null);
  for(let i=0;i<79;i++)restored.animals.advance(.2);
  assert.equal(restored.animals.breed(cow,mate),null);
  restored.animals.advance(.2);
  assert.equal(Object.hasOwn(JSON.parse(JSON.parse(serializeRoster(restored)).payload),'breedingCooldowns'),false);
  assert.ok(restored.animals.breed(cow,mate));

  const original=JSON.parse(raw),state=JSON.parse(original.payload);
  for(const records of [[[cow,18001]],[[cow,1],[cow,1]],[[child,1000]],[[mate,0]]]){
    const payload=JSON.stringify({...state,breedingCooldowns:records});
    assert.throws(()=>restoreRoster(JSON.stringify({...original,payload,checksum:saveFingerprint(payload)}),first.query),/breeding cooldown/);
  }
});

test('future host view requires ready biome, sky and depth data and filters objects',()=>{
  const {base}=runtime();
  const loaded=()=>true;
  const point=[1,-2,1];
  const biomeAt=()=>({id:'forest',hazard:false});
  assert.equal(createMobHostView(base,{resident:loaded,biomeAt}).environment(point).hazard,true);
  const complete=createMobHostView(base,{
    resident:loaded,biomeAt,skyAt:()=>({light:.4,dayPhase:'dusk'}),
    caveAt:()=>({ready:true}),
    objectsAt:()=>[{id:'chest',kind:'container',position:point},{id:'door',kind:'door',position:point,permitted:true}]
  });
  assert.deepEqual(complete.environment(point).objects.map(object=>object.id),['door']);
  assert.equal(complete.environment(point).light,.4);
  assert.equal(complete.environment(point).hazard,false);
});

test('cared-for calves restore growth, wait for adult clearance and publish only a durable maturation',()=>{
  const {base,query,engine,companions}=runtime();
  const calf=engine.spawn('cow',[.5,-2,.5],{juvenile:true,scaledJuvenile:true});
  const animals=AnimalInteractions.fromCheckpoint(engine,query,[[calf,owner.id]]);
  const scope={worldId:'world:42',profileId:'legacy-world',generation:'normal',actorId:owner.id};
  const source=(_mob,command)=>command==='graze'?'grass:0/-3/0':'water:1/-3/0';
  assert.equal(animals.care(calf,owner,'graze',scope,source,()=>true),'saved');
  for(let i=0;i<15;i++){
    animals.advance(.2);
    animals.advanceOwnedGrowth(.2,owner,()=>true);
  }
  assert.equal(animals.careState(calf).growth,0);
  assert.equal(animals.care(calf,owner,'drink',scope,source,()=>true),'saved');
  for(let i=0;i<150;i++){
    animals.advance(.2);
    animals.advanceOwnedGrowth(.2,owner,()=>true);
  }
  const halfway=serializeRoster({engine,animals,companions});
  const resumed=restoreRoster(halfway,query);
  assert.equal(resumed.animals.careState(calf).growth,30000);
  const priorBody=resumed.engine.get(calf).species.body;
  assert.ok(base.set(0,-1,0,3));
  const tick=(frames,save)=>{
    for(let i=0;i<frames;i++){
      resumed.animals.advance(.2);
      resumed.animals.advanceOwnedGrowth(.2,owner,save);
    }
  };
  tick(155,()=>assert.fail('Adult cannot fit under the roof'));
  assert.equal(resumed.engine.get(calf).scaledJuvenile,true);
  assert.equal(resumed.animals.careState(calf).growth,60000);
  assert.ok(base.set(0,-1,0,0));
  let writes=0;
  tick(5,()=>{writes++;return false;});
  assert.equal(writes,1);
  assert.equal(resumed.engine.get(calf).scaledJuvenile,true);
  assert.equal(resumed.animals.careState(calf).growth,60000);
  let matureSave;
  tick(5,()=>{matureSave=serializeRoster(resumed);return true;});
  const mature=restoreRoster(matureSave,query);
  assert.equal(mature.engine.get(calf).juvenile,false);
  assert.ok(mature.engine.get(calf).species.body.height>priorBody.height);
  assert.equal(mature.animals.isTamed(calf,owner),true);
  assert.equal(mature.animals.careState(calf).growth,0);
  assert.equal(serializeRoster(mature),matureSave);
});

test('owned-pair gestation reserves both parents and cold-recovers exactly one birth',()=>{
  const first=runtime();
  const cow=first.engine.spawn('cow',[.5,-2,.5]);
  const mate=first.engine.spawn('cow',[.5,-2,1.5]);
  assert.ok(first.animals.tame(cow,owner));
  assert.ok(first.animals.tame(mate,owner));
  const scope={worldId:'world:42',profileId:'legacy-world',generation:'normal',actorId:owner.id};
  const source=(_mob,command)=>command==='graze'?'grass:0/-3/0':'water:1/-3/0';
  assert.equal(first.animals.startGestation(cow,mate,owner,()=>true),'care-needed');
  for(const id of [cow,mate])for(const command of ['graze','drink'])
    assert.equal(first.animals.care(id,owner,command,scope,source,()=>true),'saved');
  assert.equal(first.animals.startGestation(cow,mate,owner,()=>false),'save-failed');
  assert.deepEqual(first.animals.gestationCheckpoint(),[]);
  assert.equal(first.animals.startGestation(cow,mate,owner,()=>true),'reserved');
  assert.equal(first.animals.startGestation(mate,cow,owner,()=>true),'ineligible');
  assert.equal(first.animals.releaseReady(cow,owner),false);
  assert.equal(first.animals.breed(mate,cow),null);
  function tick(fixture,frames,persist){
    let child=null;
    for(let i=0;i<frames;i++){
      fixture.animals.advance(.2);
      child=fixture.animals.advanceGestation(.2,owner,persist)??child;
    }
    return child;
  }
  assert.equal(tick(first,225,()=>assert.fail('Birth came too early')),null);
  const halfway=serializeRoster(first);
  const reopened=restoreRoster(halfway,first.query);
  assert.deepEqual(reopened.animals.gestationCheckpoint(),[[cow,mate,45000]]);
  assert.equal(serializeRoster(reopened),halfway);
  assert.equal(tick(reopened,225,()=>false),null);
  assert.deepEqual(reopened.animals.gestationCheckpoint(),[[cow,mate,0]]);
  assert.equal(reopened.engine.counts().total,2);
  let completed;
  const child=tick(reopened,5,()=>{completed=serializeRoster(reopened);return true;});
  assert.ok(child);
  const recovered=restoreRoster(completed,first.query);
  assert.equal(recovered.engine.counts().total,3);
  assert.equal(recovered.animals.isTamed(child,owner),true);
  assert.equal(recovered.engine.get(child).scaledJuvenile,true);
  assert.deepEqual(recovered.animals.gestationCheckpoint(),[]);
  assert.equal(tick(recovered,10,()=>assert.fail('Birth repeated')),null);
});

test('a blocked calf does not monopolize the owned growth retry',()=>{
  const fixture=runtime();
  const {base,query,engine}=fixture;
  const blocked=engine.spawn('cow',[.5,-2,.5],{juvenile:true,scaledJuvenile:true});
  const clear=engine.spawn('cow',[2.5,-2,.5],{juvenile:true,scaledJuvenile:true});
  assert.ok(blocked&&clear);
  assert.ok(base.set(0,-1,0,3));
  fixture.animals=AnimalInteractions.fromCheckpoint(engine,query,[[blocked,owner.id],[clear,owner.id]],[],[],
    [[blocked,120000,120000,59800],[clear,120000,120000,59800]]);
  let saved;
  let writes=0;
  for(let i=0;i<6;i++){
    fixture.animals.advance(.2);
    fixture.animals.advanceOwnedGrowth(.2,owner,()=>{writes++;saved=serializeRoster(fixture);return true;});
  }
  assert.equal(writes,1);
  const reopened=restoreRoster(saved,query);
  assert.equal(reopened.engine.get(blocked).scaledJuvenile,true);
  assert.equal(reopened.animals.careState(blocked).growth,60000);
  assert.equal(reopened.engine.get(clear).juvenile,false);
  assert.equal(reopened.animals.isTamed(clear,owner),true);
});

test('a durable birth saves elapsed gestation for all eligible pairs in the same tick',()=>{
  const fixture=runtime();
  const {query,engine}=fixture;
  const cow=engine.spawn('cow',[.5,-2,.5]);
  const cowMate=engine.spawn('cow',[.5,-2,1.5]);
  const horse=engine.spawn('horse',[-1.5,-2,.5]);
  const horseMate=engine.spawn('horse',[-1.5,-2,-.5]);
  assert.ok(cow&&cowMate&&horse&&horseMate);
  fixture.animals=AnimalInteractions.fromCheckpoint(engine,query,
    [cow,cowMate,horse,horseMate].map(id=>[id,owner.id]),[],[],[],[[cow,cowMate,200],[horse,horseMate,1000]]);
  fixture.animals.advance(.2);
  let saved;
  const child=fixture.animals.advanceGestation(.2,owner,()=>{saved=serializeRoster(fixture);return true;});
  assert.ok(child);
  const reopened=restoreRoster(saved,query);
  assert.deepEqual(reopened.animals.gestationCheckpoint(),[[horse,horseMate,800]]);
  assert.equal(reopened.animals.isTamed(child,owner),true);
  assert.equal(serializeRoster(reopened),saved);
});
