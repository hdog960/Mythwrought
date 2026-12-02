import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planEconomicTransfer} from '../src/age-of-discovery/economic-transfer.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const frame={scope,mode:"survival",active:true,authorized:true,currencyRef:"fixture:currency",policyRevision:"p1",sourceRevision:"s1",sourceRef:"fixture:source",fundRef:"fixture:fund",aggregateRevision:3,playerBalance:20,fundBalance:100,units:15,kind:"acquisition",claimed:false,semanticId:"fixture:activity",activity:"quest",sourceCommitted:true,sourceReviewOnly:false,sourceReceiptId:"gi2:2"};
 const q={scope,attemptId:"a1",currencyRef:frame.currencyRef,policyRevision:frame.policyRevision,sourceRevision:frame.sourceRevision,sourceRef:frame.sourceRef,fundRef:frame.fundRef,expectedAggregateRevision:3,expectedUnits:15,kind:"acquisition"};
 const p=(r=q,f=frame,v=()=>true)=>planEconomicTransfer(r,f,v);
 assert(p().plan.playerDelta===15&&p().plan.fundDelta===-15,"funded acquisition");assert(!p(q,{...frame,fundBalance:14}).ok,"no mint");assert(!p(q,{...frame,sourceReviewOnly:true}).ok,"review only");assert(!p(q,{...frame,activity:"trade"}).ok,"no trade award");assert(!p(q,{...frame,claimed:true}).ok,"semantic replay");assert(!p({...q,expectedAggregateRevision:2}).ok,"stale aggregate");
 assert(!p(q,{...frame,playerBalance:Number.MAX_SAFE_INTEGER}).ok,"overflow");
 const sink={...frame,kind:"sink",serviceRef:"fixture:service",accessible:true,confirmed:true};const sq={...q,kind:"sink"};
 assert(p(sq,sink).plan.playerDelta===-15&&p(sq,sink).plan.fundDelta===15,"funded sink");assert(!p(sq,{...sink,playerBalance:14}).ok,"insufficient balance");assert(!p(sq,{...sink,confirmed:false}).ok,"explicit confirmation");assert(!p(sq,{...sink,accessible:false}).ok,"access");assert(!p(q,frame,()=>false).ok,"owner denial");
 const mutation={...frame};assert(!p(q,mutation,()=>{mutation.units=1;return true}).ok,"mutation");
}
test('finite owner-backed acquisition and sink transfers',()=>tests((ok,msg)=>assert.ok(ok,msg)));
