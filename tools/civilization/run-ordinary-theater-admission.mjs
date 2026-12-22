import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {compileOrdinaryTheaterTicket,verifyOrdinaryTheaterDispatch,verifyOrdinaryTheaterNative,
  verifyOrdinaryTheaterInstalled} from './ordinary-theater-admission-ticket.mjs';
import {ordinaryTheaterBrowserDependency} from './ordinary-theater-browser-dependency.mjs';
import {prepareTheaterReviewPlan,openTheaterReviewPlan,finishTheaterReview} from './ordinary-theater-review-lifecycle.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const started=performance.now(),[mode,builder,...args]=process.argv.slice(2);
if(mode==='--check-browser'){assert(!builder);console.log(JSON.stringify({browser:ordinaryTheaterBrowserDependency().identity,authority:false}));process.exit(0);}
assert(builder&&['--compile','--native','--install','--plan-review','--retry-review','--recover-review'].includes(mode));
const run=(file,argv)=>{
 const r=spawnSync(process.execPath,[file,...argv],{stdio:['ignore','inherit','inherit']});
 if(r.error)throw r.error;
 if(r.status!==0){process.exitCode=r.status??1;return false;}
 return true;
};
const openPlan=async(ticketFile,ticketSha256,file,planSha256)=>openTheaterReviewPlan({ticketFile,ticketSha256,planBytes:await readFile(file),planSha256});
const finish=async({ticketFile,ticketSha256,planSha256,plan,attempt,recoverToken})=>{
 const result=await finishTheaterReview({ticketSha256,planSha256,plan,attempt,recoverToken,review:async out=>{
  const {reviewOrdinaryTheaterAdmission}=await import('./review-ordinary-theater-admission.mjs');
  await reviewOrdinaryTheaterAdmission({builder,ticketFile,ticketSha256,plan,out});
 }});
 console.log(JSON.stringify(result));
 if(result.state==='needs-stock-review')process.exitCode=1;
};
if(mode==='--plan-review'){
 const [ticketFile,ticketSha256,request1,native1,live1,request2,native2,live2,out,planFile,...extra]=args;
 assert(planFile&&!extra.length);
 const planSha256=await prepareTheaterReviewPlan({ticketFile,ticketSha256,locations:[[request1,native1,live1],[request2,native2,live2]],out,planFile});
 console.log(JSON.stringify({planSha256,authority:false}));
}else if(mode==='--retry-review'||mode==='--recover-review'){
 const [ticketFile,ticketSha256,planFile,planSha256,token,...extra]=args;
 assert(token&&!extra.length&&(mode!=='--retry-review'||token!=='initial'));
 const plan=await openPlan(ticketFile,ticketSha256,planFile,planSha256);
 await finish({ticketFile,ticketSha256,planSha256,plan,...(mode==='--retry-review'?{attempt:token}:{recoverToken:token})});
}else if(mode==='--compile'){
 const [a,aSha,b,bSha,out,...extra]=args;assert(out&&(!extra.length||(extra.length===1&&extra[0]==='--fast-representative')),'BUILDER REQUEST1 SHA1 REQUEST2 SHA2 TICKET_OUT [--fast-representative]');
 const ticket=await compileOrdinaryTheaterTicket({builder,requests:[{bytes:await readFile(a),sha256:aSha},{bytes:await readFile(b),sha256:bSha}],...(extra.length&&{movementPolicy:'native-full-plus-installed-representative-v1'})});
 const bytes=Buffer.from(JSON.stringify(ticket)+'\n');await writeFile(out,bytes,{flag:'wx'});
 console.log(JSON.stringify({ticketSha256:sha(bytes),admitted:false}));
}else{
 const [ticketFile,ticketSha256,slot,requestFile,requestSha256,native,trial,planFile,planSha256,...extra]=args;
 assert(native&&['0','1'].includes(slot)&&!extra.length&&(mode==='--native'?!trial:Boolean(trial&&planFile&&planSha256)),
  'BUILDER TICKET TICKET_SHA SLOT REQUEST REQUEST_SHA NATIVE_DIR [NEW_INSTALLED_DIR PLAN PLAN_SHA]');
 const binding=await verifyOrdinaryTheaterDispatch({builder,ticketBytes:await readFile(ticketFile),ticketSha256,slotIndex:Number(slot),
  requestBytes:await readFile(requestFile),requestSha256});
 ordinaryTheaterBrowserDependency();
 if(mode==='--native'){
  const remaining=Math.floor(90000-(performance.now()-started));
  if(remaining<1){console.log(JSON.stringify({state:'site-timed-out',authority:false}));process.exitCode=124;}
  else if(run('tools/civilization/prepare-initial-prestige.mjs',['--deadline-ms='+remaining,requestFile,requestSha256,native,'--pending-theater',builder])){
   const pair=await readFile(join(native,'ordinary-theater.json')),summary=await readFile(join(native,'summary.json'));
   const deposit=verifyOrdinaryTheaterNative(binding,pair,summary);
   await writeFile(join(native,'ordinary-theater-native-deposit.json'),JSON.stringify(deposit,null,2)+'\n',{flag:'wx'});
   console.log(JSON.stringify({state:'native-deposited-awaiting-installed',...deposit}));
  }
 }else{
  const plan=await openPlan(ticketFile,ticketSha256,planFile,planSha256);
  assert.deepEqual(plan.sites[Number(slot)],{request:resolve(requestFile),native:resolve(native),live:resolve(trial)});
  const pairFile=join(native,'ordinary-theater.json'),summaryFile=join(native,'summary.json');
  const deposit=verifyOrdinaryTheaterNative(binding,await readFile(pairFile),await readFile(summaryFile));
  assert.deepEqual(JSON.parse(await readFile(join(native,'ordinary-theater-native-deposit.json'))),deposit);
  const launcher=resolve('tests/civ-ordinary-theater-admission-browser.mjs');
  if(run(launcher,[pairFile,deposit.ordinarySha256,requestFile,summaryFile,deposit.summarySha256,builder,binding.ticket.build.seal,trial,...(binding.ticket.obligations.movementPolicy?['--fast-representative']:[])])){
   const report=await readFile(join(trial,'report.json'));
   assert.equal(JSON.parse(report).executedLauncherSha256,sha(await readFile(launcher)));
   const visuals=Object.fromEntries(await Promise.all(['front','inside','returned'].map(async name=>[name,await readFile(join(trial,name+'.png'))])));
   const observed=verifyOrdinaryTheaterInstalled(binding,deposit,report,visuals);
   await writeFile(join(trial,'ordinary-theater-installed-observation.json'),JSON.stringify(observed,null,2)+'\n',{flag:'wx'});
   console.log(JSON.stringify({state:'installed-observed',...observed}));
   await finish({ticketFile,ticketSha256,planSha256,plan});
  }
 }
}
