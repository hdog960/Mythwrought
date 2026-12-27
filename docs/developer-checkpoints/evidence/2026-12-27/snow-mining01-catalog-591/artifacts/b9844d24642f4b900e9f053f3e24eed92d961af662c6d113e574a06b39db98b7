import {FD_SPECIES,footprint} from './encounters.mjs';
export const MIMIC_COFFER_MODEL = 'fd-deception:closed-coffer';
// FD8 owner-reviewed ambush and mimic proposals; no independent spawn, rewards, terrain mutation or health.
export function deceptionCatalog(base,furnished,binding){
 if(binding?.identity?.dungeonId!==base.dungeonId||binding.identity.layoutDigest!==base.layoutDigest)throw Error("deception identity");
 const v=furnished.view(),rows=[],identity=Object.freeze({...binding.identity});
 for(const q of base.rooms){if(q.role!=="treasury"&&q.role!=="secret")continue;
 let n=2166136261;for(const c of base.dungeonId+"/"+q.id+"/mimic-chest-v1")n=Math.imul(n^c.charCodeAt(0),16777619);if((n>>>0)%3!==0)continue;
 const center=[q.x-2.5,q.y+1,q.z+.5],c=FD_SPECIES.find(s=>s.id==="fd-species:dungeon-mimic"),s=footprint(center,c),approach=[q.x-3,q.y+1,q.z+2];
 if(s.air.some(a=>v.cell(...a)!==2)||s.support.some(a=>v.cell(...a)!==1)||v.cell(...approach)!==2||v.cell(approach[0],approach[1]+1,approach[2])!==2)continue;
 rows.push(Object.freeze({id:"mimic-chest:"+q.id,kind:"mimic-chest",identity,roomId:q.id,approach:Object.freeze(approach),socket:s,speciesId:c.id,warning:42}));
 }
 for(const a of furnished.ambushes){const c=FD_SPECIES.find(s=>s.id==="fd-species:crypt-stalker"),s=footprint(a.center,c);
 if(s.air.some(p=>v.cell(...p)!==2)||s.support.some(p=>v.cell(...p)!==1)||a.door.some(p=>v.classify(...p)!=="ordinary-interior")||v.cell(...a.approach)!==2||v.cell(a.approach[0],a.approach[1]+1,a.approach[2])!==2)continue;
 rows.push(Object.freeze({id:a.id,kind:"ambush-door",identity,roomId:a.roomId,approach:a.approach,door:a.door,socket:s,speciesId:c.id,warning:40}));}
 return Object.freeze(rows);
}

export function initialDeception(s){return Object.freeze({id:s.id,phase:"ready",tick:-1,until:0,serial:0,proposal:null});}

function validateDeception(s,state){
 const fields=["id","phase","tick","until","serial","proposal"];
 if(!s||!state||Object.keys(state).length!==fields.length||fields.some(k=>!Object.hasOwn(state,k))||state.id!==s.id||!["ready","warning","pending-door","ready-actor","pending-actor","spent"].includes(state.phase)||!Number.isSafeInteger(state.tick)||state.tick< -1||!Number.isSafeInteger(state.until)||state.until<0||!Number.isSafeInteger(state.serial)||state.serial<0||state.serial>=Number.MAX_SAFE_INTEGER)throw Error("deception state");
 const {phase,tick,until,serial,proposal}=state;
 if(s.kind==="mimic-bridge"&&["ready","warning","pending-door"].includes(phase)||phase==="pending-door"&&s.kind!=="ambush-door")throw Error("deception phase");
 if(phase==="warning"?(serial<1||tick<0||until<=tick||until-tick>s.warning):until!==0)throw Error("deception clock");
 const pending=phase==="pending-door"||phase==="pending-actor";
 if(pending?(serial<1||tick<0||proposal!==JSON.stringify([s.identity,s.id,serial,phase==="pending-door"?"door":"admit"])):proposal!==null)throw Error("deception proposal");
 if(["ready-actor","spent"].includes(phase)&&(serial<1||tick<0)||tick===-1&&(phase!=="ready"||serial!==0))throw Error("deception phase");
 return Object.freeze({...state});
}
const deceptionBinding=s=>JSON.stringify([s.identity,s.id,s.kind,s.speciesId,s.socket,s.door??null,s.approach??null]);
export function encodeDeceptionCheckpoint(s,state){const bytes=JSON.stringify({binding:deceptionBinding(s),state:validateDeception(s,state)});if(bytes.length>8192)throw Error("deception checkpoint size");return bytes;}
export function restoreDeception(s,bytes){if(typeof bytes!=="string"||bytes.length>8192)throw Error("deception checkpoint size");const raw=JSON.parse(bytes);if(!raw||Object.keys(raw).length!==2||raw.binding!==deceptionBinding(s))throw Error("deception checkpoint binding");return validateDeception(s,raw.state);}
export function advanceDeception(s,state,event,read,ownership,revision,verify,verifyReceipt){
 const none=reason=>Object.freeze({state,reason,cue:null,terrain:null,actor:null});
 validateDeception(s,state);
 if(!event||event.id!==s.id||Object.keys(s.identity).some(k=>event[k]!==s.identity[k])||!Number.isSafeInteger(event.tick)||event.tick<=state.tick||event.tick<0||event.tick>Number.MAX_SAFE_INTEGER-100||typeof event.revision!=="string"||!event.revision||typeof read!=="function"||typeof ownership!=="function"||typeof revision!=="function"||revision()!==event.revision||typeof verify!=="function"||verify(event,s.identity)!==true)return none("unverified");
 if(state.phase==="spent")return none("spent");
 let {phase,until,serial,proposal}=state,cue=null,terrain=null,actor=null,reason="idle";
 const out=()=>revision()!==event.revision?none("stale"):Object.freeze({state:Object.freeze({id:s.id,phase,until,serial,proposal,tick:event.tick}),reason,cue,terrain,actor});
 const p=event.body,validBody=Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 if(!validBody)return none("invalid-body");
 const doorClear=()=>s.door.every(a=>read(...a)===0);
 if(phase==="pending-door"||phase==="pending-actor"){
  const rec=event.receipt;if(!rec||rec.id!==proposal||!["committed","rejected"].includes(rec.status)||typeof verifyReceipt!=="function"||verifyReceipt(rec,s.identity)!==true)return none("await-owner");
  if(phase==="pending-door"&&rec.status==="committed"&&!doorClear())return none("door-not-open");
  if(phase==="pending-door"&&rec.status==="rejected"&&s.door.some(a=>ownership(...a)!=="generated-ambush-door"||![3,4,5,6,8].includes(read(...a))))return none("door-not-restored");
  if(phase==="pending-actor"&&rec.status==="rejected")serial++;
  phase=rec.status==="committed"?(phase==="pending-door"?"ready-actor":"spent"):(phase==="pending-door"?"ready":"ready-actor");proposal=null;reason=phase;return out();
 }
 if(phase==="ready"){
  const a=s.approach;if(event.type!=="inspect"||Math.abs(p[1]-a[1])>.1||Math.hypot(p[0]-a[0]-.5,p[2]-a[2]-.5)>1.0||read(Math.floor(p[0]),Math.floor(p[1]),Math.floor(p[2]))!==0||read(Math.floor(p[0]),Math.floor(p[1])+1,Math.floor(p[2]))!==0)return none("out-of-reach");
  serial++;phase="warning";until=event.tick+s.warning;cue=Object.freeze({kind:s.kind==="mimic-chest"?"chest-twitch":"alcove-rattle",activateTick:until,position:s.approach});reason="warning";return out();
 }
 if(phase==="warning"){
  if(event.tick<until)return out();
  if(event.tick!==until){phase="ready";until=0;reason="missed-window";return out();}
  if(s.kind==="ambush-door"){
   if(s.door.some(a=>ownership(...a)!=="generated-ambush-door"||![3,4,5,6,8].includes(read(...a)))){phase="ready";until=0;reason="door-altered";return out();}
   proposal=JSON.stringify([s.identity,s.id,serial,"door"]);phase="pending-door";until=0;terrain=Object.freeze({id:proposal,remove:s.door,revision:event.revision,tick:event.tick});reason="owner-review";return out();
  }phase="ready-actor";until=0;
 }
 if(s.kind==="ambush-door"&&!doorClear())return none("door-not-open");
 const o=event.budget,actorId=JSON.stringify([s.identity,s.id,"actor"]);
 if(!o||!Number.isInteger(o.live)||!Number.isInteger(o.awake)||o.live<0||o.live>=32||o.awake<0||o.awake>=8||o.awake>o.live||!Array.isArray(o.ids)||o.ids.length!==o.live||new Set(o.ids).size!==o.live||o.ids.includes(actorId)||!Array.isArray(o.occupied)||o.occupied.length!==o.live||o.occupied.some(a=>!Array.isArray(a)||a.length!==6||!a.every(Number.isFinite)||a.slice(0,3).some((n,i)=>n>=a[i+3])))return out();
 const a=s.socket;if(Math.hypot(p[0]-a.center[0],p[1]-a.center[1],p[2]-a.center[2])<2||Math.hypot(p[0]-a.center[0],p[1]-a.center[1],p[2]-a.center[2])>8||a.air.some(x=>read(...x)!==0)||a.support.some(x=>![3,8].includes(read(...x)))||o.occupied.some(b=>a.body.slice(0,3).every((n,i)=>n<b[i+3]&&a.body[i+3]>b[i])))return out();
 proposal=JSON.stringify([s.identity,s.id,serial,"admit"]);phase="pending-actor";actor=Object.freeze({id:proposal,actorId,speciesId:s.speciesId,roomId:s.roomId,center:a.center,body:a.body,sourceRevision:event.revision,tick:event.tick});reason="owner-review";return out();
}

// Owner-facing recovery; the existing detached codec remains a shape-only
// preview. A terminal actor state requires a canonical committed admission.
export function restoreDeceptionWithReceipt(s,bytes,lookup,verify){
 const state=restoreDeception(s,bytes);
 if(state.phase!=="spent")return state;
 if(typeof lookup!=="function"||typeof verify!=="function")throw Error("missing actor recovery authority");
 const operationId=JSON.stringify([s.identity,s.id,state.serial,"admit"]),actorId=JSON.stringify([s.identity,s.id,"actor"]),rec=lookup(operationId);
 if(!rec||rec.id!==operationId||rec.actorId!==actorId||rec.speciesId!==s.speciesId||rec.status!=="committed"||typeof rec.receiptId!=="string"||!rec.receiptId||rec.receiptId.length>160||verify(rec,s.identity)!==true)throw Error("unverified restored actor admission");
 return state;
}

// The door operation serial can precede the actor serial after a rejected
// admission. The owner must look up its canonical committed door receipt by
// stable deception identity, not infer it from the latest actor serial.
export function restoreAmbushWithReceipts(s,bytes,lookupDoor,lookupActor,read,ownership,revision,verify){
 if(s?.kind!=="ambush-door")throw Error("ambush recovery kind");
 const state=restoreDeception(s,bytes);
 if(!["ready-actor","pending-actor","spent"].includes(state.phase))return state;
 if(typeof lookupDoor!=="function"||typeof read!=="function"||typeof ownership!=="function"||typeof revision!=="function"||typeof verify!=="function")throw Error("missing ambush recovery authority");
 const start=revision(),rec=lookupDoor(s.identity,s.id);
 if(typeof start!=="string"||!start||!rec||typeof rec.id!=="string"||rec.status!=="committed"||typeof rec.receiptId!=="string"||!rec.receiptId||rec.receiptId.length>160||!Number.isSafeInteger(rec.tick)||rec.tick<0||rec.tick>state.tick||JSON.stringify(rec.remove)!==JSON.stringify(s.door))throw Error("unverified ambush door");
 let key;try{key=JSON.parse(rec.id)}catch{throw Error("invalid door identity")}
 if(!Array.isArray(key)||key.length!==4||!Number.isSafeInteger(key[2])||key[2]<1||key[2]>state.serial||rec.id!==JSON.stringify([s.identity,s.id,key[2],"door"])||verify(rec,s.identity)!==true||s.door.some(p=>read(...p)!==0||ownership(...p)!=="unmodified-air"))throw Error("unverified ambush door");
 const actor=restoreDeceptionWithReceipt(s,bytes,lookupActor,verify);
 if(revision()!==start)throw Error("stale ambush recovery");
 return actor;
}
