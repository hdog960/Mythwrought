// Exact original sources. Controlled stone bench only, never a settlement receipt.
import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import { BLOCK } from '../src/voxel.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { placeVillageTrade, tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../src/civilization/village-plot.mjs';
import { prepareVillageRoad, paveVillageRoad } from '../src/civilization/village-road.mjs';
import { openPendingTheater, theaterInputs, surveyPairedTheater, pairedTheaterLinks, verifyMountedTheater } from '../tools/civilization/paired-theater-frontage.mjs';

for (const [canonicalId,sourceVersion,placementContractSha256,turns,origin,contacts,doors] of [
  ['r2:theater:enchanted-forest:medium:01','4dcfbda9320fd0748b1cbb1c9b23fa728d40bc828a661b8e48d6b356cfdb0a13',
    'dffc30800730e6aa7634c58391b9bc299ad2fa51ce98f1a6bbee5a2478772fe1',0,[70,10,-395],725,[[84,12,-395]]],
  ['r2:theater:enchanted-forest:medium:02','f16ad70dcd049ba5d861dc7690da544ab7fb965c6abab60d07926bbf45544772',
    '5242a31f28a86994f723f8729c7f876f20f567222948afe531bbdb6e1fa91461',1,[70,10,-395],915,[[104,12,-376],[104,12,-375]]],
  ['r2:theater:temperate:small:02','201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b',
    '5ec353ee9e7a5cb3283cc37d65e5ce5d4ea436e6f470d996195822d004d513a3',2,[95,11,36],763,[[122,13,69],[121,13,69]]],
]) test(canonicalId,{skip:!process.env.BUILDER},async t=>{
  const start=performance.now();
  const source={canonicalId,sourceVersion,placementContractSha256};
  const handle=await openPendingTheater(process.env.BUILDER,source);
  const ready=performance.now();
  const site={classification:'village',biome:handle.biome};
  assert.throws(()=>theaterInputs({...handle},source,site),/foreign/);
  const input=theaterInputs(handle,source,site);
  assert.throws(()=>theaterInputs(handle,{...source,sourceVersion:"f".repeat(64)},site),/foreign/);
  const {placement,planBuildingPlacement,blueprint,tradeApproach,supportApproach}=input;
  const [x,y,z]=origin,[w,,d]=placement.dimensions;
  assert.equal(placement.foundations.length,contacts);
  assert.deepEqual(placement.orientations,[turns]);
  site.center=[x+Math.floor((turns%2?d:w)/2),y,z+Math.floor((turns%2?w:d)/2)];
  const base=new FourRegionWorld(179,fourRegionProfile(179,'mythwrought-world-ascension-v1'));
  // Exercise a real one-block footing at every contact. The outer setback sets the grade.
  const orient=tradePlacementTransform(blueprint,{origin,turns});
  const below=new Set(placement.foundations.map(([a,b])=>orient([a,0,b]).join(',')));
  base.naturalAndLandmarkBlock=(a,h,b)=>h<y-Number(below.has([a,y,b].join(',')))?BLOCK.STONE:BLOCK.AIR;
  base.environmentWaterState=()=>null;
  const world=new Pack2LiveWorld(base), bank=new Map();
  const layers=mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),
    removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
  const options={tradeApproach,supportApproach,radius:1,stride:1,
    screenFoundation:(a,b)=>a===x && b===z?undefined:'outside-fixture'};
  const survey=o=>surveyHearthVillagePlot(world,site,placement,planBuildingPlacement,o);
  const metrics={checks:0,columns:0,bearingRequests:0};
  // Put a protected strip flush with the outside of the rotated setback. All nearer
  // origins overlap it. The first clear origin is the known valid control, even at the limit.
  const shift=turns===1?12:0;
  site.center[2]+=shift;
  const blockedXZ=(_a,b)=>shift>0 && b>=z+(turns%2?w:d)+placement.setbacks;
  let ownerCalls=0;
  const reservedAt=(a,_h,b)=>{ownerCalls++;return blockedXZ(a,b);};
  const started=performance.now();
  const {candidate,road:outlet,options:recheck}=surveyPairedTheater({input,site,world,metrics,
    bounds:{radius:shift||1,maxChecks:1,targetScores:1,maxColumns:4096},blockedXZ,reservedAt});
  const surveyMs=performance.now()-started, surveyOwnerCalls=ownerCalls;
  const counters=structuredClone(metrics);
  assert(candidate,JSON.stringify(metrics));
  assert.deepEqual(candidate.plan.origin,origin);
  assert.equal(metrics.poses,shift?438:1);
  if(shift)assert.equal(metrics.maskRefusals,metrics.poses-1);
  assert(prepareHearthVillagePlacement(()=>world,site,placement,planBuildingPlacement,candidate,recheck).ok);
  assert(ownerCalls>surveyOwnerCalls);
  site.center[2]-=shift;
  const projectionSha256=createHash('sha256').update(JSON.stringify([candidate,outlet])).digest('hex');
  assert.deepEqual(candidate.plan.entrances.map(e=>e.at),doors);
  assert.equal(candidate.plan.foundationCells,contacts);
  const [a,h,b]=candidate.approaches[0].at(-1),[cx,,cz]=candidate.approaches.at(-1).at(-1);
  assert.equal(survey({...options,isReserved:(u,v)=>u===cx&&v===cz}).candidate,null);
  assert(prepareHearthVillagePlacement(()=>world,site,placement,planBuildingPlacement,candidate,options).ok);
  const road=[3,2,1,0].map(n=>[a+(turns===1?n:0),h,b+(turns===2?n:turns===0?-n:0)]);
  assert.deepEqual(outlet.route,road);
  assert.throws(()=>pairedTheaterLinks(input,{...candidate,approaches:candidate.approaches.slice(0,-1)},road));
  assert.throws(()=>pairedTheaterLinks(input,{...candidate,plan:{...candidate.plan,turns:(turns+1)%4}},road));
  assert.equal(pairedTheaterLinks(input,candidate,road).length,doors.length);
  placeVillageTrade(world,layers,blueprint,candidate,orient);
  const paving=prepareVillageRoad(world,{site,routes:[road],retainNaturalApproaches:true,reserved:()=>false});
  assert(paving?.isCurrent() && paveVillageRoad(world,paving.cells));
  const result=verifyMountedTheater(world,input,candidate,road);
  if(turns===0){
    assert.equal(blueprint.voxels.length,2988);
    assert.equal(input.targets.length,7);
    assert(input.targets.every(t=>t.y===2));
    assert.throws(()=>pairedTheaterLinks(input,{...candidate,approaches:[...candidate.approaches,...candidate.approaches]},road));
  }
  const [px,py,pz]=doors.at(-1);
  const foot=candidate.plan.foundation[0];
  assert(world.set(foot.x,foot.fromY,foot.z,BLOCK.AIR));
  assert.throws(()=>verifyMountedTheater(world,input,candidate,road),/support/);
  assert(world.set(foot.x,foot.fromY,foot.z,BLOCK.STONE));
  assert(world.updatePack2State(px,py,pz,{...world.getPack2State(px,py,pz),open:false}));
  assert.throws(()=>verifyMountedTheater(world,input,candidate,road),/door/);
  t.diagnostic(JSON.stringify({turns,contacts,doors,projectionSha256,surveyMs,surveyOwnerCalls,counters,pavers:paving.cells.length,readMs:Math.round(ready-start),
    outlet:road,world:base.generationProfile.generator,targets:input.targets?.length,navigation:input.expectedNavigation,totalMs:Math.round(performance.now()-start),walks:result.map(r=>[r.forward.ok,r.reverse.ok])}));
});

test('static and learned exclusions match the full rotated setback at each edge', async () => {
  const {theaterFootprintMask}=await import('../tools/civilization/paired-theater-frontage.mjs');
  for(const t of [1,2]) {
    const p={dimensions:[5,4,2],orientations:[t],setbacks:1}, center=[-4,0,3];
    const [w,d]=t===1?[2,5]:[5,2];
    for(let a=-10;a<=2;a++) for(let b=-3;b<=9;b++) {
      const staticMask=theaterFootprintMask(p,center,2,(x,z)=>x===a&&z===b);
      const learned=theaterFootprintMask(p,center,2);
      learned.exclude(a,b);
      for(let u=-2;u<=2;u++) for(let v=-2;v<=2;v++) {
        const x=center[0]+u-Math.floor(w/2), z=center[2]+v-Math.floor(d/2);
        const expected=a>=x-1&&a<x+w+1&&b>=z-1&&b<z+d+1;
        assert.equal(staticMask.refuses(x,z,t),expected);
        assert.equal(learned.refuses(x,z,t),expected);
      }
    }
  }
});
