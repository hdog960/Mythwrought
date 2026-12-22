import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {stepPlayer,waterImmersion,COYOTE_TIME} from '../../src/physics.mjs';
import {BLOCK,collides} from '../../src/voxel.mjs';
import {resolvePack2BuilderAsset} from '../../src/builder-assets/pack2.mjs';
import {inspectPrestigeCandidatePair} from './prestige-candidate-pair.mjs';
import {orientPrestigeOriginal} from './prestige-pose.mjs';
import {inspectWalkableSettlementEntrance,verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {pavedRoadPosition} from '../../src/civilization/village-road.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),pin=/^[a-f0-9]{64}$/;
const center=([x,y,z])=>[x+.5,y,z+.5],point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const at=(world,[x,y,z])=>world.get(x,y,z);
const position=p=>[p.x,p.feet,p.z];
const grounded=(world,p)=>p.onGround&&!collides(world,p.x,p.feet,p.z)&&collides(world,p.x,p.feet-.002,p.z);
const dt=1/60,bindings=new WeakSet();
const freeze=n=>{if(n&&typeof n==='object'&&!Object.isFrozen(n)){for(const v of Object.values(n))freeze(v);Object.freeze(n);}return n;};

/** Fixed-step continuous stock player state, including actual fractional paver/door coordinates.
 * No teleport after initial dry supported position, no jump, no approximated collision or speed.
 * Native result alone is NOT installed browser/paint/Save/cold or admission authority. */
export function replayStockLighthouseStops(world,route){return replayStockGroundedStops(world,route,64);}
export function replayStockGroundedStops(world,route,max=64){
 assert([64,320].includes(max));
 assert(Array.isArray(route)&&route.length>1&&route.length<=max&&route.every(point),'Invalid source-bound route');
 const [x,feet,z]=route[0],p={x,feet,z,yaw:0,pitch:0,vX:0,vY:0,vZ:0,onGround:true,coyote:COYOTE_TIME,jumpBuffer:0};
 assert(grounded(world,p)&&waterImmersion(world,p)===0,'INITIAL_DRY_SUPPORT');
 let frames=0,hitWallFrames=0,steps=0;
 const run=points=>{
   const completed=[];
   for(const [index,target] of points.entries()){
     const [x,y,z]=target,prior=position(p),maxFrames=Math.max(1440,Math.ceil(Math.hypot(x-p.x,z-p.z)*330));
     let leg=0;
     for(;;){
       const dx=x-p.x,dz=z-p.z,range=Math.hypot(dx,dz);
       if(range<=.12&&Math.abs(p.feet-y)<=.025&&grounded(world,p)){
         completed.push({point:target,reached:position(p),frames:leg});break;
       }
       if(leg>=maxFrames)return {ok:false,completed,blocked:{index,point:target,pose:position(p),reason:'TARGET_NOT_REACHED'}};
       // A real high tread can occupy only a small corner of the body footprint.
       // If the exact target is a supported dry pose but the player is still on a
       // different vertical tread, finish steering to that pose instead of idling
       // inside the usual flat-ground deadzone. Success tolerance is unchanged.
       const needsHeight=Math.abs(p.feet-y)>.025&&!collides(world,x,y,z)&&collides(world,x,y-.002,z);
       const steer=range>(needsHeight?.008:.085);
       if(steer)p.yaw=Math.atan2(dx,dz);
       const action=stepPlayer(world,p,{forward:steer?1:0,strafe:0,jump:false},dt);
       leg++;frames++;if(action.hitWall)hitWallFrames++;if(action.stepped)steps++;
       if(collides(world,p.x,p.feet,p.z)||waterImmersion(world,p)>0||p.feet<Math.min(prior[1],y)-1.05)
         return {ok:false,completed,blocked:{index,point:target,pose:position(p),reason:'BODY_WATER_OR_DROP'}};
     }
   }
   return {ok:true,completed};
 };
 const began=performance.now(),inward=run(route),outward=inward.ok?run(route.toReversed()):null;
 return {state:'native-stock-route-only',ok:inward.ok&&outward?.ok===true,dt,frames,steps,hitWallFrames,routeSha256:hash(route),
  inward,outward,elapsedMs:performance.now()-began,installed:false,settingsSave:false,offlineRecovery:false,admitted:false};
}

/** Physical stock door, transformed stair orientation and every support/deck cell. */
export function assertLighthouseMountedAnchors(world,{original,door,pose,turns}){
 const route=original.architecturalIdentity.upperRoute;
 const {globalAt}=pose;
 const expectedDoor=resolvePack2BuilderAsset(door.asset,(door.yaw+turns)%4,{open:door.initialOpen});
 assert(door.initialOpen&&door.asset==='pack2:020'&&door.cells.length===2);
 for(const cell of door.cells){const at=globalAt(cell);assert.equal(world.get(...at),expectedDoor.blockId,'Wrong authored door block');assert.deepEqual(world.getPack2State(...at),expectedDoor.state,'Shut or wrong authored door state');}
 for(const {at:local,yaw,landing} of route.stairs){
   const pos=globalAt(local),expected=resolvePack2BuilderAsset('pack2:017',(yaw+turns)%4);
   assert.equal(world.get(...pos),expected.blockId,'Missing or wrong authored stair');
   assert.equal(world.getPack2State(...pos)?.rotation,expected.state.rotation,'Wrong authored stair rotation');
   assert.equal(at(world,globalAt([landing[0],landing[1]-1,landing[2]])),BLOCK.WOOD,'Missing landing tread');
 }
 for(const p of route.upperWalk)assert.equal(at(world,globalAt([p[0],p[1]-1,p[2]])),BLOCK.WOOD,'Missing beacon deck tread');
 const lights=original.placements.filter(p=>p.role==='lighting');assert(lights.length===1&&lights[0].asset==='live:crystal');
 const crystal=globalAt(lights[0].at);assert.equal(at(world,crystal),BLOCK.CRYSTAL,'Missing authored crystal');
 return {doors:door.cells.map(globalAt),stairs:route.stairs.length,stations:route.stations.map(globalAt),deck:route.upperWalk.map(globalAt),crystal};
}

export function bindLighthouseRouteSource({original,contract,door,pairBytes,pairSha256,groundStops,intrinsicBytes,intrinsicSha256,placementContractSha256}){
 original=structuredClone(original);contract=structuredClone(contract);door=structuredClone(door);groundStops=structuredClone(groundStops);
 assert(pin.test(pairSha256)&&sha(pairBytes)===pairSha256);
 const pair=JSON.parse(pairBytes),plan=JSON.parse(pair.planBytes),{canonicalId,sourceVersion}=plan.original,turns=plan.pose.turns;
 assert.equal(original.id,canonicalId);assert.equal(hash(original),sourceVersion);
 assert(pin.test(placementContractSha256)&&hash(contract)===placementContractSha256);
 assert(pin.test(intrinsicSha256)&&sha(intrinsicBytes)===intrinsicSha256);
 const intrinsic=JSON.parse(intrinsicBytes),[row]=intrinsic.results;
 assert.equal(intrinsic.results.length,1);assert.deepEqual([row.canonicalId,row.sourceVersion,row.turns,row.state,row.placement],[canonicalId,sourceVersion,turns,'native-compatible',contract]);
 assert.equal(row.pairedDoorSha256,hash([door]));assert.equal(row.nativeAccess?.beacon?.beaconReached,true);
 assert.deepEqual([contract.canonicalId,contract.sourceVersion,contract.orientations],[canonicalId,sourceVersion,[turns]]);
 assert(original.category==='lighthouse'&&original.placements.every(p=>!p.operational&&!p.workingMechanics));
 assert(original.portals.length===1&&door.from==='outside'&&door.initialOpen&&door.asset==='pack2:020');
 assert.deepEqual(door.portalAt,original.portals[0].at);assert.deepEqual(door.cells,[door.portalAt,[door.portalAt[0],door.portalAt[1]+1,door.portalAt[2]]]);
 const checked=inspectPrestigeCandidatePair(pairBytes,pairSha256,{canonicalId,sourceVersion,placement:contract,turns});
 const pose=orientPrestigeOriginal(original,checked.plot,contract),r=original.architecturalIdentity.upperRoute;
 assert(r.stairs.length>0&&r.upperWalk.length>0&&r.stations.length>0&&r.upperWalk[0].join()===r.stairs.at(-1).landing.join());
 const stockStairs=new Set(original.placements.filter(x=>x.asset==='pack2:017'&&x.role==='stair').map(x=>x.at.join()));
 assert.equal(stockStairs.size,r.stairs.length);
 for(const s of r.stairs)assert(stockStairs.delete(s.at.join())&&s.landing[1]===s.at[1]+1&&Number.isInteger(s.yaw)&&s.yaw>=0&&s.yaw<4);
 assert(!stockStairs.size);
 assert.deepEqual([row.nativeAccess.beacon.stairs,row.nativeAccess.beacon.stations,row.nativeAccess.beacon.upperPositions],[r.stairs.length,r.stations,r.upperWalk.length]);
 const walkable=new Set(original.walkable.map(x=>x.join()));
 assert(groundStops.length&&groundStops.every(p=>point(p)&&walkable.has(p.map(Math.floor).join())));
 assert.deepEqual(groundStops.at(-1),center(r.approach));
 const upper=r.stairs.map(s=>s.landing).concat(r.upperWalk.slice(1));
 assert(groundStops.length+upper.length<=32);
 const suffix=[...groundStops,...upper.map(center)].map(pose.pointAt);
 const binding=freeze({original,contract,door,pair,plan,checked,pose,turns,sourceVersion,pairSha256,suffix,intrinsicSha256,placementContractSha256});bindings.add(binding);return binding;
}

/** This read-only source/route comparison uses already retained actual browser evidence; does not replay gameplay. */
export function assertNativeLighthouseBinding(binding){assert(bindings.has(binding),'Unknown source-bound lighthouse route');return true;}
export function compareArchivedLighthouseRoute(binding,reportBytes,reportSha256){
 assert(bindings.has(binding),'Unknown source-bound lighthouse route');
 assert(pin.test(reportSha256)&&sha(reportBytes)===reportSha256);
 const r=JSON.parse(reportBytes),b=binding;
 assert.deepEqual([r.pairPin,r.scope,r.plot,r.orientation.turns,r.beacon.intrinsicPin,r.beacon.contractPin,r.beacon.doorPin],[b.pairSha256,b.pair.scope,b.checked.plot,b.turns,b.intrinsicSha256,b.placementContractSha256,hash([b.door])]);
 const prefix=[...r.mounted.road,...r.mounted.walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5])];
 assert.deepEqual(r.route,[...prefix,...b.suffix]);assert(r.ok&&r.settingsSave==='World edits verified and saved'&&r.originClosed==='ECONNREFUSED');
 assert.deepEqual(r.saved,r.cold);assert.deepEqual(r.inward.completed.map(x=>x.point),r.route);assert.deepEqual(r.outward.completed.map(x=>x.point),r.route.toReversed());
 return {state:'archived-route-exact-source-match',routeSha256:hash(r.route),stops:r.route.length,reportSha256,installedEvidenceUnchanged:true,authority:false};
}

/** Call once on the stock exact saved pair. Native route recomputed from actual mounted world; no authored route substitution. */
export async function runNativeLighthouseRoute(binding,{archivedReportBytes,archivedReportSha256,allowCompactPack1=false}={}){
 assert(bindings.has(binding),'Unknown source-bound lighthouse route');
 const b=binding,scope=b.pair.scope;
 return inspectSavedVillageStage(b.pair.paving,(world,staged)=>{
   assert.equal(world.seed,scope.seed);assert.equal(world.base.generationProfile.generator,scope.generator);
   const anchors=assertLighthouseMountedAnchors(world,b);
   assert(verifyPavedVillageConnections(world,[b.plan.road.route]).ok,'Missing stock paved connection');
   const walk=inspectWalkableSettlementEntrance(world,{plan:{entrances:[b.pose.threshold]},approaches:b.plan.approaches},b.pose.threshold);
   assert(walk?.forward.ok&&walk.reverse.ok,'Missing actual bidirectional entrance');
   const road=b.plan.road.route.toReversed().slice(0,-1).map(([x,y,z])=>[x+.5,world.get(x,y-1,z)===71?pavedRoadPosition(world,x,y,z).feet:y,z+.5]);
   const route=[...road,...walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]),...b.suffix];
   const banks=Object.fromEntries(Object.entries(staged).map(([k,v])=>[k,hash(v)]));assert.equal(Object.keys(banks).length,6);
   let historical;
   if(archivedReportBytes!==undefined){historical=compareArchivedLighthouseRoute(b,archivedReportBytes,archivedReportSha256);assert.equal(hash(route),historical.routeSha256,'Actual native mounted route differs from retained browser route');assert.deepEqual(banks,JSON.parse(archivedReportBytes).expectedBanks,'Mounted six banks differ from retained actual browser');}
   const replay=replayStockLighthouseStops(world,route);
   return {scope,sourceVersion:b.sourceVersion,pairSha256:b.pairSha256,turns:b.turns,anchors,route,historical,banks,stockStageReadbackRequired:true,...replay};
 },{allowCompactPack1});
}
