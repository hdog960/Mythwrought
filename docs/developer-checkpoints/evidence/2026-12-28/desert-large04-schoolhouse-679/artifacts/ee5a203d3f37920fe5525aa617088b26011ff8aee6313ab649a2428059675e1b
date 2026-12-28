import assert from'node:assert/strict';
/** Reviewed fresh long-route trace, optional for legacy reports. The stock
 * role verifier independently reconstructs the exact fitted targets. */
export function verifySchoolObservedLongRoute(report,route){
 assert(Array.isArray(route)&&route.length>65&&route.length<128);assert(report?.realWalking?.completed?.length===route.length-1);const t=report.realWalking,targets=route.slice(1),b=t.batches;
 const close=(p,s)=>p?.onGround&&!p.creative&&p.seed===report.scope.seed&&Math.hypot(p.x-s[0],p.z-s[2])<.14&&Math.abs(p.feet-s[1])<.025;
 assert(Array.isArray(b)&&b.length===Math.ceil(targets.length/64));assert.deepEqual(t.completed.map(x=>x.point),targets);let i=0;
 for(const [index,x]of b.entries()){const exact=targets.slice(i,i+64),last=exact.at(-1);assert.deepEqual([x.index,x.first,x.last,x.requested,x.completed],[index,exact[0],last,exact.length,exact.length]);assert(close(x.before,route[i]));assert.deepEqual(x.after,t.completed[i+exact.length-1].reached);assert(close(x.after,last));for(const h of t.completed.slice(i,i+exact.length))assert(close(h.reached,h.point));i+=exact.length;}
 assert.equal(i,targets.length);assert(!t.blocked);return true;
}
