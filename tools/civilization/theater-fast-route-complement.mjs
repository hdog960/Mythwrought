import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {tradePlacementTransform,readOriginalTradeRouteTargets} from '../../src/civilization/trade-materializer.mjs';
import {replayStockGroundedStops} from './native-lighthouse-route-replay.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const same=(a,b)=>hash(a)===hash(b);
const flatSources=new Map([
 ['r2:theater:enchanted-forest:small:02',{version:'c7ca3f6112f5b2f90caf18ad5d193e66c80917b721e94c1f0d44de4cb5a03875',names:['public audience','mask work','prop reserves','stagehands','east musicians']}],
 ['r2:theater:mountain:medium:02',{version:'72121466ba8f2331fbd19d9f0e2e3f78f67103fdc0bac5908aa59939b5bd9826',names:['public audience','west rock masks','east musicians','private backstage','western prop vault']}],
 ['r2:theater:temperate:medium:02',{version:'d9ee328fe7f5a1d1428f8ec5fe829be5e3f64edd539fb4f1a45c89f3e1bfb38c',names:['audience','west-studio','music','backstage','storage']}],
]);
/** Exact source-declared names only. This does not turn public branches into seats,
 * approve fixture functionality or claim a grounded installed route. */
export function flatTheaterAudience(blueprint){
 const row=flatSources.get(blueprint?.id);if(!row)return null;
 assert.equal(hash(blueprint),row.version,'Changed authenticated flat theater source');
 assert(blueprint.category==='theater'&&blueprint.features.includes('audience-area')&&blueprint.openings.filter(o=>o.type==='entrance').length===1);
 assert(!blueprint.voxels.some(v=>v.operational||v.workingMechanics||v.commerce||v.job||v.shapeRotationStatus==='unresolved-symbolic'),'Functional or unresolved symbolic source needs its own exact receiver');
 assert(!blueprint.symbolicStairApproaches?.length,'Unverified stage stairs');
 const targets=readOriginalTradeRouteTargets(blueprint);assert.deepEqual(targets.map(t=>t.name),row.names);
 const [audience]=targets,rooms=blueprint.rooms.filter(r=>r.uses.includes('audience-area'));
 assert(rooms.some(({bounds:b})=>audience.x>=b.x0&&audience.x<=b.x1&&audience.z>=b.z0&&audience.z<=b.z1),'Audience target is outside its real authored room');
 const cells=new Map(blueprint.voxels.map(v=>[[v.x,v.y,v.z].join(),v]));
 for(const {x,y,z} of targets)assert(y===audience.y&&cells.get([x,y-1,z].join())?.kind==='floor'&&!cells.has([x,y,z].join())&&!cells.has([x,y+1,z].join()),'Unproved flat authored standing target');
 return audience;
}
export function theaterFastSourceChoices(blueprint,choices){
 if(blueprint.id==='r2:theater:enchanted-forest:medium:01'){
  assert.equal(choices?.length,2,'Exact authored stair source required');return choices;
 }
 assert(flatTheaterAudience(blueprint),'No exact flat theater fast role');
 assert(!choices?.length,'Unexpected stair role');return [];
}

export function compileTheaterFastRoute({world,road,walk,inside,audience,threshold,stairs=[],extraRoutes=[]}){
 const doorway=walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);
 const route=road.concat(doorway,inside.filter((p,i)=>i!==0||!p.every((n,j)=>Math.abs(n-doorway.at(-1)[j])<.04)));
 assert(same(route.at(-1),audience),'Full native route must end on actual authored spectator floor');
 const crossing=doorway.findIndex(p=>same(p.map(Math.floor),threshold.at));
 assert(crossing>0&&crossing<doorway.length-1,'Representative must cross actual authored door');
 const ground=doorway.slice(Math.max(0,crossing-2),crossing+2);
 const spectators=inside.slice(Math.max(0,inside.length-3));
 assert(spectators.length>=2,'Actual spectator route too short for fast mode; use full stock path');
 const native=replayStockGroundedStops(world,route,320);
 assert(native.ok,JSON.stringify(native.inward?.blocked||native.outward?.blocked));
 const interiorRoutes=extraRoutes.map(({name,points})=>{assert(same(points[0],audience));const proof=replayStockGroundedStops(world,points,320);assert(proof.ok,'Actual authored interior target refused '+name);return {name,points,proof};});
 const stairRoutes=stairs.map(stair=>{const points=stair.clear.forward;assert(Array.isArray(points)&&points.length>1&&same(points[0],stair.lower)&&same(points.at(-1),stair.upper));const compact=points.filter((v,i)=>i===0||i===points.length-1||v[1]!==points[i-1][1]||v[1]!==points[i+1][1]||[0,2].some(a=>Math.abs((v[a]-points[i-1][a])-(points[i+1][a]-v[a]))>.001));const proof=replayStockGroundedStops(world,compact,320);assert(proof.ok,'Actual stock stage stair movement refused '+JSON.stringify(proof.inward.blocked??proof.outward?.blocked));return {at:stair.at,points:compact,proof};});
 return {schema:'mythwrought.theater-fast-native-route.v1',route,routeSha256:hash(route),native,stairRoutes,interiorRoutes,
  segments:[{kind:'authored-door',points:ground},{kind:'authored-spectator-floor',points:spectators},...stairRoutes.map((s,i)=>({kind:'authored-stage-stair-'+i,points:s.points}))],
  authority:false};
}
function verifyNativeTrip(native,route){
 assert(native.ok&&native.routeSha256===hash(route)&&native.dt===1/60);
 for(const [run,points] of [[native.inward,route],[native.outward,route.toReversed()]]){assert(run.ok&&!run.blocked&&run.completed.length===points.length);for(const [i,v] of run.completed.entries()){assert.deepEqual(v.point,points[i]);assert(Math.abs(v.reached[1]-v.point[1])<=.025&&Math.hypot(v.reached[0]-v.point[0],v.reached[2]-v.point[2])<=.12);assert(Number.isSafeInteger(v.frames)&&v.frames>=0);}}
 assert.equal(native.frames,[...native.inward.completed,...native.outward.completed].reduce((s,p)=>s+p.frames,0));
}
export function verifyTheaterFastMovement({proof,report}){
 assert(proof.schema==='mythwrought.theater-fast-native-route.v1'&&proof.native.ok&&proof.authority===false);
 assert.equal(hash(proof.route),proof.routeSha256);
 assert.equal(proof.native.routeSha256,proof.routeSha256);
 for(const [run,points] of [[proof.native.inward,proof.route],[proof.native.outward,proof.route.toReversed()]]){
  assert(run.ok&&!run.blocked&&run.completed.length===points.length);
  for(const [i,v] of run.completed.entries()){assert.deepEqual(v.point,points[i]);assert(Math.abs(v.reached[1]-v.point[1])<=.025&&Math.hypot(v.reached[0]-v.point[0],v.reached[2]-v.point[2])<=.12);}
 }
 assert.equal(proof.native.frames,[...proof.native.inward.completed,...proof.native.outward.completed].reduce((s,p)=>s+p.frames,0));
 assert.deepEqual(report.route,proof.route);
 assert.equal(report.nativeRouteSha256,hash(proof));
 assert.equal(report.schema,'mythwrought.theater-fast-representative-browser.v1');
 assert.equal(report.segments.length,proof.segments.length);
 assert.equal(proof.interiorRoutes.length,report.mounted.extraRoutes.length);
 for(const [i,s] of proof.interiorRoutes.entries()){verifyNativeTrip(s.proof,s.points);assert.deepEqual([s.name,s.points],[report.mounted.extraRoutes[i].name,report.mounted.extraRoutes[i].points]);}
 assert.equal(proof.stairRoutes.length,report.mounted.stairs.length);
 for(const [i,s] of proof.stairRoutes.entries()){verifyNativeTrip(s.proof,s.points);assert.deepEqual(s.at,report.mounted.stairs[i].at);}
 for(const [i,segment] of report.segments.entries()){
  const expected=proof.segments[i];assert.deepEqual([segment.kind,segment.initialization],[expected.kind,'test-only-separate-grounded-start']);
  for(const [trip,points] of [[segment.inward,expected.points],[segment.outward,expected.points.toReversed()]]){
   assert(!trip.blocked&&trip.completed.length===points.length);
   for(const [j,{point,reached:p}] of trip.completed.entries()){
    assert.deepEqual(point,points[j]);assert(p.onGround&&p.creative===false&&p.seed===report.scope.seed&&Math.abs(p.feet-point[1])<=.025&&Math.hypot(p.x-point[0],p.z-point[2])<=.18);
   }
  }
 }
 assert.deepEqual(report.before,report.saved);assert.deepEqual(report.saved,report.cold);
 assert(report.ok&&report.settingsSave==='World edits verified and saved'&&report.originClosed==='ECONNREFUSED'&&!report.errors.length);
 return {state:'native-and-representative-movement-complete',admissionAuthority:false};
}

export function verifyTheaterFastSourceBound({blueprint,deposit,report,audience,choices}){
 const proof=report.mounted.fast;verifyTheaterFastMovement({proof,report});
 choices=theaterFastSourceChoices(blueprint,choices);
 const at=tradePlacementTransform(blueprint,deposit.plot);
 const expectedStairs=choices.map(c=>({at:at(c.at),asset:c.asset,numericId:16,orientation:(c.orientation+deposit.plot.turns)%4,variant:c.variant}));
 for(const state of [report.before,report.saved,report.cold])assert.deepEqual(state.stairs,expectedStairs);
 const center=p=>at([p.x+.5,p.y,p.z+.5],0),goal=center(audience);
 const targets=readOriginalTradeRouteTargets(blueprint).filter(t=>t.name!==audience.name);
 assert.deepEqual(proof.interiorRoutes.map(s=>s.name),targets.map(t=>t.name));
 for(const [i,s] of proof.interiorRoutes.entries()){assert.deepEqual(s.points[0],goal);assert.deepEqual(s.points.at(-1),center(targets[i]));}
 assert.deepEqual(proof.route.at(-1),goal);
 const doorway=report.mounted.walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);
 const route=report.mounted.road.concat(doorway,report.mounted.inside.filter((p,i)=>i!==0||!p.every((n,j)=>Math.abs(n-doorway.at(-1)[j])<.04)));assert.deepEqual(proof.route,route);
 const entrance=report.orientation.originalDoor;assert(blueprint.openings.filter(o=>o.type==='entrance').length===1);const originalDoor=blueprint.openings.find(o=>o.type==='entrance');assert.deepEqual(entrance,at([originalDoor.x,originalDoor.y,originalDoor.z]));
 const crossing=doorway.findIndex(p=>same(p.map(Math.floor),entrance));assert(crossing>0&&crossing<doorway.length-1);
 assert.deepEqual(proof.segments[0],{kind:'authored-door',points:doorway.slice(Math.max(0,crossing-2),crossing+2)});
 assert.deepEqual(proof.segments[1],{kind:'authored-spectator-floor',points:report.mounted.inside.slice(-3)});
 assert.equal(proof.stairRoutes.length,choices.length);
 for(const [i,c] of choices.entries()){const r=proof.stairRoutes[i];assert.deepEqual(r.at,expectedStairs[i].at);assert.deepEqual(r.points[0],at(c.lowerTarget,0));assert.deepEqual(r.points.at(-1),at(c.upperTarget,0));assert.deepEqual(proof.segments[i+2],{kind:'authored-stage-stair-'+i,points:r.points});}
 assert.equal(proof.segments.length,2+choices.length);
 const allNative=[...route,...proof.interiorRoutes.flatMap(r=>r.points),...proof.stairRoutes.flatMap(r=>r.points)];
 for(const p of report.targetedCoverage)assert(allNative.some(a=>same(a,p)));
 return {movementKind:'native-full-plus-installed-representative-v1',nativeRouteSha256:report.nativeRouteSha256,authority:false};
}
