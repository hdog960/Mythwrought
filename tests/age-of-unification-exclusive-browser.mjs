// AU2 native browser storage test. Run ONLY on a disposable loopback browser profile.
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {healthReservationEvidence,healthClearanceEvidence} from '../src/age-of-integration/health-reservation.mjs';
export async function runExclusiveBrowserQualification(){
 if(!['localhost','127.0.0.1'].includes(location.hostname)||!isSecureContext||!navigator.locks||!indexedDB)throw Error('Disposable secure loopback browser required');
 const peer=window.open('about:blank','_blank');
 if(!peer||peer===window||!peer.navigator.locks||!peer.indexedDB)throw Error('Second same-origin browser document required');
 const scope={worldId:'au26-browser-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='fixture-player';
 let assertions=0,first=null,second=null,third=null;
 const eq=(a,b)=>{assertions++;if(!Object.is(a,b))throw Error('assert '+assertions+': '+JSON.stringify([a,b]));};
 const q=(source,attemptId,expectedRevision,evidence='')=>({actorId,source,sourceRevision:'initial',attemptId,expectedRevision,evidence});
 const ports=s=>({base:{scope:s,readContext:()=>({...s,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({health:{healthRevision:'initial'},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,counter:0}),validateState:raw=>!!JSON.parse(raw).health},lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'craft:browser-fixture',plan:(request,raw)=>({claim:'browser:'+request.attemptId,state:JSON.stringify({...JSON.parse(raw),counter:JSON.parse(raw).counter+1}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}});
 const open=(w,s=scope)=>openExclusiveGameplayWorld({locks:w.navigator.locks,indexedDB:w.indexedDB,ports:ports(s)});
 const rejected=async p=>{try{const x=await p;await x.close();return false;}catch{return true;}};
 try{
  first=await open(window);eq(first.isCurrent(),true);eq((await first.transactions.read()).reason,'missing-profile');eq((await first.transactions.initialize()).ok,true);eq((await first.transactions.initialize()).reason,'already-initialized');
  eq(await rejected(open(peer)),true);eq(await rejected(open(peer,{...scope,generation:'g2'})),true);
  eq((await first.transactions.commit(q('unknown','unknown',0))).reason,'owner-denied');
  const action=q('health:event','event',1),reserve=q('health:reserve','reserve',0,healthReservationEvidence('damage',action));
  eq((await first.transactions.commit(reserve)).ok,true);eq((await first.transactions.commit(q('craft:browser-fixture','blocked',1))).reason,'owner-denied');
  const pending=(await first.transactions.snapshot()).raw;await first.close();eq(first.isCurrent(),false);eq((await first.transactions.read()).reason,'owner-lease');
  second=await open(peer);eq((await second.transactions.snapshot()).raw,pending);eq((await second.transactions.commit(reserve)).replayed,true);
  eq((await second.transactions.commit(q('health:clear','clear',1,healthClearanceEvidence(action)))).ok,true);eq((await second.transactions.commit(action)).reason,'stale-revision');
  const craft=q('craft:browser-fixture','craft',2),reply=await second.transactions.commit(craft);eq(reply.ok,true);eq(reply.replayed,false);eq(JSON.parse((await second.transactions.read()).state).counter,1);
  const before=(await second.transactions.snapshot()).raw;eq((await second.transactions.commit(craft)).replayed,true);eq((await second.transactions.snapshot()).raw,before);
  const interrupted=second.transactions.commit(q('craft:browser-fixture','interrupted',3));const closing=second.close();eq(second.isCurrent(),false);eq((await interrupted).ok,false);await closing;
  third=await open(window);eq((await third.transactions.snapshot()).raw,before);eq((await third.transactions.recover(craft)).replayed,true);eq((await third.transactions.read()).revision,3);eq(JSON.parse((await third.transactions.read()).state).counter,1);eq(JSON.parse(JSON.parse(before).state).healthPending,null);
  eq((await third.transactions.receiptPage(actorId,0,64)).receipts.length,3);
  return {assertions,scope,api:'native Web Locks + strict IndexedDB',userAgent:navigator.userAgent,controlledOwner:true,distinctDocument:peer!==window};
 }finally{await Promise.allSettled([first?.close(),second?.close(),third?.close()]);peer.close();}
}
