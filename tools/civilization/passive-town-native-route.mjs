import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectPrestigeCandidatePair} from './prestige-candidate-pair.mjs';
import {orientPrestigeOriginal} from './prestige-pose.mjs';
import {desertTownPassiveOriginals,authoredPassiveTownDeclaration} from './desert-town-passive-receiver.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {replayStockGroundedStops} from './native-lighthouse-route-replay.mjs';
import {inspectWalkableSettlementEntrance,verifyPavedVillageConnections} from '../../src/civilization/village-connection.mjs';
import {pavedRoadPosition,VILLAGE_ROAD_PAVING_ID} from '../../src/civilization/village-road.mjs';
import {settlementClassAtRegion,settlementBiomeAt} from '../../src/civilization/site-discovery.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const inside=(p,room)=>p.every((v,i)=>v>=room.min[i]&&v<room.max[i]+1);
/** Authenticated passive public Town native replay. Same actual geometry, road,
 * entrance and full fixed-step player route which stock browser uses. No
 * browser, Save, recovery or catalog authority is provided here. */
export async function buildPassiveTownNativeRoute({pairBytes,pairSha256,sourceBytes,sourceVersion,intrinsicBytes,intrinsicSha256,interiorStops,archivedReportBytes,archivedReportSha256}){
 assert.equal(sha(sourceBytes),sourceVersion);assert.equal(sha(intrinsicBytes),intrinsicSha256);
 const original=JSON.parse(sourceBytes),native=JSON.parse(intrinsicBytes),[row]=native.results,policy=desertTownPassiveOriginals.find(o=>o.canonicalId===original.id&&o.sourceVersion===sourceVersion);
 assert(policy&&policy.turns===0&&native.results.length===1&&native.scopeMode==='--selected-hearth-services');
 assert.deepEqual([row.canonicalId,row.sourceVersion,row.state,row.turns],[original.id,sourceVersion,'native-compatible',0]);
 assert(!Object.hasOwn(row,'workday')&&row.fixtureOverrides.length===0&&hash(row.placement)===policy.placementContractSha256);
 assert(authoredPassiveTownDeclaration(policy,original)&&original.placements.every(p=>!p.operational&&!p.workingMechanics));
 assert(original.portals.every(p=>p.passable===true)&&original.portals.filter(p=>p.from==='outside').length===1);
 const checked=inspectPrestigeCandidatePair(pairBytes,pairSha256,{canonicalId:original.id,sourceVersion,placement:row.placement}),pair=JSON.parse(pairBytes),plan=JSON.parse(pair.planBytes),pose=orientPrestigeOriginal(original,checked.plot,row.placement);
 assert.equal(plan.kind,'mythwrought.settlement-prestige.v1');assert.equal(checked.plot.turns,0);
 const [, ,seed,rx,rz]=pair.scope.site.split(':').map(Number);
 assert.equal(settlementClassAtRegion(seed,rx,rz),'town');assert.equal(settlementBiomeAt(checked.plot.origin[0],checked.plot.origin[2],seed),policy.biome);
 assert(Array.isArray(interiorStops)&&interiorStops.length<=32&&interiorStops.every(point));
 const walkKeys=new Set(original.walkable.map(p=>p.join(',')));assert(interiorStops.every(p=>walkKeys.has(p.map(Math.floor).join(','))),'Unauthored interior position');
 const targets=original.rooms.map(room=>{const index=interiorStops.findIndex(p=>inside(p,room));assert(index>=0,'Missing authored room '+room.id);return {room:room.id,index};});
 return inspectSavedVillageStage(pair.paving,(world,staged)=>{
   assert.equal(world.seed,seed);assert.equal(world.base.generationProfile.generator,pair.scope.generator);
   assert(verifyPavedVillageConnections(world,[plan.road.route]).ok,'Missing paved road');
   const walk=inspectWalkableSettlementEntrance(world,{plan:{entrances:[pose.threshold]},approaches:plan.approaches},pose.threshold);assert(walk?.forward.ok&&walk.reverse.ok,'Missing connected entrance');
   const road=plan.road.route.toReversed().slice(0,-1).map(([x,y,z])=>[x+.5,world.get(x,y-1,z)===VILLAGE_ROAD_PAVING_ID?pavedRoadPosition(world,x,y,z).feet:y,z+.5]);
   const doorway=walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]),interior=interiorStops.map(pose.pointAt);
   const route=[...road,...doorway,...interior];assert(route.length<=64);
   const banks=Object.fromEntries(Object.entries(staged).map(([k,v])=>[k,hash(v)]));assert.equal(Object.keys(banks).length,6);
   let historical;
   if(archivedReportBytes){assert.equal(sha(archivedReportBytes),archivedReportSha256);const r=JSON.parse(archivedReportBytes);assert(r.ok&&r.originClosed==='ECONNREFUSED'&&r.settingsSave==='World edits verified and saved');assert.deepEqual([r.pairPin,r.scope,r.plot,r.expectedBanks,r.route],[pairSha256,pair.scope,checked.plot,banks,route]);assert.deepEqual(r.inward.completed.map(p=>p.point),route);assert.deepEqual(r.outward.completed.map(p=>p.point),route.toReversed());historical={reportSha256:archivedReportSha256,browserMovementMs:r.elapsed.outward-r.elapsed.warm};}
   const native=replayStockGroundedStops(world,route,64);assert(native.ok,JSON.stringify(native.inward.blocked??native.outward?.blocked));
   return {schema:'mythwrought.passive-town-native-grounded-route.v1',scope:pair.scope,plot:checked.plot,sourceVersion,intrinsicSha256,pairSha256,placementContractSha256:policy.placementContractSha256,route,routeSha256:hash(route),banks,authoredRooms:targets.map(({room,index})=>({room,routeIndex:road.length+doorway.length+index,point:interior[index]})),doorway,road,native,...(historical&&{historical}),authority:false,installed:false,admitted:false};
 },{allowCompactPack1:true});
}
