import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {villageBakeries} from '../src/civilization/original-village-bakeries.mjs';
import {bakeryRouteWindow,screenNative} from '../tools/civilization/bakery-route-window.mjs';
import {confirmDuty,dutyMonitor} from '../tools/civilization/bakery-duty-watch.mjs';

const files=new URL('../docs/developer-checkpoints/evidence/2026-12-26/business-three-bakery-verified/honeygrain/',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name+'.json',files)));
const native=read('native-report'), archive=read('report');
const row=villageBakeries.find(r=>r.key==='honeygrain');
const {canonicalId,sourceVersion,intents,publicShift}=row;
const plot={canonicalId,sourceVersion,origin:[-396,8,1115],turns:0};

test('Honeygrain B oven is three chunks away on both required tiles',()=>{
  const b=bakeryRouteWindow(plot);
  assert.equal(b.decision,'fresh-candidate-required');
  assert.deepEqual(b.home,[-340.5,10,1155.5]);
  assert.equal(b.homeKey,'-22,72');
  assert.deepEqual(b.seats.map(s=>[s.key,s.missing]),[['-25,71',['-22,72']],['-25,71',['-22,72']]]);
  assert.equal(b.installedProof,false);
});
test('all 16 Honeygrain X residues including negative floor boundaries',()=>{
  const keep=[];
  for(let i=0;i<16;i++){
    const b=bakeryRouteWindow({...plot,origin:[-400+i,8,1115]});
    if(b.decision==='requires-live-check')keep.push(i);
  }
  assert.deepEqual(keep,[6,7,8]);
});
test('archived A fits the outer ring at both stops and still needs live activation',()=>{
  const check=screenNative(native);
  assert.equal(check.decision,'requires-live-check');
  assert.equal(check.installedProof,false);
  assert.deepEqual(check.seats.map(s=>s.missing),[[],[]]);
  assert.equal(check.homeKey,'-266,-18');
  assert.equal(check.keys.length,4);
  assert.deepEqual(check.home,archive.route[0]);
  assert.equal(archive.firstShift.actor.grounded,true);
});
test('a source mismatch, shifted home, missing route or different scope never clears preflight',()=>{
  assert.throws(()=>bakeryRouteWindow({...plot,sourceVersion:'0'.repeat(64)}));
  assert.throws(()=>bakeryRouteWindow({...plot,turns:1}));
  for(const alter of [p=>p.interiors.nativeWorkday.route[0][0]++,p=>delete p.interiors.nativeWorkday,p=>p.publicApproachCourse.scope.seed++]){
    const n=structuredClone(native);alter(n.results[0].accepted);assert.throws(()=>screenNative(n));
  }
});
test('unchanged SlateWatch gives 15 s to an absent or distant registration and cannot credit it',()=>{
  const scope={seed:27051,site:'civ:surface-v1:27051:-1:1'},id=scope.site+':honeygrain:baker';
  const opts={scope,id,phase:'first-shift',tile:[-386,10,1136],cycle:1,intents,publicShift,
    route:row.route.map(p=>p.map((v,i)=>v+plot.origin[i]+(i===1?0:.5)))};
  for(const variant of [{},{actor:null},{distant:{position:opts.route[0]}}]){
    const s={customer:{x:-385.430107,feet:10.0015356,z:1136.5,seed:27051,onGround:true,creative:false},
      health:100,lease:true,tradeAvailable:false,worker:{id,registrationRevision:1,placementRevision:1,
        intent:intents.travel[0],completedCycles:0,...variant}};
    const watch=dutyMonitor(opts);
    assert.equal(watch(s,0).done,undefined);
    assert.equal(watch(s,14999).reason,undefined);
    assert.equal(watch(s,15000).reason,'worker-unavailable');
  }
});

// Exercise the browser callback with read-only control inputs. Never click or write proof.
test('the existing pre-confirmation read refuses missing or pending mesh, replacement, absent actor, closed counter and damage',async t=>{
  const {scope,route,counter:tile,workerId:id,firstShift:w}=archive;
  const options={scope,route,tile,id,phase:'paid-confirmation',cycle:w.completedCycles,actorId:w.actor.id,intents,publicShift};
  const {keys}=screenNative(native);
  let worker=w,available=true,health=100,chunks=keys,pending=[],calls=0;
  const game={m5ObservedPose:()=>archive.customerWalk.arrived,ordinaryVillageWorkday:()=>worker,
    ordinaryVillageAcceptance:()=>({tradeAvailable:available}),ordinarySettlementStatus:()=>({saveLease:true}),
    snapshot:()=>({chunks,pending})};
  const prior=[globalThis.window,globalThis.document];
  t.after(()=>{[globalThis.window,globalThis.document]=prior;});
  globalThis.window={__mythwroughtTest:game};globalThis.document={querySelector:()=>null};
  const check=()=>confirmDuty({evaluate:async(f,args)=>{calls++;return f({read:()=>({health})},args);}},options,keys);
  const blocked=reason=>assert.rejects(check(),e=>e.dutyRefusal?.reason===reason&&e.dutyRefusal.reusable===false);
  await check();
  chunks=keys.slice(1);await blocked('route-not-resident');
  chunks=keys;pending=[keys[1]];await blocked('route-not-resident');
  pending=[];worker={...w,actor:undefined};await blocked('counter-not-staffed');
  worker={...w,actor:{...w.actor,id:'other'}};await blocked('worker-replaced');
  worker=w;available=false;await blocked('counter-not-staffed');
  health=0;await blocked('player-down');
  assert.equal(calls,7);
});
