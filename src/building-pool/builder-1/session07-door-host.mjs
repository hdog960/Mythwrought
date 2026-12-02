// S07 candidate host: synchronous, authoritative complete actor snapshot in world coordinates.
// No engine mount or live-save registration. The future authority must serialize actor updates
// and toggles in the same synchronous transaction; this adapter does not establish that lease.
import {createPairedDoorStore} from './session06-door-store.mjs';
const validBox=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]<b[i+3]);
const validOrigin=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isSafeInteger);
const isEpoch=v=>Number.isSafeInteger(v)&&v>=0;
export function createPairedDoorHost(candidates,readAuthority,saved=null){
 if(typeof readAuthority!=="function")throw Error("authority required");
 const frames=new Map();
 for(const p of candidates){if(!validOrigin(p.origin)||typeof p.placementId!=="string"||!p.placementId||frames.has(p.id))throw Error("invalid placement binding");frames.set(p.id,{origin:[...p.origin],placementId:p.placementId});}
 const store=createPairedDoorStore(candidates,saved);let busy=false,lastEpoch=-1;
 const fail=reason=>({ok:false,reason});
 function toggle(req){
  if(busy)return fail("reentrant authority");
  if(!req||typeof req!=="object"||Object.keys(req).sort().join(",")!=="expectedEpoch,expectedRevision,id"||typeof req.id!=="string"||!isEpoch(req.expectedEpoch)||!isEpoch(req.expectedRevision))return fail("invalid request");
  const frame=frames.get(req.id),cur=store.read(req.id);if(!frame||!cur)return fail("unknown assembly");
  if(cur.revision!==req.expectedRevision)return fail("stale revision");
  busy=true;
  try{
   const s=readAuthority(frame.placementId);
   if(!s||s.complete!==true||s.placementId!==frame.placementId||!isEpoch(s.epoch)||s.epoch!==req.expectedEpoch||s.epoch<lastEpoch||!validOrigin(s.origin)||s.origin.some((v,i)=>v!==frame.origin[i])||!Array.isArray(s.actors))return fail("invalid or stale authority");
   const boxes=[],ids=new Set();
   for(const actor of s.actors){if(!actor||typeof actor.id!=="string"||!actor.id||ids.has(actor.id)||!Array.isArray(actor.boxes)||!actor.boxes.length)return fail("invalid actor");ids.add(actor.id);for(const b of actor.boxes){if(!validBox(b))return fail("invalid actor box");const local=b.map((v,i)=>v-frame.origin[i%3]);if(!validBox(local))return fail("invalid translated box");boxes.push(local);}}
   lastEpoch=s.epoch;
   return store.toggle({id:req.id,expectedRevision:req.expectedRevision,actorBoxes:boxes});
  }catch{return fail("authority unavailable");}finally{busy=false;}
 }
 return Object.freeze({toggle,read:id=>store.read(id),snapshot:()=>store.snapshot()});
}
