// AU2/AS4/AS6: candidate routes on existing GI2. No new store, physical write,
// power authority, schema migration or effective blessing policy.
import {knownLifecycle,blessingPolicy} from '../age-of-ancients/blessing-policy.mjs';
import {createContinuityCodec} from '../age-of-ancients/portable-continuity.mjs';
import {createSelectionBoundary} from '../age-of-ancients/portable-selection.mjs';
const token=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const keys=['worldId','profileId','generation'], kinds=['discover','connection','destroy','select'];
export function createCanonicalAncientsRoutes({scope,worldKey,actorId,readObservation,verifyObservation,verifyDelivery,verifyRemoval}={}){
 if(!scope||!keys.every(k=>token(scope[k]))||Object.keys(scope).length!==3||![worldKey,actorId].every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x))||![readObservation,verifyObservation,verifyDelivery,verifyRemoval].every(f=>typeof f==='function'))throw Error('Missing Ancients authority');
 const pinned=Object.freeze({...scope}), ps=Object.freeze({worldKey,actorId}),codec=createContinuityCodec(),selection=createSelectionBoundary();
 function validate(raw){try{if(typeof raw!=='string'||raw.length>65536)return false;const a=JSON.parse(raw);return typeof a.ancientsEncoded==='string'&&codec.encode(codec.decode(a.ancientsEncoded,ps),ps)===a.ancientsEncoded;}catch{return false;}}
 function plan(kind,q,raw){
  try{
   if(q?.source!=='ancients:'+kind||q.actorId!==actorId||!token(q.attemptId)||!token(q.sourceRevision)||!validate(raw))return null;
   const a=JSON.parse(raw),before=codec.decode(a.ancientsEncoded,ps),o=readObservation(q,raw);
   if(!o||!keys.every(k=>o[k]===pinned[k])||o.worldKey!==worldKey||o.actorId!==actorId||o.kind!==kind||o.attemptId!==q.attemptId||o.sourceRevision!==q.sourceRevision||!nat(o.shrineRevision))return null;
   const w=JSON.parse(JSON.stringify(o)),p=knownLifecycle.parseIdentity(w.identity);
   if(!p||p.worldKey!==worldKey||verifyObservation(w,q,raw)!==true)return null;
   const existing=before.records.find(r=>r.identity===w.identity),record=existing??knownLifecycle.create(worldKey,p.slug,p.cell);
   if(record.revision!==w.shrineRevision||record.destroyed)return null;
   const delivered=()=>w.delivery?.deliveryAuthorized===true&&verifyDelivery(w,q,raw)===true;
   const removed=()=>verifyRemoval(w,q,raw)===true;
   let after,claim;
   if(kind==='select'){
    if(!existing||w.physicalVisit!==true||w.connected!==true||w.powered!==true||!delivered()||w.slotRevision!==before.blessings.revision)return null;
    const cmd={kind:'select',shrineIdentity:record.identity,expectedShrineRevision:record.revision,expectedRevision:w.slotRevision,slot:w.slot,ownerValidated:true,physicalVisit:true};
    const picked=blessingPolicy.select(before.blessings,cmd,record);if(!picked.ok||!picked.changed)return null;
    after=selection.verifySelection(before,{...before,blessings:picked.state},ps,cmd);claim='ancients:select:'+w.slotRevision;
   }else{
    let cmd={identity:record.identity,expectedRevision:record.revision};
    if(kind==='discover'){if(w.physicalVisit!==true||w.naturalObservation!==true)return null;cmd={...cmd,kind:'discover',naturalObservation:true,physicalVisit:true};}
    if(kind==='connection'){if(!existing||typeof w.connected!=='boolean'||typeof w.powered!=='boolean'||(w.powered&&(!w.connected||!delivered())))return null;cmd={...cmd,kind:'observe-connection',ownerValidated:true,connected:w.connected,powered:w.powered};}
    if(kind==='destroy'){if(!removed())return null;cmd={...cmd,kind:'destroy',ownerValidated:true,naturalStatueDestroyed:true};}
    const result=knownLifecycle.apply(record,cmd);if(!result.ok)return null;
    after=codec.advance(before,{...before,records:[...before.records.filter(r=>r.identity!==record.identity),result.record]},ps);
    claim='ancients:'+kind+':'+p.slug+':'+p.cell.join('/')+':'+record.revision;
   }
   const state=JSON.stringify({...a,ancientsEncoded:codec.encode(after,ps)});
   if(!token(claim)||state.length>65536||!same(readObservation(q,raw),w)||verifyObservation(w,q,raw)!==true)return null;
   if(((kind==='select'||kind==='connection'&&w.powered)&&!delivered())||(kind==='destroy'&&!removed()))return null;
   return {claim,state,outcome:JSON.stringify({version:1,kind:'ancients:'+kind,identity:record.identity,shrineRevision:after.records.find(r=>r.identity===record.identity).revision,slotRevision:after.blessings.revision,slots:after.blessings.slots,effectsApplied:false})};
  }catch{return null;}
 }
 return Object.freeze({validate,routes:Object.freeze(kinds.map(kind=>Object.freeze({source:'ancients:'+kind,plan:(q,raw)=>plan(kind,q,raw)})))});
}
