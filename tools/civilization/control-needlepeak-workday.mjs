// Explicit, native-only control. No game, placement search, live storage, trade, or install.
import {planShiftAside,selected} from './workday-observer.mjs';
import {createMobHostView} from '../../src/mobs/host-view.mjs';
import {createM7MobCollisionReader} from '../../src/mobs/ecosystem-world-geometry.mjs';
import {MobEngine,FIXED_STEP} from '../../src/mobs/engine.mjs';
import {ELDERWOOD_WORKERS} from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import {createCitizenWorkday,routePosition} from '../../src/civilization/workplace-citizen.mjs';
import {runtimeMeshKey,physicalRegionAt,runtimeSectionForY} from '../../src/world-height.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareReviewedGeneralStore} from '../../src/civilization/original-general-store.mjs';
import {draftVillagePlacementStorage} from '../../src/civilization/placement-save-repair.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';

const root='docs/developer-checkpoints/evidence/2026-12-25/claude-eight-tailors/needlepeak-job-ready/';
const sha=x=>createHash('sha256').update(x).digest('hex');
const read=p=>readFileSync(root+p);
const original=read('original-source.json'),bp=JSON.parse(original);
const prior=read('site-1/actual-job-report.json'),job=JSON.parse(prior);
assert.equal(sha(prior),'0e1aac9af32dc2ead1827248788b1308391d4f3d01ac94a48f1a8be3bf0c1015');
const before=job.trades.at(-1).worker,{off}=job.restockMovement;
assert.equal(off.w.actor.id,before.actor.id);
assert.equal(off.available,false);
assert.equal(off.w.completedCycles,before.completedCycles+1);
assert.equal(off.w.actor.grounded,true);
console.log(JSON.stringify({archiveOnly:sha(prior),site:job.scope.site,paid:before.completedCycles,refill:off.w.completedCycles}));
{
  const dir='site-2-native-only',digest='eac36529af431266781931c6348ae0848e65b2cfe2ba6226b9327f673de2a091';
  const start=performance.now(),bytes=read(dir+'/native-pair.json');
  assert.equal(sha(bytes),digest);
  const {placement,paving}=JSON.parse(bytes),scope=villagePlacementStageScope(placement);
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  const {plots,staged}=openVillagePlacementStage(paving,scope).stage, [plot]=plots;
  const report=JSON.parse(read(dir+'/native-report.json')),accepted=report.results[0].accepted;
  assert.deepEqual([report.site.id,accepted.origin,accepted.stageSha256,accepted.pavedStageSha256],
    [scope.site,plot.origin,sha(placement),sha(paving)]);
  assert.equal(plot.sourceVersion,'dcbe30231bd5896946e2e87170c20a3577485305070de1576d962f87153810e6');
  const {role}=await prepareReviewedGeneralStore(bp,plot.sourceVersion);
  const bank=draftVillagePlacementStorage(scope.seed,staged);
  const {world}=openM2World(bank,planM2WorldChoice(String(scope.seed)));
  mountSettlementConstruction(world,bank,{allowCompactPack1:true,includePack3:true});
  const door=accepted.mountedEntrances[0].at,plan=planShiftAside(world,bp,plot,door);
  const {course:route,owners}=plan;
  assert.equal(route.length,7);
  assert.deepEqual(plan.point,[4300.5,19,-1151.5]);
  assert.deepEqual(plan.protectedKeys,['268,-72','sky:268,-72,0']);
  assert(selected(world,plan.point,owners));
  assert(selected(world,[4299.5,19,-1152.5],owners)); // the old seat was also selected in this static plan
  assert.throws(()=>planShiftAside(world,bp,{...plot,sourceVersion:'0'.repeat(64)},door),/unverified/);
  console.log(JSON.stringify({pair:digest,scope,origin:plot.origin,plan}));
  const worker=ELDERWOOD_WORKERS.find(w=>w.id===role.appearance).species;
  const species={...worker,id:scope.site+':'+role.key+':'+role.occupation,movement:{...worker.movement,stepHeight:0}};
  const shifts=[route.slice(1),route.slice(0,-1).reverse()];
  for (const drop of [false,true]){
    const current=new Set(owners.map(o=>o.key));
    const resident=(x,z,s)=>current.has(runtimeMeshKey(x,z,s));
    const query=createMobHostView(createM7MobCollisionReader(world),{sectionAt:runtimeSectionForY,resident});
    const engine=new MobEngine(query,scope.seed,{resolveSpecies:id=>id===species.id?species:null});
    const day=createCitizenWorkday(shifts,route[0],role.intents,null,1,true);
    const id=engine.spawn(species.id,day.start);assert(id);
    const states=[];
    for(let i=1;i<=1300;i++){
      if(i===301&&drop)current.delete(owners[1].key);
      const command=(mob,dt)=>day.command(mob,dt,p=>current.has(physicalRegionAt(...p.map(Math.floor)).key),i<=300);
      engine.advanceSelectedFixedStep(command,[id]);
      const {position,state,grounded}=engine.get(id);
      const snap=day.snapshot(position);
      if(states.at(-1)?.intent!==day.intent || [300,305,1300].includes(i)||day.completedCycles===2)
        states.push({i,intent:day.intent,state,position,grounded,cycle:day.completedCycles,cursor:routePosition(snap,route[0],shifts)});
      if(day.completedCycles===2)break;
    }
    assert.equal(states.find(s=>s.i===300).cycle,1);
    assert.equal(day.completedCycles,drop?1:2);
    if(drop)assert.equal(states.at(-1).state,'dormant');
    else{
      assert(states.at(-1).grounded&&states.at(-1).cursor);
      assert(states.some(s=>s.intent===role.intents.rest[1]));
    }
    console.log(JSON.stringify({nativeOnly:true,stepSeconds:FIXED_STEP,withheld:drop?owners[1].key:null,states,ms:performance.now()-start}));
  }
}
