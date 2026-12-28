import assert from 'node:assert/strict';
/** Read-only access expansion. Call only after exact native and original
 * merchant identity are already authenticated. Never issues authorization;
 * caller must compare the entire derived geometry to signed current scope. */
export function verifiedMerchantInteriorAccess(accepted,occupation){
 const i=accepted.interiors;
 assert(i?.role===occupation&&Array.isArray(i.pairedPublicCourses)&&i.pairedPublicCourses.length===2,'Missing exact paired public access');
 const result=[];
 for(const route of [i.publicCourse,...i.pairedPublicCourses]){
  assert(route?.forward?.ok===true&&route.reverse?.ok===true&&Array.isArray(route.course)&&route.course.length>0,'Unverified native public movement');
  for(const v of route.course){assert([v.x,v.feet,v.z].every(Number.isFinite)&&Number.isSafeInteger(v.feet));result.push([Math.floor(v.x+.5),v.feet,Math.floor(v.z+.5)]);}
 }
 assert(Array.isArray(i.nativeWorkday?.route)&&i.nativeWorkday.route.length>0);
 assert.deepEqual(i.nativeWorkday.route,accepted.shiftPlan?.course,'Changed native worker route');
 for(const v of i.nativeWorkday.route){assert(v.length===3&&v.every(Number.isFinite));result.push(v.map(Math.floor));}
 return result;
}
export function assertExactMerchantAccess(actual,signed){assert.deepEqual(actual,signed,'Full signed native access mismatch');return true;}

/** Historical public-only receipts predate publicApproachCourse and shiftPlan.
 * This is not a worker qualification; caller must already have verified the
 * immutable stock paid workday and must compare the resulting signed full scope. */
export function verifiedLegacyMerchantPublicAccess(accepted,occupation){
 assert(accepted.publicApproachCourse===undefined&&accepted.shiftPlan===undefined,'Not historical public-only native proof');
 const i=accepted.interiors,pc=i?.publicCourse;
 assert(i?.role===occupation&&pc?.forward?.ok===true&&pc?.reverse?.ok===true&&Array.isArray(pc.course)&&pc.course.length>0,'Missing historical bidirectional public proof');
 return pc.course.map(v=>{assert([v.x,v.feet,v.z].every(Number.isFinite)&&Number.isSafeInteger(v.feet));return[Math.floor(v.x),v.feet,Math.floor(v.z)];});
}