import assert from 'node:assert/strict';
const keys=x=>{assert(Array.isArray(x)&&x.every(v=>typeof v==='string')&&new Set(x).size===x.length);return [...x].sort();};
const eq=(a,b)=>assert.deepEqual(keys(a),keys(b));
/** Pure receiving check on real actual frames and measured preview status.
 * Broad is not a coverage union; interior may omit offscreen pixels but not required local owners.
 * Support owners are independently derived by exact runtime physical apron, never counted as source. */
export function verifyInstitutionCaptureFrame({mode,sourceOwners,supportOwners,visibleSupport,frame,witness,budget,priorFrame,seat,expectedAspect,compositionComplete,receipt}){
 assert(['broad','interior'].includes(mode));const source=keys(sourceOwners),support=keys(supportOwners),required=keys(visibleSupport);
 assert(source.every(k=>!support.includes(k))&&required.every(k=>support.includes(k)));
 assert(Number.isSafeInteger(frame?.frame)&&frame.frame>priorFrame&&witness?.frame===frame.frame);
 const pose=frame.pose;assert(pose&&Object.hasOwn(pose,'seed')&&Number.isSafeInteger(pose.seed),'Raw frame missing actual world seed');assert.equal(pose.seed,receipt.scope.seed,'Raw frame world seed mismatch');assert(pose.onGround===true&&pose.creative===false,'Actual frame observer not grounded survival');assert(Number.isFinite(pose.x)&&Number.isFinite(pose.z)&&Math.hypot(pose.x-seat[0]-.5,pose.z-seat[2]-.5)<.025,'Actual frame horizontal seat mismatch');assert(Number.isFinite(pose.feet)&&Math.abs(pose.feet-seat[1])<.025,'Actual frame vertical seat mismatch');
 assert.equal(frame.camera.aspect,expectedAspect);assert(witness.ready&&witness.legal&&witness.aimed&&witness.fresh&&witness.healthy);
 for(const k of ['missing','pending','notDrawn','ineligible'])assert(Array.isArray(witness[k])&&!witness[k].length,'Incomplete actual '+k);
 assert(budget?.active&&budget.measured&&budget.budgetVerified&&budget.stagedBytes===0&&budget.residentBytes>0&&budget.residentBytes<=budget.residentByteLimit&&budget.peakBytes<=budget.residentByteLimit&&budget.residentOwners>=source.length+support.length);
 assert.deepEqual([budget.scope,budget.pairSha256,budget.manifestSha256,budget.sourceVersion],[receipt.scope,receipt.pairSha256,receipt.manifestSha256,receipt.sourceVersion]);
 eq(budget.sourceOwners,source);eq(budget.supportOwners??[],support);
 for(const k of [...source,...support])assert(frame.wanted.includes(k),'Unselected declared owner '+k);
 const onScreen=keys(witness.expected);assert(onScreen.length&&onScreen.every(k=>source.includes(k)&&frame.drawn.includes(k)));
 if(mode==='broad'){assert(compositionComplete===true&&!witness.offscreen.length);eq(onScreen,source);}
 for(const k of required)assert(frame.drawn.includes(k),'Visible support owner not drawn '+k);
 return {ready:true,mode,sourceOwners:source,supportOwners:support,visibleSupport:required,drawn:mode==='broad'?source:onScreen,frame:frame.frame};
}
