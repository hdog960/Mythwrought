import test from'node:test';import assert from'node:assert/strict';import{verifySchoolWalkObserver,walkSchoolObserved,verifySchoolRouteChunks,walkSchoolObservedRoute}from'../tools/civilization/school-walk-guard.mjs';
const player={evaluate:fn=>fn({read(){},readiness(){}})},page={keyboard:{up:async()=>{}}};
test('actual observer interface and sixth argument passed untouched',async()=>{assert(await verifySchoolWalkObserver(player));const r=await walkSchoolObserved(page,[[1,2,3]],0,25,true,player,{walk:async(...a)=>{assert.equal(a[5],player);return{completed:a[1]};}});assert.equal(r.completed.length,1);});
test('legacy index array and missing actual method rejected before movement',async()=>{await assert.rejects(verifySchoolWalkObserver([1,2]),/obsolete tight-index/);await assert.rejects(verifySchoolWalkObserver({evaluate:fn=>fn({})}),/invalid actual walk observer/);});
test('unresolved movement rejects at watchdog and releases W',async()=>{let released=false;await assert.rejects(walkSchoolObserved({keyboard:{up:async()=>{released=true;}}},[[1,2,3]],0,1,true,player,{walk:()=>new Promise(()=>{}),watchdogGraceMs:3}),/watchdog/);assert(released);});

const route=Array.from({length:66},(_,i)=>[i+.5,12,5.5]),chunks=[route.slice(1,65),route.slice(65)],pose=p=>({x:p[0],feet:p[1],z:p[2],onGround:true,creative:false,seed:1});
test('bounded exact long route proves 64+1, continuous grounded boundary, single observer and deadline',async()=>{
 assert(verifySchoolRouteChunks(route,chunks));let now=pose(route[0]),calls=[],released=0;
 const p={keyboard:{up:async()=>released++}},walk=async(...args)=>{assert.equal(args[5],player);assert.equal(args[0],p);calls.push({targets:args[1],remaining:args[3]});const completed=args[1].map(point=>({point,reached:pose(point)}));now=completed.at(-1).reached;return{completed};};
 const result=await walkSchoolObservedRoute(p,route,0,1000,true,player,{walk,readPose:async()=>now});
 assert.deepEqual(result.completed.map(x=>x.point),route.slice(1));assert.deepEqual(calls.map(x=>x.targets.length),[64,1]);assert(calls[1].remaining<=calls[0].remaining);assert.deepEqual(result.batches[0].after,result.batches[1].before);assert.equal(released,2);
});
test('wrong split, omitted, duplicate, reordered, overcap and discontinuous target refused',()=>{
 for(const b of [[route.slice(1)],[route.slice(1,64),route.slice(65)],[route.slice(1,65),route.slice(64)],[[...chunks[0]].reverse(),chunks[1]]])assert.throws(()=>verifySchoolRouteChunks(route,b));
 const broken=structuredClone(route);broken[64][0]+=4;assert.throws(()=>verifySchoolRouteChunks(broken,[broken.slice(1,65),broken.slice(65)]),/Discontinuous/);
});
test('blocked chunk never dispatches second and forged/ungrounded endpoint refused',async()=>{
 let count=0;const p={keyboard:{up:async()=>{}}};
 const r=await walkSchoolObservedRoute(p,route,0,1000,true,player,{readPose:async()=>pose(route[0]),walk:async()=>{count++;return{completed:[],blocked:{reason:'actual collision'}}}});
 assert.equal(count,1);assert.equal(r.blocked.reason,'actual collision');
 await assert.rejects(walkSchoolObservedRoute(p,route,0,1000,true,player,{readPose:async()=>pose(route[0]),walk:async(...a)=>({completed:[{point:a[1][0],reached:{...pose(a[1][0]),onGround:false}}]})}),/Unmeasured/);
 let first=true,now=pose(route[0]);await assert.rejects(walkSchoolObservedRoute(p,route,0,1000,true,player,{readPose:async()=>first?now:{...now,x:now.x+1},walk:async(...a)=>{first=false;let completed=a[1].map(point=>({point,reached:pose(point)}));now=completed.at(-1).reached;return{completed};}}),/boundary/);
});