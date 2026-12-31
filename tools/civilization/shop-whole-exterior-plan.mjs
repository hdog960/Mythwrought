import{prepareReviewedShopPhysicalLocalCells}from'./prestige-reviewed-trade-physical-projection.mjs';
import assert from'node:assert/strict';import{createHash}from'node:crypto';
import{generalStoreSources}from'../../src/civilization/original-general-store.mjs';
import{recheckForegroundExteriorPlan}from'./prestige-foreground-clear-exterior.mjs';
import{sourceOwnerKeys}from'../../tests/helpers/civ-prestige-visual-views.mjs';
import{fullSourceEnvelope}from'./source-composition-screen.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
/** Explicit qualification-only capture plan. The normal stock union refusal remains
 * exactly as forecast; all-source projected views become eligible only for the
 * independently guarded preview runner, which must prove every actual draw. */
export async function validateShopWholeExteriorPlan(plan,{scope,plot,blueprint,manifestSha256,pairSha256,nativeReportSha256}){
 const source=generalStoreSources.find(x=>x.canonicalId===plot.canonicalId&&x.sourceVersion===plot.sourceVersion);assert(source&&plot.turns===0);const payload=source.payloadSha256??source.sourceVersion;assert.equal(hash(blueprint),payload);const rows=(await prepareReviewedShopPhysicalLocalCells(blueprint,plot.sourceVersion)).map(q=>({at:q.map((v,i)=>v+plot.origin[i])})),owners=sourceOwnerKeys(rows),f=plan.foregroundProof;assert.equal(plan.schema,'mythwrought.shop-whole-exterior-plan.v1');assert(plan.visualOnly===true&&plan.explicitPreview===true&&plan.normalUnionAccepted===f.ready);assert.equal(hash(blueprint),payload);
 assert.deepEqual([plan.scope,plan.plot,plan.sourceVersion,plan.sourcePayloadSha256,plan.manifestSha256,plan.pairSha256,plan.nativeReportSha256,plan.owners,plan.views,plan.uncovered,plan.aspect],[scope,plot,plot.sourceVersion,payload,manifestSha256,pairSha256,nativeReportSha256,owners,f.views,f.uncovered,1252/595]);
 assert.deepEqual([f.plot,f.manifestSha256,f.pairSha256,f.nativeSha256,f.viewport,f.aspect,f.owners,f.rowsSha256],[plot,manifestSha256,pairSha256,nativeReportSha256,{width:1252,height:595},1252/595,owners,hash(rows)]);
 assert(f.candidateOnly&&!f.geometryMutation&&!f.verified&&!f.installed&&f.views.length===2);
 assert(f.ready?f.uncovered.length===0:f.reason==='targeted-owner-supplement-required'&&f.uncovered.length>0);
 for(const v of f.views){assert(!v.kind&&fullSourceEnvelope(v.compositionEnvelope)&&v.foreground.clear===v.foreground.total&&v.foreground.total>0);assert.deepEqual([...v.visible].sort(),owners);assert(v.countable.length>0&&new Set([...v.countable,...v.ineligible]).size===owners.length&&owners.every(k=>v.countable.includes(k)||v.ineligible.includes(k)));assert(f.uncovered.every(k=>v.ineligible.includes(k)));}
 assert.deepEqual(plan.limits,{totalOwners:53,upperOwners:16,residentBytes:48*1024*1024});return {plan,rows,owners};
}
export function validateShopWholeExteriorSeats(world,{plan,rows}){const f=plan.foregroundProof;return recheckForegroundExteriorPlan(world,rows,f,{viewport:f.viewport,plot:plan.plot,manifestSha256:plan.manifestSha256,pairSha256:plan.pairSha256,nativeSha256:plan.nativeReportSha256,strictWholeSourcePerView:f.strictWholeSourcePerView===true});}
