import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {FourRegionWorld,fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {collides} from '../../src/voxel.mjs';
import {surveyedFrontierFauna,BELLFLOAT_SPECIES} from '../../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import {worldGeneratorForStructure} from '../../src/veilreach-expansion/frontier-structure-catalog.mjs';
import {observeExpeditionIsland} from '../../src/veilreach-expansion/frontier-expedition-quests.mjs';
import {createHalflightDefenseWitness} from '../../src/age-of-integration/halflight-defense-witness.mjs';
import {stepPlayer} from '../../src/physics.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
assert.ok(process.argv[2],'Pass a fresh Lantern Basin route report path');
const output=process.argv[2], seed=27206,generator=worldGeneratorForStructure('halflight-cairns');
const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const saved=JSON.stringify(world.save());
const {perch,species}=surveyedFrontierFauna(world).find(row=>row.species.id===BELLFLOAT_SPECIES);
const start=[624,142,600],stop=[631,142,589];
const steps=[[1,0],[-1,0],[0,1],[0,-1]],position=([x,feet,z])=>({x,feet,z});
function groundedTrack(from,to,{west=622,permitted=()=>true}={}){
 const pending=[[from]],seen=new Set([from.join()]);
 while(pending.length){
  const route=pending.shift(),p=route.at(-1);
  if(p.join()===to.join()){
   const samples=route.map(position);
   const forward=traverseRetainedDescent(world,samples),reverse=traverseRetainedDescent(world,samples.toReversed());
   assert.ok(forward.ok&&reverse.ok);
   return {track:route,forward,reverse,examined:seen.size};
  }
  for(const [dx,dz] of steps)for(const dy of [0,-1,1]){
   const next=[p[0]+dx,p[1]+dy,p[2]+dz], [x,y,z]=next,key=next.join();
   if(seen.has(key)||x<west||x>639||y<140||y>144||z<585||z>603||!permitted(next)||
      collides(world,x+.5,y,z+.5)||!collides(world,x+.5,y-.002,z+.5))continue;
   const leg=[p,next].map(position);
   if(!traverseRetainedDescent(world,leg).ok||!traverseRetainedDescent(world,leg.toReversed()).ok)continue;
   seen.add(key);pending.push([...route,next]);
  }
 }
 assert.fail('No original grounded Basin route within the supplied bounds');
}
const {track,forward,reverse,examined}=groundedTrack(start,stop);
const report={seed,generator,perch,territory:species.behavior.territory,guardSight:species.perception.sight,
  observation: start,originalInscription:stop,track,forward,reverse,examined,
  scope:'all-resident unedited original grounded path before any active territorial encounter'};
if(process.argv.includes('--commission')){
 const visit=[621,142,589],outer=[623,142,600];
 const distance=([x,y,z])=>Math.hypot(x+.5-perch[0],y-perch[1],z+.5-perch[2]);
 const observe=observeExpeditionIsland({archipelago:world.base.celestialFrontierArchipelago,
   get:(...cell)=>world.base.naturalAndLandmarkBlock(...cell)},world,
   {x:visit[0]+.5,feet:visit[1],z:visit[2]+.5,onGround:true},()=>true);
 assert.deepEqual(observe,{id:'veilreach:island:lantern-basin',point:[623,142,589]});
 const approach=groundedTrack(visit,outer,{west:619,permitted:cell=>distance(cell)>report.territory});
 const boundary=groundedTrack(outer,start);
 assert.ok(distance(outer)>report.territory&&distance(start)<report.territory);
 const entry=[...boundary.track,...track.slice(1)];
 const dt=1/60;
 const point=({x,feet,z})=>[x,feet,z];
 const at=([x,feet,z])=>({x:x+.5,feet,z:z+.5,onGround:true,yaw:0,pitch:0,vX:0,vY:0,vZ:0,coyote:0,jumpBuffer:0});
 function replay({cue='prepare-attack',source=BELLFLOAT_SPECIES,cut=false,afterEnter=true,resident=()=>true}={}){
  let player=at(outer);
  const witness=createHalflightDefenseWitness(world,resident);
  const event=()=>({source,actorId:'fixture-stock-sample',perch,cue,observer:point(player)});
  const walk=route=>{
   for(const cell of route.slice(1)){
    const target=at(cell);
    let arrived=false;
    for(let frame=0;frame<100;frame++){
     const dx=target.x-player.x,dz=target.z-player.z,d=Math.hypot(dx,dz);
     if(d<.12&&Math.abs(player.feet-target.feet)<.025&&player.onGround){arrived=true;break;}
     const before={...player};
     if(d>.085)player.yaw=Math.atan2(dx,dz);
     const result=stepPlayer(world,player,{forward:d>.085?1:0,strafe:0,jump:false},dt);
     witness.sample(before,player,result,dt);
    }
    assert.ok(arrived,JSON.stringify({cell,player}));
   }
  };
  if(!afterEnter)witness.observe({...event(),observer:point(at(stop))});
  walk(entry);
  if(afterEnter)witness.observe(event());
  if(cut){
   const before={...player};
   player=at(outer);
   witness.sample(before,player,{},dt);
  }else walk(entry.toReversed());
  const earned=witness.read();
  if(earned)assert.deepEqual(witness.validate(earned),earned);
  return earned;
 }
 const telegraph=replay(),strike=replay({cue:'strike'});
 assert.equal(telegraph?.challenge.cue,'prepare-attack');
 assert.equal(strike?.challenge.cue,'strike');
 assert.equal(replay({source:'frontier-hollowstone-ringbat'}),null);
 assert.equal(replay({cue:'sighting'}),null);
 assert.equal(replay({cut:true}),null);
 assert.equal(replay({afterEnter:false}),null);
 assert.equal(replay({resident:(x,y,z)=>x!==stop[0]||z!==stop[2]}),null);
 report.commission={visit,observe,approach,boundary,outer,outerDistance:distance(outer),
  nativeWitness:{telegraph,strike,refused:['wrong source','sighting alone','discontinuous exit','pre-stage cue','unresident original footing']}};
}
assert.equal(JSON.stringify(world.save()),saved);
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({track:track.length,forward,reverse,examined,
  ...(report.commission?{commissionApproach:report.commission.approach.track.length}:{})}));
