import {FD_SPECIES,footprint} from './encounters.mjs';
import {initialWalkway,advanceWalkway,encodeWalkwayCheckpoint,restoreWalkway} from './structural-traps.mjs';
import {initialDeception,advanceDeception,encodeDeceptionCheckpoint,restoreDeception,restoreDeceptionWithReceipt} from './deceptions.mjs';
// Detached owner proposals; one walkway scheduler per mimic variant. No rider movement or actual spawn.
export function platformCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("platform identity");
 const v=furnished.view(),out=[];
 for(const p of furnished.pits){const stations=[];for(let u=4;u<=7;u++)stations.push(Object.freeze([5,6].map(z=>Object.freeze([p.x+u,p.y+3,p.z+z]))));
 if(stations.flat().some(a=>v.cell(...a)!==2||v.cell(a[0],a[1]+1,a[2])!==2||v.cell(a[0],a[1]+2,a[2])!==2))continue;
 out.push(Object.freeze({id:"platform:"+p.roomId,identity:binding.identity,roomId:p.roomId,stations:Object.freeze(stations),warning:45}));}
 return Object.freeze(out);
}

export function initialPlatform(s){return Object.freeze({id:s.id,phase:"uninstalled",index:-1,direction:1,tick:-1,until:0,serial:0,pending:null});}

function validatePlatform(s,state){
 const fields=["id","phase","index","direction","tick","until","serial","pending"];
 if(!s||!state||Object.keys(state).length!==fields.length||fields.some(k=>!Object.hasOwn(state,k))||state.id!==s.id||!["uninstalled","ready","warning","pending"].includes(state.phase)||!Number.isInteger(state.index)||state.index< -1||state.index>=s.stations.length||![1,-1].includes(state.direction)||!Number.isSafeInteger(state.tick)||state.tick< -1||!Number.isSafeInteger(state.until)||state.until<0||!Number.isSafeInteger(state.serial)||state.serial<0||state.serial>=Number.MAX_SAFE_INTEGER)throw Error("platform state");
 const {phase,index,direction,tick,until,serial,pending}=state;
 if(phase==="uninstalled"&&index!==-1||phase==="ready"&&index<0||tick===-1&&(phase!=="uninstalled"||serial!==0))throw Error("platform phase");
 if(phase==="warning"?(serial<1||tick<0||until<=tick||until-tick>s.warning):until!==0)throw Error("platform clock");
 let normalized=null;
 if(phase==="pending"){
  const next=index<0?0:index+direction,remove=index<0?[]:s.stations[index],place=s.stations[next];
  if(serial<1||tick<0||!place||!pending||Object.keys(pending).length!==4||pending.id!==JSON.stringify([s.identity,s.id,serial])||pending.next!==next||JSON.stringify(pending.remove)!==JSON.stringify(remove)||JSON.stringify(pending.place)!==JSON.stringify(place))throw Error("platform proposal");
  normalized=Object.freeze({id:pending.id,next,remove:Object.freeze(remove),place});
 }else if(pending!==null)throw Error("platform proposal");
 return Object.freeze({...state,pending:normalized});
}
export function encodePlatformCheckpoint(s,state){const bytes=JSON.stringify({identity:s.identity,state:validatePlatform(s,state)});if(bytes.length>4096)throw Error("platform checkpoint size");return bytes;}
export function restorePlatform(s,bytes){
 if(typeof bytes!=="string"||bytes.length>4096)throw Error("platform checkpoint size");
 const raw=JSON.parse(bytes);if(!raw||Object.keys(raw).length!==2||!raw.identity||Object.keys(raw.identity).length!==Object.keys(s.identity).length||Object.keys(s.identity).some(k=>raw.identity[k]!==s.identity[k]))throw Error("platform checkpoint identity");
 return validatePlatform(s,raw.state);
}
export function advancePlatform(s,state,event,read,ownership,revision,verify,verifyReceipt){
 const no=reason=>Object.freeze({state,reason,cue:null,intent:null});
 validatePlatform(s,state);
 if(!event||event.id!==s.id||Object.keys(s.identity).some(k=>event[k]!==s.identity[k])||!Number.isSafeInteger(event.tick)||event.tick<=state.tick||event.tick<0||event.tick>Number.MAX_SAFE_INTEGER-100||typeof event.revision!=="string"||!event.revision||typeof read!=="function"||typeof ownership!=="function"||typeof revision!=="function"||revision()!==event.revision||typeof verify!=="function"||verify(event,s.identity)!==true)return no("unverified");
 const bodies=event.bodies;if(!Array.isArray(bodies)||bodies.length>33||bodies.some(b=>!Array.isArray(b)||b.length!==6||!b.every(Number.isFinite)||b.slice(0,3).some((x,i)=>x>=b[i+3])))return no("invalid-bodies");
 let {phase,index,direction,until,serial,pending}=state,cue=null,intent=null,reason="idle";
 const out=()=>revision()!==event.revision?no("stale"):Object.freeze({state:Object.freeze({id:s.id,phase,index,direction,until,serial,pending,tick:event.tick}),reason,cue,intent});
 const owned=p=>ownership(...p)==="generated-platform"&&[3,4,8].includes(read(...p)),vacant=p=>ownership(...p)==="unmodified-air"&&read(...p)===0;
 if(phase==="pending"){
 const rec=event.receipt;if(!pending||rec?.id!==pending.id||!["committed","rejected"].includes(rec.status)||typeof verifyReceipt!=="function"||verifyReceipt(rec,s.identity)!==true)return no("await-owner");
 if(rec.status==="committed"){if(!pending.place.every(owned)||!pending.remove.every(vacant))return no("terrain-not-settled");index=pending.next;}else if(!pending.remove.every(owned)||!pending.place.every(vacant))return no("terrain-not-settled");
 phase=index<0?"uninstalled":"ready";pending=null;until=0;reason=rec.status;return out();}
 const source=index<0?[]:s.stations[index];if(source.some(p=>!owned(p)))return no("source-altered");
 if(phase==="uninstalled"&&event.type!=="initialize-platform")return no("await-initialization");if(phase==="ready"&&event.type!=="step-platform")return no("await-step");
 let next=index<0?0:index+direction;if(next<0||next>=s.stations.length){direction=-direction;next=index+direction;}
 const dest=s.stations[next],volume=[...source,...dest].flatMap(([x,y,z])=>[[x,y,z],[x,y+1,z],[x,y+2,z]]);
 if(!dest.every(vacant)||volume.some(p=>bodies.some(b=>p.every((n,i)=>b[i]<n+1&&b[i+3]>n)))||dest.some(([x,y,z])=>read(x,y+1,z)!==0||read(x,y+2,z)!==0)){phase=index<0?"uninstalled":"ready";until=0;reason="blocked-or-occupied";return out();}
 if(phase!=="warning"){serial++;phase="warning";until=event.tick+s.warning;cue=Object.freeze({kind:"platform-rattle",from:source,to:dest,activateTick:until});reason="warning";return out();}
 if(event.tick<until)return out();if(event.tick!==until){phase=index<0?"uninstalled":"ready";until=0;reason="missed-window";return out();}
 pending=Object.freeze({id:JSON.stringify([s.identity,s.id,serial]),next,remove:source,place:dest});phase="pending";until=0;reason="owner-review";intent=Object.freeze({...pending,revision:event.revision,tick:event.tick,requiresAtomicTerrain:true});return out();
}

export function mimicBridgeCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("bridge identity");
 const v=furnished.view(),rows=[];
 for(const w of furnished.walkways){let h=2166136261;for(const c of base.dungeonId+"/"+w.roomId+"/mimic-bridge-v1")h=Math.imul(h^c.charCodeAt(0),16777619);if((h>>>8)%2!==0)continue;
 const c=FD_SPECIES.find(s=>s.id==="fd-species:dungeon-mimic"),socket=footprint([w.x+5.5,w.y+1,w.z-5.5],c),deck=new Set(w.deck.map(p=>p.join(",")));
 if(socket.air.some(p=>!deck.has(p.join(","))&&v.cell(...p)!==2)||socket.support.some(p=>v.cell(...p)!==1))continue;
 rows.push(Object.freeze({id:"mimic-bridge:"+w.roomId,kind:"mimic-bridge",identity:binding.identity,roomId:w.roomId,walkway:w,socket,speciesId:c.id}));}
 return Object.freeze(rows);
}

export function initialMimicBridge(s){return Object.freeze({id:s.id,deck:initialWalkway(s.walkway),actor:null});}

export function advanceMimicBridge(s,state,event,read,ownership,revision,verify,verifyReceipt){
 const no=reason=>Object.freeze({state,reason,cue:null,terrain:null,actor:null});
 if(state?.id!==s.id||!event||event.id!==s.id||Object.keys(s.identity).some(k=>event[k]!==s.identity[k])||typeof verify!=="function"||verify(event,s.identity)!==true||typeof revision!=="function"||revision()!==event.revision)return no("unverified");
 if(state.deck.phase!=="collapsed"){
 const a=advanceWalkway(s.walkway,state.deck,{...event,id:s.walkway.id,body:event.bodyBounds},(...p)=>{const own=ownership(...p),id=read(...p);return own==="unmodified-air"&&id===0?own:own==="generated-deck"&&[3,4,5,6,8].includes(id)?own:"unknown";},revision,rec=>typeof verifyReceipt==="function"&&verifyReceipt(rec,s.identity)===true&&(rec.status!=="committed"||s.walkway.deck.every(p=>read(...p)===0)));
 const next=Object.freeze({id:s.id,deck:a.state,actor:a.state.phase==="collapsed"?Object.freeze({...initialDeception(s),phase:"ready-actor",tick:event.tick,serial:1}):null});
 return Object.freeze({state:next,reason:a.reason,cue:a.cue?Object.freeze({...a.cue,kind:"mimic-bridge-twitch"}):null,terrain:a.intent,actor:null});}
 if(!s.walkway.deck.every(p=>read(...p)===0))return no("bridge-rebuilt");
 const a=advanceDeception(s,state.actor,event,read,ownership,revision,verify,verifyReceipt);
 return Object.freeze({state:Object.freeze({id:s.id,deck:state.deck,actor:a.state}),reason:a.reason,cue:a.cue,terrain:null,actor:a.actor});
}

// Bridge recovery composes the existing deck and actor codecs. No actor may be
// restored before committed deck collapse; no replacement world save.
export function encodeMimicBridgeCheckpoint(s,state){
 if(!state||Object.keys(state).length!==3||state.id!==s.id||!state.deck||(state.deck.phase==="collapsed")!==(state.actor!==null))throw Error("bridge checkpoint phase");
 const bytes=JSON.stringify({id:s.id,deck:encodeWalkwayCheckpoint(s.walkway,state.deck),actor:state.actor===null?null:encodeDeceptionCheckpoint(s,state.actor)});
 if(bytes.length>16384)throw Error("bridge checkpoint size");return bytes;
}
export function restoreMimicBridge(s,bytes){
 if(typeof bytes!=="string"||bytes.length>16384)throw Error("bridge checkpoint size");const raw=JSON.parse(bytes);
 if(!raw||Object.keys(raw).length!==3||raw.id!==s.id)throw Error("bridge checkpoint identity");
 const deck=restoreWalkway(s.walkway,raw.deck),actor=raw.actor===null?null:restoreDeception(s,raw.actor);
 if((deck.phase==="collapsed")!==(actor!==null)||actor&&actor.tick<deck.tick)throw Error("bridge checkpoint phase");
 return Object.freeze({id:s.id,deck,actor});
}

// Owner-facing composition: a collapsed deck and terminal actor must both
// reconcile with their existing authoritative receipts. No terrain writes.
export function restoreMimicBridgeWithReceipts(s,bytes,lookup,read,ownership,revision,verify){
 const state=restoreMimicBridge(s,bytes);
 if(state.deck.phase!=="collapsed")return state;
 if(typeof lookup!=="function"||typeof read!=="function"||typeof ownership!=="function"||typeof revision!=="function"||typeof verify!=="function")throw Error("missing bridge recovery authority");
 const start=revision(),proposalId=`${s.walkway.dungeonId}/${s.walkway.id}:${state.deck.serial}`,rec=lookup(proposalId);
 if(typeof start!=="string"||!start||!rec||rec.id!==s.walkway.id||rec.proposalId!==proposalId||rec.status!=="committed"||typeof rec.receiptId!=="string"||!rec.receiptId||rec.receiptId.length>160||verify(rec,s.identity)!==true||s.walkway.deck.some(p=>read(...p)!==0||ownership(...p)!=="unmodified-air"))throw Error("unverified bridge collapse");
 const actor=restoreDeceptionWithReceipt(s,JSON.parse(bytes).actor,lookup,verify);
 if(revision()!==start)throw Error("stale bridge recovery");
 return Object.freeze({id:s.id,deck:state.deck,actor});
}
