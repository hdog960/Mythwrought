// AU2/AU11 one atomic guard across inherited health, Adventure and Divinity slots.
// All writer routes still require the exclusive canonical host's actual approval.
import {createAdventureCommitGuard} from '../age-of-discovery/adventure-commit-guard.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const slot=s=>s.divinityPending??null;
const occupied=s=>[s.healthPending,s.adventure?.pendingTrade,s.divinityPending].filter(x=>x!=null).length;
const effectKind=p=>p.action==='join'||p.action==='leave'?'switch':p.action;
export function createUnifiedPendingGuard({healthGuard,authorizeAdventure,adventureRoute,adventureHeadroom,authorizeDivinity,divinityHeadroom,divinityOwner,pendingPlans}={}){
 if(![healthGuard,authorizeAdventure,adventureRoute,adventureHeadroom,authorizeDivinity,divinityHeadroom,pendingPlans?.validPending].every(x=>typeof x==='function')||!divinityOwner)throw Error('Missing shared owner');
 const upstream=createAdventureCommitGuard({upstreamGuard:healthGuard,authorize:authorizeAdventure,route:adventureRoute,headroom:adventureHeadroom});
 return (before,after,q)=>{
  try{
   const a=JSON.parse(before),b=JSON.parse(after),s=JSON.parse(a.state),t=JSON.parse(b.state),p=slot(s),n=slot(t);
   if(occupied(s)>1||occupied(t)>1||!upstream(before,after,q))return false;
   const route=q?.source;
   const religion=['divinity-reserve','divinity','divinity-clear'].includes(route);
   if(!p&&!n)return !religion;
   if(!religion||!q||b.revision!==a.revision+1||authorizeDivinity(before,after,q)!==true)return false;
   if((p&&!pendingPlans.validPending(p,divinityOwner))||(n&&!pendingPlans.validPending(n,divinityOwner)))return false;
   const row=b.receipts.at(-1),o=JSON.parse(row.outcome);
   if(!p&&n){
    const extended=b.version===2&&b.acknowledgments.every(x=>x.through>=2048);
    return route==='divinity-reserve'&&n.pendingRevision===b.revision&&n.request.actorId===q.actorId&&
     same(t,{...s,divinityPending:n})&&o.kind==='divinity-pending'&&o.envelopeVersion===1&&o.pendingRevision===n.pendingRevision&&o.attemptId===n.request.attemptId&&same(o.pending,n)&&
     b.revision+2<=(extended?4096:2048)&&after.length+1000000<=(extended?4194304:2097152)&&divinityHeadroom(before,after,n)===true;
   }
   const reservation=a.receipts[p.pendingRevision-1],w=JSON.parse(reservation.outcome);
   if(reservation.request.source!=='divinity-reserve'||reservation.request.actorId!==p.request.actorId||w.kind!=='divinity-pending'||w.envelopeVersion!==1||w.pendingRevision!==p.pendingRevision||w.attemptId!==p.request.attemptId||!same(w.pending,p))return false;
   const result=a.receipts.find(e=>same(e.request,p.request));
   if(route==='divinity')return !result&&same(q,p.request)&&same(n,p)&&o.kind===effectKind(p);
   if(route!=='divinity-clear'||n!==null||q.actorId!==p.request.actorId||!same(t,{...s,divinityPending:null})||o.kind!=='divinity-pending-cleared'||o.pendingRevision!==p.pendingRevision||o.attemptId!==p.request.attemptId)return false;
   return result?result.revision===p.pendingRevision+1&&JSON.parse(result.outcome).kind===effectKind(p)&&o.status==='committed':a.revision===p.pendingRevision&&o.status==='denied';
  }catch{return false;}
 };
}
