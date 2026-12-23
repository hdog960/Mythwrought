import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {runPassiveAssessmentLifecycle,recoverPassiveAssessmentLock} from './passive-assessment-lifecycle.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const schema='mythwrought.ordinary-theater-review-plan.v1';
export async function prepareTheaterReviewPlan({ticketFile,ticketSha256,locations,out,planFile}){
 const plan={schema,ticketSha256,sites:locations.map(([request,native,live])=>({request:resolve(request),native:resolve(native),live:resolve(live)})),out:resolve(out)};
 const bytes=Buffer.from(JSON.stringify(plan)+'\n');
 await openTheaterReviewPlan({ticketFile,ticketSha256,planBytes:bytes,planSha256:sha(bytes)});
 await writeFile(planFile,bytes,{flag:'wx'});
 return sha(bytes);
}
export async function openTheaterReviewPlan({ticketFile,ticketSha256,planBytes,planSha256}){
 const ticketBytes=await readFile(ticketFile);
 assert.equal(sha(ticketBytes),ticketSha256);
 assert.equal(sha(planBytes),planSha256);
 const plan=JSON.parse(planBytes),ticket=JSON.parse(ticketBytes);
 assert.equal(plan.schema,schema);assert.equal(plan.ticketSha256,ticketSha256);
 assert.equal(plan.sites.length,2);assert.equal(ticket.siteSlots.length,2);
 const locations=[plan.out,plan.out+'.admission-state',...plan.sites.flatMap(s=>[s.request,s.native,s.live])];
 const keys=locations.map(p=>{assert.equal(resolve(p),p);return process.platform==='win32'?p.toLowerCase():p;});
 assert.equal(new Set(keys).size,keys.length,'Review paths must be distinct');
 for(const [i,site] of plan.sites.entries())assert.equal(sha(await readFile(site.request)),ticket.siteSlots[i].requestSha256);
 return plan;
}
export async function finishTheaterReview({plan,ticketSha256,planSha256,attempt,recoverToken,review}){
 const stateDir=plan.out+'.admission-state';
 if(recoverToken)return recoverPassiveAssessmentLock({stateDir,ticketSha256,planSha256,lockToken:recoverToken});
 const present=await Promise.all(plan.sites.map(s=>readFile(join(s.live,'ordinary-theater-installed-observation.json')).then(()=>true,e=>{
  if(e.code==='ENOENT')return false;throw e;
 })));
 if(!present.every(Boolean))return {state:'awaiting-installed-observations',ticketSha256,admitted:false,authority:false};
 const outcome=await runPassiveAssessmentLifecycle({stateDir,ticketSha256,planSha256,attempt,assess:async()=>{
  const out=plan.out+'.'+(attempt??'initial');
  await review(out);
  const bytes=await readFile(join(out,'review.json')),result=JSON.parse(bytes);
  assert.equal(result.state,'ready-for-independent-owner-review');
  assert.equal(result.ticketSha256,ticketSha256);
  assert.equal(result.authority,false);assert.equal(result.writerInvoked,false);
  const handoffSha256=sha(bytes);
  return {state:'ready-for-owner-review',authority:false,admitted:false,handoffSha256,
   eventSha256:sha(JSON.stringify({ticketSha256,planSha256,handoffSha256}))};
 }});
 if(!['ready-for-owner-review','already-assessed'].includes(outcome.state))return outcome;
 const ready=JSON.parse(await readFile(join(stateDir,'ready.json')));
 assert.deepEqual(ready.scope,{ticketSha256,planSha256});assert.equal(ready.authority,false);
 assert(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,39}$/.test(ready.attempt));
 const intakeDirectory=plan.out+'.'+ready.attempt,bytes=await readFile(join(intakeDirectory,'review.json'));
 assert.equal(sha(bytes),ready.handoffSha256);const packet=JSON.parse(bytes);
 return {...outcome,intakeDirectory,reviewSha256:ready.handoffSha256,frozenBuild:packet.frozenBuild,ownerReviewReadyAt:packet.ownerReviewReadyAt,authority:false,admitted:false};
}
