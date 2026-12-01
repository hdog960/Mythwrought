// S77: semantic hit uniqueness at the canonical owner, across both original
// starter routes. Exact historical recovery remains handled before the guard.
const ATTACKS=new Set(['mob:starter-nonlethal-hit','mob:starter-lethal-hit']);
const hit=q=>{try{const id=JSON.parse(q.evidence).hitId;return typeof id==='string'&&/^[A-Za-z0-9:._/-]{1,96}$/.test(id)?id:null;}catch{return null;}};
export function composeStarterHitUniqueness(ports){
 if(!ports?.base||typeof ports.additionalCommitGuard!=='function')throw Error('Missing canonical continuity guard');
 return {...ports,additionalCommitGuard(before,after,q){
  try{
   if(ATTACKS.has(q?.source)){
    const id=hit(q),a=JSON.parse(before),b=JSON.parse(after);
    if(!id||b.revision!==a.revision+1||a.receipts.some(r=>ATTACKS.has(r.request.source)&&(hit(r.request)===null||hit(r.request)===id)))return false;
   }
   return ports.additionalCommitGuard(before,after,q)===true;
  }catch{return false;}
 }};
}
