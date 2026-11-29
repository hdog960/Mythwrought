// Targeted actual browser qualification; execute separately, never on a production origin.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const origin=process.env.GI_TEST_ORIGIN??'http://127.0.0.1:4173';
for(const engine of [chromium,webkit]){
 const browser=await engine.launch({headless:true});
 try{
  const ctx=await browser.newContext(),page=await ctx.newPage();await page.goto(origin+'/');
  const result=await page.evaluate(async()=>{
   const {openGameplayTransactions}=await import('/src/age-of-integration/gameplay-transactions.mjs');
   const scope={worldId:'fixture-world',profileId:'fixture-profile',generation:'fixture-generator'},actorId='fixture-actor';
   let active=true;
   const opts={indexedDB,scope,readContext:()=>({...scope,actorId,mode:'survival',active,writable:true}),canInitialize:()=>true,initialState:'0',validateState:s=>/^[0-9]{1,3}$/.test(s),plan:(q,s)=>({claim:q.evidence,state:String(Number(s)+1),outcome:'fixture-mutation'})};
   const a=await openGameplayTransactions(opts),b=await openGameplayTransactions(opts);
   const req={actorId,source:'fixture:owner',sourceRevision:'v1',attemptId:'a1',expectedRevision:0,evidence:'claim1'};
   if(!(await a.initialize()).ok)throw Error('init');
   const competing={...req,attemptId:'a2',evidence:'claim2'};
   const race=await Promise.all([a.commit(req),b.commit(competing)]);
   if(race.filter(x=>x.ok).length!==1||race.filter(x=>x.reason==='stale-revision').length!==1)throw Error('atomic race');
   const won=race[0].ok?req:competing;
   a.close();b.close();
   const reopened=await openGameplayTransactions(opts);
   const recovered=await reopened.recover(won),replay=await reopened.commit(won),state=await reopened.read();
   active=false;const denied=await reopened.commit({...req,attemptId:'a3',expectedRevision:1,evidence:'claim3'});reopened.close();
   return {recovered:recovered.ok&&recovered.replayed,replay:replay.ok&&replay.replayed,revision:state.revision,state:state.state,denied:denied.reason};
  });
  assert.deepEqual(result,{recovered:true,replay:true,revision:1,state:'1',denied:'context'});console.log(engine.name(),result);
  await ctx.close();
 }finally{await browser.close();}
}
