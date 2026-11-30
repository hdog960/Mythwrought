// Candidate consumer of owner-authenticated GI2 pages; no independent storage or receipt authority. Entire Adventure substate supplied by host, no silent pruning.
import {routeAdventureReceipt} from './quest-routing.mjs';
import {validateCompleteRuns} from './run-validation.mjs';
export function planReceiptPage(scope,state,page,host){
 const fail=reason=>({ok:false,reason});
 try{
 const originalState=JSON.stringify(state),originalPage=JSON.stringify(page),originalScope=JSON.stringify(scope);
 const unchanged=()=>JSON.stringify(state)===originalState&&JSON.stringify(page)===originalPage&&JSON.stringify(scope)===originalScope;
 const nat=n=>Number.isSafeInteger(n)&&n>=0;
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>tok(a[k])&&a[k]===b[k]);
 if(!same(scope,state?.scope)||!nat(state.cursor)||!nat(state.revision)||state.revision===Number.MAX_SAFE_INTEGER||!Array.isArray(state.claims)||state.claims.length>512||!Array.isArray(state.runs)||state.runs.length>32||!page||page.ok!==true||page.afterRevision!==state.cursor||!nat(page.highWater)||!nat(page.nextRevision)||page.nextRevision<=state.cursor||page.nextRevision>page.highWater||page.nextRevision-state.cursor>64||page.hasMore!==(page.nextRevision<page.highWater)||!Array.isArray(page.receipts)||page.receipts.length>64||host.verifyPage(page,scope)!==true||host.verifyCompleteState(state,scope)!==true)return fail("unverified-page-or-state");
 if(!unchanged()||!validateCompleteRuns(scope,state.runs,()=>true))return fail("invalid-state");
 const claims=new Set();
 const key=(a,b)=>JSON.stringify([a,b]);
 for(const c of state.claims){if(!tok(c.sourceType)||!tok(c.semanticId)||claims.has(key(c.sourceType,c.semanticId)))return fail("invalid-claims");claims.add(key(c.sourceType,c.semanticId));}
 let runs=state.runs,history=[...state.claims],last=state.cursor;
 const additions=[];
 for(const row of page.receipts){
 if(!nat(row?.revision)||row.revision<=last||row.revision>page.nextRevision||row.request?.actorId!==scope.actorId)return fail("unordered-receipts");
 last=row.revision;
 const result=host.classifyReceipt(row,scope);
 if(result?.kind==="irrelevant"&&host.verifyIrrelevant(row,scope)===true)continue;
 if(result?.kind!=="adventure"||!result.receipt||result.receipt.revision!==row.revision||!same(scope,result.receipt.scope)||host.verifyNormalized(row,result.receipt,scope)!==true)return fail("unclassified-receipt");
 const receipt=result.receipt;
 if(!tok(receipt.id)||!tok(receipt.sourceRevision)||!tok(receipt.sourceType)||!tok(receipt.semanticId)||receipt.committed!==true||receipt.reviewOnly!==false)return fail("invalid-normalized-receipt");
 if(!unchanged())return fail("changed-input");
 const k=key(receipt.sourceType,receipt.semanticId);
 if(claims.has(k)){
 const probe=routeAdventureReceipt(scope,receipt,[],{verifyReceipt:r=>r===receipt,readSemanticClaim:()=>({known:false,revision:state.revision}),verifyClaimState:()=>true,verifyRun:()=>true});
 if(!probe.ok)return fail(probe.reason);
 continue;
 }
 if(history.length>=512)return fail("claim-capacity");
 const p=routeAdventureReceipt(scope,receipt,runs,{verifyReceipt:r=>r===receipt,readSemanticClaim:()=>({known:false,revision:state.revision}),verifyClaimState:()=>true,verifyRun:(r,s)=>host.verifyDerivedRun(r,s)===true});
 if(!p.ok)return fail(p.reason);
 const update=new Map(p.plan.updates.map(u=>[JSON.stringify([u.questId,u.attempt]),u.nextQuest]));
 runs=runs.map(r=>({...r,run:update.get(JSON.stringify([r.definition.id,r.run.attempt]))??r.run}));
 const claim={sourceType:receipt.sourceType,semanticId:receipt.semanticId};
 history.push(claim);claims.add(k);additions.push(claim);
 }
 if(!unchanged())return fail("changed-input");
 const next={...state,revision:state.revision+1,cursor:page.nextRevision,claims:history,runs};
 if(JSON.stringify(next).length>48000)return fail("adventure-state-budget");
 return {ok:true,plan:{expectedRevision:state.revision,expectedCursor:state.cursor,highWater:page.highWater,additions,next}};
 }catch{return fail("unavailable");}
}
