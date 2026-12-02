// AD3 boss contracts consume canonical GI2 and existing FD recovery; no receipt minting or new storage. Owner snapshot authentication mandatory.
export function dungeonContractCatalog(){
 return [{id:"discovery:quest:dungeon-champion",version:1,name:"Dungeon Champion",description:"Defeat a verified dungeon boss.",repeatable:true,prerequisites:[],stages:[[{id:"discovery:objective:dungeon-champion",kind:"hunt-settled",sourceRef:"discovery:source:natural-wildlife",target:1,optional:false}]]}].map(d=>({...d,stages:[[{...d.stages[0][0],kind:"dungeon-boss-settled",sourceRef:"discovery:source:dungeon-boss"}]]}));
}

export function readDungeonContractReceipt({raw,host,actorId,revision,transition,settlement,progression,verifySnapshot}){
 const fail=reason=>({ok:false,reason});
 try{
 const snapshot=transition(raw,{kind:"snapshot"},host).result;
 if(!snapshot.ok||snapshot.raw!==raw||!Number.isSafeInteger(revision)||revision<1||revision>snapshot.revision||verifySnapshot(snapshot,host.scope,actorId)!==true)return fail("unverified-snapshot");
 const view=settlement.recover(raw,host,actorId);
 if(!view||view.revision!==snapshot.revision)return fail("invalid-terminal-view");
 const page=transition(raw,{kind:"receiptPage",actorId,afterRevision:revision-1,limit:1},host).result;
 const e=page.receipts?.[0];
 if(!page.ok||page.highWater!==snapshot.revision||!e||e.revision!==revision||e.request.source!=="fd:defeat"||e.request.actorId!==actorId)return fail("not-defeat");
 if(typeof view.verifyReceipt!=="function"||view.verifyReceipt(e)!==true)return fail("unverified-defeat-row");
 const o=JSON.parse(e.outcome),rec=o.receipt;
 const row=progression.rows.find(r=>r.id===rec?.encounterId&&r.kind==="boss");
 if(o.kind!=="dungeon-defeat"||!row||rec.status!=="committed"||rec.outcome!=="defeated"||rec.receiptId!=="gi2:"+revision||rec.operationId!==progression.operationId(row.id)||!Array.isArray(rec.actorIds)||rec.actorIds.length!==row.actorIds.length||!row.actorIds.every((id,i)=>rec.actorIds[i]===id&&view.terminal(id,row.id)===true))return fail("not-verified-boss");
 return {ok:true,receipt:{scope:{...host.scope,actorId},id:rec.receiptId,revision,sourceRevision:e.request.sourceRevision,semanticId:e.claim,kind:"dungeon-boss-settled",sourceType:"dungeon-boss",committed:true,reviewOnly:false}};
 }catch{return fail("unavailable");}
}
