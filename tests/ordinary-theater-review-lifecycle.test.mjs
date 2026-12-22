import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {finishTheaterReview} from '../tools/civilization/ordinary-theater-review-lifecycle.mjs';

test('second installed marker launches one durable review; refusal allows fresh review only',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ordinary-theater-review-'));
 try{
  const plan={sites:[{live:join(root,'a')},{live:join(root,'b')}],out:join(root,'unsigned')};
  const ticketSha256='a'.repeat(64),planSha256='b'.repeat(64);
  let calls=0;
  const review=async out=>{
   calls++;await mkdir(out);
   if(calls===1)throw Error('stock refusal');
   await writeFile(join(out,'review.json'),JSON.stringify({state:'ready-for-independent-owner-review',ticketSha256,authority:false,writerInvoked:false}));
  };
  const finish=attempt=>finishTheaterReview({plan,ticketSha256,planSha256,attempt,review});
  for(const [i,site] of plan.sites.entries()){
   await mkdir(site.live);await writeFile(join(site.live,'ordinary-theater-installed-observation.json'),'{}');
   if(i===0){assert.equal((await finish()).state,'awaiting-installed-observations');assert.equal(calls,0);}
  }
  assert.equal((await finish()).state,'needs-stock-review');
  assert.equal((await finish()).state,'use-fresh-assessment-attempt');
  assert.equal((await finish('retry1')).state,'ready-for-owner-review');
  assert.equal((await finish('retry2')).state,'already-assessed');
  assert.equal(calls,2);
  const ready=JSON.parse(await readFile(join(plan.out+'.admission-state','ready.json')));
  assert.deepEqual(ready.scope,{ticketSha256,planSha256});
  assert.equal(ready.attempt,'retry1');assert.equal(ready.authority,false);
 }finally{await rm(root,{recursive:true,force:true});}
});
