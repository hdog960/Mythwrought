// Stock worker component only. No browser, paid actions, installed proof or edited saves.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
const load=p=>import(pathToFileURL(resolve(p+'.mjs')));
const {villageBakeries}=await load('src/civilization/original-village-bakeries');
const {ELDERWOOD_WORKERS}=await load('src/world-ascension/aetherwilds-workplace-actors');
const {createCitizenWorkday}=await load('src/civilization/workplace-citizen');
const {createLiveMobSession}=await load('src/mobs/live-game');
const {chunkWindow}=await load('src/voxel');
const {sectionChunkRadius,sectionWindow}=await load('src/depth');
const {runtimeMeshKey}=await load('src/world-height');
const {planHeightStream}=await load('src/world-height-stream');
const {arena}=await load('tests/mobs/fixture');
const {dutyMonitor}=await load('tools/civilization/bakery-duty-watch');
const row=villageBakeries.find(x=>x.key==='honeygrain');
const archive=JSON.parse(readFileSync('docs/developer-checkpoints/evidence/2026-12-26/business-three-bakery-verified/honeygrain/report.json'));
function fixture(scope,route,tile,[x,feet,z]){
  const {seed}=scope, id=scope.site+':honeygrain:baker';
  const customer={x,feet,z,onGround:true,creative:false,seed};
  const world=arena({seed,floor:tile[1]-1,bounds:[tile[0]-3,tile[0]+49,tile[2]-9,tile[2]+23]});
  const sections=sectionWindow(feet,false);
  const legacy=sections.flatMap(s=>chunkWindow(x,z,sectionChunkRadius(s,sections[0])).map(c=>({...c,section:s})));
  const keys=new Set(planHeightStream(world,customer,legacy,[]).map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
  const resident=(cx,cz,s)=>keys.has(runtimeMeshKey(cx,cz,s));
  const home=route[0],shifts=[route.slice(1),route.slice(0,-1).reverse()];
  const species={...ELDERWOOD_WORKERS.find(w=>w.id===row.appearance).species,id};
  const worker={id,species,home,isCurrent:()=>true,registrationRevision:1,placementRevision:1,ordinaryResidentClock:true,
    createWorkday:()=>createCitizenWorkday(shifts,home,row.intents,null,0),readCompletedCycles:()=>0};
  const session=createLiveMobSession({world,seed,protectedCitizens:[worker],resident,playerAt:()=>[x,feet,z],
    storage:{getItem:()=>null,setItem(){throw Error('unexpected write');}},biomeAt:()=>null,skyAt:()=>null,caveAt:()=>({underground:false})});
  const check=dutyMonitor({scope,id,route,tile,phase:'first-shift',intents:row.intents,publicShift:0,cycle:1});
  return {session,check,read:()=>({customer,health:session.status().health,worker:session.citizenStatus(id),
    lease:true,tradeAvailable:false}),output:{seed,tile,home,groundWindow:keys.size,actorSamples:0,samples:0}};
}
const origin=[-396,8,1115],at=p=>p.map((v,i)=>v+origin[i]);
const B=fixture({seed:27051,site:'civ:surface-v1:27051:-1:1'},row.route.map(p=>at(p).map((v,i)=>v+(i===1?0:.5))),
  at(row.publicCell),[-385.430107,10.0015356,1136.5]);
const a=archive.customerWalk.arrived,A=fixture(archive.scope,archive.route,archive.counter,[a.x,a.feet,a.z]);
try{
  const start=performance.now();
  let last=start,next=0,refusal;
  while(performance.now()-start<18000&&!refusal){
    await delay(16);
    const now=performance.now(),ms=Math.round(now-start);
    for(const f of [A,B]){
      f.session.advance(Math.min(.035,(now-last)/1000));
      if(ms<next)continue;
      const s=f.read(),w=s.worker,out=f.output;
      assert(w&&w.intent===row.intents.travel[0]&&w.completedCycles===0);
      assert.equal(s.health,100);
      out.samples++;
      if(w.actor)out.actorSamples++;
      const result=f.check(s,ms);
      assert(!result.done);
      out.first??={ms,w};out.last={ms,w};
      if(f===A){assert(w.actor?.grounded);assert(!result.reason);}
      else{assert(!w.actor);if(result.reason)refusal=result;}
    }
    if(ms>=next)next=ms+100;
    last=now;
  }
  assert.equal(refusal?.reason,'worker-unavailable');
  assert.notDeepEqual(A.output.first.w.actor.position,A.output.last.w.actor.position);
  console.log(JSON.stringify({kind:'Two flat collision fixtures. Stock streamer plan, live sessions and SlateWatch. Customer, registration, lease and zero-cycle counter are fixture inputs. No trade or proof.',B:B.output,refusal,A:A.output},null,2));
}finally{A.session.dispose();B.session.dispose();}
