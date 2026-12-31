import assert from'node:assert/strict';
import{fitAuthoredWorkerDoorways}from'../../src/civilization/worker-doorway-course.mjs';
import{tradePlacementTransform}from'../../src/civilization/trade-materializer.mjs';
import{traverseRetainedDescent}from'../../src/living-underworld/retained-switchback-descent-route.mjs';
import{collides}from'../../src/voxel.mjs';
import{waterImmersion}from'../../src/physics.mjs';
import{isDeepStrictEqual as same}from'node:util';
const coords=p=>[p.x,p.feet,p.z];
// Explicit registered single-door customer route only. Legacy family conventions and paired courses are untouched.
export function authoredSingleTradeCustomerCourse(registered,contract,plot){
 assert(registered&&!registered.paired&&registered.canonicalId===plot.canonicalId&&registered.sourceVersion===plot.sourceVersion&&contract.canonicalId===plot.canonicalId&&contract.sourceVersion===plot.sourceVersion&&plot.turns===0);
 assert(contract.entrances.length===1&&contract.entrances[0].road===true&&Array.isArray(registered.customerCourse)&&registered.customerCourse.length>1&&same(registered.customerCourse.at(-1),registered.publicCell));
 const points=[contract.entrances[0].at,...registered.customerCourse];assert(points.every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger)));return points;
}
export function validateMountedSingleTradeCustomerCourse({registered,contract,plot,publicCourse,ownerClear=()=>true}){
 const authored=authoredSingleTradeCustomerCourse(registered,contract,plot),{course,forward,reverse}=publicCourse;
 assert(Array.isArray(course)&&course.length===authored.length&&forward?.ok===true&&reverse?.ok===true&&forward.reached===course.length&&reverse.reached===course.length);
 for(const [i,p]of course.entries()){const expect=authored[i].map((x,k)=>x+plot.origin[k]);assert(coords(p).every(Number.isFinite)&&Math.abs(p.x-expect[0])<=.10000001&&p.feet===expect[1]&&Math.abs(p.z-expect[2])<=.10000001&&ownerClear(coords(p)),'changed or foreign single customer course');}
 return true;
}
// Run once in the already-mounted exact world, before the existing camera and paid steps. No placement, Save, road or worker replay.
export function captureMountedSingleTradeCustomerCourse({world,blueprint,registered,contract,plot,ownerClear=()=>true}){
 const authored=authoredSingleTradeCustomerCourse(registered,contract,plot),transform=tradePlacementTransform(blueprint,plot),local=authored.map(([x,y,z])=>[x+.5,y,z+.5]),doorways=contract.entrances.map(e=>({...e,plannedClosure:'pack2:020'}));
 const fit=fitAuthoredWorkerDoorways(world,{local,doorways,turns:plot.turns,at:transform,playerAt:p=>transform(p,0),certifiedEndpoints:true,check:([x,feet,z])=>!collides(world,x,feet,z)&&collides(world,x,feet-.002,z)&&waterImmersion(world,{x,feet,z})===0});
 assert(fit,'stock single customer doorway fit refused');const course=fit.map(([x,feet,z])=>({x:x-.5,feet,z:z-.5})),publicCourse={course,forward:traverseRetainedDescent(world,course),reverse:traverseRetainedDescent(world,course.toReversed())};validateMountedSingleTradeCustomerCourse({registered,contract,plot,publicCourse,ownerClear});return publicCourse;
}
