import assert from'node:assert/strict';
/** Final receiving gate, never promote original failed aggregate to completed. */
export function verifyInstitutionSplitClosure({retained,closed,expectedPlan,manifest,priorRole}){
 assert(retained?.verifiedAtomicBroad===true&&retained.aggregatePriorRunClosed===false&&retained.views.length===2);
 assert(closed?.verified===true&&closed.admitted===false&&closed.visualOnly===true&&closed.priorRoleReplayed===false&&closed.priorSaveReplayed===false&&closed.saveInvoked===false&&closed.originClosed==='ECONNREFUSED','Missing complete independent interior custody');
 assert.deepEqual(closed.errors,[]);assert.deepEqual(closed.before,closed.afterVisual);assert.deepEqual(closed.before,retained.before);assert.deepEqual(closed.sourceCells,retained.sourceCells);
 assert.deepEqual([closed.scope,closed.plot,closed.pairSha256,closed.manifestSha256,closed.originalRoleReportSha256],[expectedPlan.scope,expectedPlan.plot,expectedPlan.pair,manifest,priorRole]);
 assert.deepEqual(closed.retainedBroad,retained);
 const v=closed.wholeVisual;assert(v?.visualOnly&&v.priorRoleReplayed===false&&v.priorSaveReplayed===false&&v.saveInvoked===false&&v.captures.length===1);
 const c=v.captures[0],wanted=expectedPlan.views[2];assert.equal(c.mode,'interior');assert.deepEqual(c.seat,wanted.seat);assert.deepEqual(c.target,wanted.target);assert.equal(c.sustained.length,4);assert(c.imageSha256&&c.restored?.freshFrames?.length===4);
 assert.deepEqual([v.scope,v.plot,v.pairSha256,v.manifestSha256],[expectedPlan.scope,expectedPlan.plot,expectedPlan.pair,manifest]);
 assert.deepEqual([v.sourceOwners,v.supportOwners],[expectedPlan.sourceOwners,expectedPlan.supportOwners]);
 return{verifiedSplitVisualOnly:true,retainedBroad:retained.views,interiorImageSha256:c.imageSha256,priorRoleUnchanged:true};
}
