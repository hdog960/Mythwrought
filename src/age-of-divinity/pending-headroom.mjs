function makeHeadroom(){
 // A read-only admission check over the actual GI2 decoder. No budget is
 // invented here: the shared owner must supply and enforce a reserved budget.
 function check(snapshot,request,rawState,host,transition,budget){
  try{
   if(!snapshot?.ok||typeof snapshot.raw!=="string"||!Number.isSafeInteger(snapshot.revision)||request.expectedRevision!==snapshot.revision||host.verifySnapshot(snapshot)!==true)return false;
   const checked=transition(snapshot.raw,{kind:"snapshot"},host.gi).result;
   if(!checked.ok||checked.raw!==snapshot.raw||checked.revision!==snapshot.revision)return false;
   const r=JSON.parse(checked.raw);
   if(r.state!==rawState||!budget||budget.receipts!==3||!Number.isSafeInteger(budget.maxAdditionalChars)||budget.maxAdditionalChars<1||budget.maxAdditionalChars>4*1024*1024)return false;
   const extended=r.version===2&&Array.isArray(r.acknowledgments)&&r.acknowledgments.length>0&&r.acknowledgments.every(a=>a.through>=2048);
   const limit=extended?4096:2048,bytes=(extended?4:2)*1024*1024;
   if(r.revision+budget.receipts>limit||checked.raw.length+budget.maxAdditionalChars>bytes)return false;
   // Owner must verify the budget is an actual conservative bound for reserve,
   // effect and clear (including state delta) and protect it from other writers.
   return host.verifyReservedBudget(Object.freeze({...budget}),Object.freeze({...request}),checked.raw)===true;
  }catch{return false}
 }
 return check;
}
export const verifyReligionPendingHeadroom=makeHeadroom();
