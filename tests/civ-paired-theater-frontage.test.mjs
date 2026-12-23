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
  ['r2:theater:mountain:small:02','11302f61e276761a697faf6740fc2dd886874df056531d187fb175b5af8c9119',
    'a1bb0f0493b81251917ff7fd501e9cb89be67ec7f777007e96751797ac05fe79',0,[-545,17,112],904,[[-530,19,113],[-529,19,113]]],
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
  if(doors.length===2)assert.throws(()=>pairedTheaterLinks(input,{...candidate,approaches:candidate.approaches.toReversed()},road));
  assert.equal(pairedTheaterLinks(input,candidate,road).length,doors.length);
  placeVillageTrade(world,layers,blueprint,candidate,orient);
  const paving=prepareVillageRoad(world,{site,routes:[road],retainNaturalApproaches:true,reserved:()=>false});
  assert(paving?.isCurrent() && paveVillageRoad(world,paving.cells));
  const result=verifyMountedTheater(world,input,candidate,road);
  if(turns===0&&doors.length===1){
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

// Controlled protection geometry, authentic source and stock construction. No world or site grant.
test('automatic turn and shift retain original roof, posts and east route',{skip:!process.env.BUILDER},async t=>{
  const start=performance.now();
  const {openOrdinaryDesertProduction}=await import('../src/civilization/ordinary-desert-production.mjs');
  const {readFile}=await import('node:fs/promises');
  const {openPendingPrestigeSources}=await import('../tools/civilization/pending-prestige-source.mjs');
  const {resolvePack3BuilderAsset,resolveAuthoredPack3Asset}=await import('../src/builder-assets/pack3.mjs');
  const {rotateShape}=await import('../src/voxel-shape-interactions.mjs');
  const {resolveManualFivePackAsset}=await import('../src/builder-assets/manual-five-pack.mjs');
  const production=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL('../assets/civilization/'+new URL(path).pathname.slice(1),import.meta.url)))});
  const {report}=await (await openPendingPrestigeSources(process.env.BUILDER,production)).inspect('r2:theater:enchanted-forest:medium:01');
  assert.equal(report.state,'pending-source-derived',report.reason);
  const {source}=report.initialRequest;
  assert.equal(source.sourceVersion,'4dcfbda9320fd0748b1cbb1c9b23fa728d40bc828a661b8e48d6b356cfdb0a13');
  assert.deepEqual(source.turnContracts.map(p=>p.turns),[0,1,2,3]);
  assert.equal(source.turnContracts[1].placementContractSha256,'918704bc15ad73ed749a7e6dc369816909487f03c00da0645b2d1115b5296864');
  const handle=await openPendingTheater(process.env.BUILDER,source);
  const site={classification:'village',biome:handle.biome,center:[82,10,-381]};
  assert.throws(()=>theaterInputs(handle,{...source,turnContracts:source.turnContracts.slice(1)},site),/foreign/);
  const input=theaterInputs(handle,source,site), {blueprint}=input;
  const base=new FourRegionWorld(179,fourRegionProfile(179,'mythwrought-world-ascension-v1'));
  base.naturalAndLandmarkBlock=(_x,h,_z)=>h<10?BLOCK.STONE:BLOCK.AIR;
  base.environmentWaterState=()=>null;
  const world=new Pack2LiveWorld(base),bank=new Map();
  const layers=mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),
    removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
  // Width 29, depth 25. A protected strip bars the starting center at every
  // turn. The next dry pocket is one column east and has a single outlet.
  function scout(sealed,full=false){
    const blockedXZ=(x,z)=>(full && x===82 && z===-381) || x<=69 || (sealed && x===103 && Math.abs(z+381)<=1);
    const metrics={checks:0,columns:0,bearingRequests:0};
    const args={input,site,world,metrics,blockedXZ,reservedAt:(x,_y,z)=>blockedXZ(x,z),
      bounds:{radius:1,maxChecks:2,targetScores:2,maxColumns:1200}};
    return {...surveyPairedTheater(args),metrics};
  }
  const setupMs=performance.now()-start;
  // Same roster and footprint. One central reservation overlaps all 36
  // possible rotated rectangles. Removing it still leaves a narrow east exit.
  const full=scout(false,true);
  assert.equal(full.candidate,null);
  assert.equal(full.metrics.footprintSpace.excludedBeforeSurvey,36);
  assert.deepEqual([full.metrics.poses,full.metrics.columns,full.metrics.bearingRequests],[0,0,0]);
  const {candidate,placement,road,options,metrics,next}=scout(false);
  assert.deepEqual(metrics.footprintSpace.afterStatic,{0:0,1:3,2:0,3:3});
  assert.equal(metrics.footprintSpace.excludedBeforeSurvey,undefined);
  assert(candidate,JSON.stringify(metrics));
  const {plan}=candidate;
  assert.deepEqual([plan.origin,plan.turns],[[71,10,-395],1]);
  assert.deepEqual(placement.orientations,[1]);
  assert.equal(createHash('sha256').update(JSON.stringify(placement)).digest('hex'),source.turnContracts[1].placementContractSha256);
  assert.deepEqual(plan.entrances,[{at:[95,12,-381],facing:'east',road:true}]);
  assert.deepEqual([metrics.poses,metrics.maskRefusals],[14,13]);
  assert.deepEqual(road.route.map(([x,,z])=>[x,z]),[[103,-381],[102,-381],[101,-381],[100,-381]]);
  assert(prepareHearthVillagePlacement(()=>world,site,placement,input.planBuildingPlacement,candidate,options).ok);
  const orient=tradePlacementTransform(blueprint,plan);
  const siteMs=performance.now()-start-setupMs;
  const first=structuredClone(metrics);
  const continued=next();
  assert.deepEqual(continued.candidate.plan.origin,[71,10,-396]);
  assert.equal(continued.candidate.plan.turns,1);
  assert.equal(continued.next,undefined);
  const closed=scout(true);
  assert.equal(closed.candidate,null,JSON.stringify(closed.metrics));
  assert(closed.metrics.refusals['protected-outlet']>0);
  placeVillageTrade(world,layers,blueprint,candidate,orient);
  const paving=prepareVillageRoad(world,{site,routes:[road.route],retainNaturalApproaches:true,reserved:road.reserved});
  assert(paving?.isCurrent() && paveVillageRoad(world,paving.cells));
  const walks=verifyMountedTheater(world,{...input,placement},candidate,road.route);
  assert(walks[0].forward.ok && walks[0].reverse.ok);
  const roof=resolveAuthoredPack3Asset('pack3:026',1),north=resolvePack3BuilderAsset('pack3:026',0);
  assert.deepEqual(roof.shape.boxes,rotateShape(north.shape,1).boxes);
  assert.deepEqual(roof.parts.map(p=>[p.tone,p.color]),north.parts.map(p=>[p.tone,p.color]));
  assert.throws(()=>resolvePack3BuilderAsset('pack3:026',1),/not certified/);
  const post=resolveManualFivePackAsset('pack2:022');
  assert.throws(()=>resolveManualFivePackAsset('pack2:022',{orientation:1}),/nonrotatable/);
  const raw=layers.pack3.runtime.serialize(),saved=JSON.parse(raw);
  const {createPack3RuntimeStage}=await import('../src/builder-assets/pack3-runtime.mjs');
  const fresh=new FourRegionWorld(179,fourRegionProfile(179,'mythwrought-world-ascension-v1'));
  fresh.naturalAndLandmarkBlock=base.naturalAndLandmarkBlock;
  fresh.environmentWaterState=base.environmentWaterState;
  const restored=createPack3RuntimeStage(new Pack2LiveWorld(fresh),{worldId:saved.worldId,allowIndexed:true});
  assert.equal(restored.restore(raw),722);
  assert.equal(restored.serialize(),raw);
  // A real occupied voxel under just one rotated roof cell rejects the whole batch.
  const occupied=new FourRegionWorld(179,fourRegionProfile(179,'mythwrought-world-ascension-v1'));
  occupied.naturalAndLandmarkBlock=base.naturalAndLandmarkBlock;
  occupied.environmentWaterState=base.environmentWaterState;
  const protectedWorld=new Pack2LiveWorld(occupied), cell=saved.entries.at(-1).at;
  assert(protectedWorld.set(...cell,BLOCK.STONE));
  const denied=createPack3RuntimeStage(protectedWorld,{worldId:saved.worldId,allowIndexed:true});
  assert.throws(()=>denied.restore(raw),/Occupied or player-edited/);
  assert.equal(denied.size(),0);
  assert.equal(protectedWorld.get(...cell),BLOCK.STONE);
  let roofs=0,posts=0;
  for(const v of blueprint.voxels){
    const at=orient([v.x,v.y,v.z]);
    if(v.material==='pack3:026'){
      const cell=layers.pack3.runtime.get(at);
      assert.deepEqual([cell.asset,cell.yaw,cell.authoredRoof],['pack3:026',1,true]);
      assert.deepEqual(restored.readShape(...at).boxes,roof.shape.boxes);
      roofs++;
    }else if(v.material==='pack2:022'){
      const cell=world.getPack2State(...at);
      assert.deepEqual([cell.id,cell.rotation],[post.numericId,0]);
      posts++;
    }
  }
  assert.deepEqual([roofs,posts],[722,14]);
  assert.equal(saved.entries.filter(v=>v.authoredRoof && v.orientation===1).length,roofs);
  t.diagnostic(JSON.stringify({setupMs,siteMs,pose:[plan.origin,plan.turns],source,first,metrics,closed:closed.metrics,
    roofs,posts,contacts:placement.foundations.length,targets:input.targets.length,road:road.route,elapsedMs:performance.now()-start}));
});

test('archived Cragwick paired fixture enters the honest pending selector',{skip:!process.env.BUILDER},async()=>{
  const {openOrdinaryDesertProduction}=await import('../src/civilization/ordinary-desert-production.mjs');
  const {readFile}=await import('node:fs/promises');
  const {openPendingPrestigeSources}=await import('../tools/civilization/pending-prestige-source.mjs');
  const {hasArchivedAdjacentTheaterLeaves}=await import('../tools/civilization/paired-theater-frontage.mjs');
  const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL('../assets/civilization/'+new URL(path).pathname.slice(1),import.meta.url)))});
  const id='r2:theater:mountain:small:02';
  const item=await (await openPendingPrestigeSources(process.env.BUILDER,stock)).inspect(id);
  assert.equal(stock.catalog.get(id).sourceVersion,null);
  assert.equal(item.report.state,'pending-source-derived',item.report.reason);
  assert.equal(item.report.basis,'archived-adjacent-trade-frontage');
  assert.equal(item.report.intrinsic.reachedPositions,673);
  assert.equal(item.report.intrinsic.siteProofTransferred,false);
  assert.equal(item.report.grantsPlacementAuthority, false);
  assert.deepEqual(item.report.entrances,item.placement.entrances);
  const source=item.report.initialRequest.source, site={classification:'village',biome:'mountain'};
  assert.equal(source.turnContracts,undefined);
  await assert.rejects(openPendingTheater(process.env.BUILDER,{...source,placementContractSha256:'f'.repeat(64)}));
  const opened=theaterInputs(await openPendingTheater(process.env.BUILDER,source),source,site);
  const doors=opened.blueprint.openings.filter(o=>o.type==='entrance');
  assert(hasArchivedAdjacentTheaterLeaves(opened.blueprint,opened.placement));
  for(const change of [{x:doors[1].x+2},{y:doors[1].y+1},{z:doors[1].z+1},{x:doors[0].x},{doorSymbol:'pack2:017'}])
    assert.equal(hasArchivedAdjacentTheaterLeaves({...opened.blueprint,openings:[doors[0],{...doors[1],...change}]},opened.placement),false);
});
