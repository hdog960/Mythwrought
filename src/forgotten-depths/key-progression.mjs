// FD3/15 physical key and hatch proposals. Inventory, durable transaction,
// actor observations and admission remain with their existing owners.
import {validateDungeonState} from './state.mjs';
const rock=id=>id===3||id===8;
const equal=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
export function compileKeyProgression(graph,base,furnished,binding){
 const identity=Object.freeze({...binding.identity});
 if(graph.dungeonId!==base.dungeonId||graph.digest!==base.layoutDigest||identity.dungeonId!==graph.dungeonId||identity.layoutDigest!==graph.digest||identity.seed!==graph.seed)throw Error("key progression identity");
 const rooms=new Map(base.rooms.map(q=>[q.id,q])),adj=new Map(base.rooms.map(q=>[q.id,[]])),closed=furnished.view(),rows=[];
 for(const e of graph.edges){adj.get(e.a).push([e.b,e]);adj.get(e.b).push([e.a,e]);}
 for(const k of graph.keys){
  const room=rooms.get(k.room),stair=base.stairs.find(s=>s.keyId===k.id),gate=furnished.gates.find(g=>g.id===stair?.id),upper=rooms.get(stair?.upper);
  if(!room||room.role!=="key"||!upper||gate?.kind!=="stair-hatch"||gate.keyId!==k.id||!binding.catalog.openDoors.has(gate.id))throw Error("key gate identity");
  const keyCell=[room.x,room.y+1,room.z],hatchCell=[stair.x+6,upper.y+1,stair.z];
  for(const p of [keyCell,hatchCell])if(closed.cell(...p)!==2||closed.cell(p[0],p[1]+1,p[2])!==2||closed.cell(p[0],p[1]-1,p[2])!==1)throw Error("unsupported key/hatch station");
  rows.push(Object.freeze({keyId:k.id,roomId:room.id,upperRoom:upper.id,gateId:gate.id,keyCell:Object.freeze(keyCell),hatchCell:Object.freeze(hatchCell),gateCells:gate.cells,prior:Object.freeze(rows.map(r=>r.gateId))}));
 }
 const byKey=new Map(rows.map(r=>[r.keyId,r])),byGate=new Map(rows.map(r=>[r.gateId,r]));
 const scope=Object.freeze([identity.seed,identity.profile,identity.sourceVersion,identity.dungeonId,identity.layoutVersion,identity.layoutDigest]);
 const idFor=(kind,row)=>JSON.stringify([...scope,kind,row.keyId,row.gateId]);
 const none=reason=>Object.freeze({reason,request:null});
 function state(raw){
  const s=validateDungeonState(raw,identity,binding.catalog),known=new Set(s.discovered),open=new Set(s.openDoors),reached=new Set(known.has(graph.entrance)?[graph.entrance]:[]);
  for(const here of reached)for(const [next,e] of adj.get(here))if(known.has(next)&&(!["stair","hidden"].includes(e.kind)||open.has(e.id)))reached.add(next);
  if(reached.size!==known.size)throw Error("disconnected key progression");
  for(const row of rows)if(open.has(row.gateId)&&(!known.has(row.roomId)||!known.has(row.upperRoom)||row.prior.some(id=>!open.has(id))))throw Error("invalid stair progression");
  return s;
 }
 function eligible(s,row,kind){return row.prior.every(id=>s.openDoors.includes(id))&&s.discovered.includes(row.roomId)&&(kind==="key"||s.discovered.includes(row.upperRoom))&&!s.openDoors.includes(row.gateId);}
 function receiptOK(receipt,kind,row,verify){
  return !!receipt&&receipt.kind===kind&&receipt.operationId===idFor(kind,row)&&equal(receipt.scope,scope)&&receipt.keyId===row.keyId&&receipt.gateId===row.gateId&&receipt.status==="committed"&&typeof receipt.receiptId==="string"&&receipt.receiptId.length>0&&receipt.receiptId.length<=160&&typeof verify==="function"&&verify(receipt,identity)===true;
 }
 function observe(event,cell,read,revision,verify){
  if(!event||!equal(event.scope,scope)||typeof event.revision!=="string"||!event.revision||typeof revision!=="function"||revision()!==event.revision||typeof read!=="function"||typeof verify!=="function"||verify(event,identity)!==true)return "unverified-observation";
  const p=event.body;
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||Math.abs(p[1]-cell[1])>.08||Math.hypot(p[0]-cell[0]-.5,p[2]-cell[2]-.5)>.24)return "out-of-reach";
  if(!rock(read(cell[0],cell[1]-1,cell[2]))||read(...cell)!==0||read(cell[0],cell[1]+1,cell[2])!==0)return "blocked-station";
  return revision()===event.revision?null:"stale-source";
 }
 function proposal(raw,event,read,revision,verifyObservation,keyReceipt,verifyReceipt){
  const s=state(raw),kind=event?.kind,row=kind==="key"?byKey.get(event.keyId):kind==="hatch"?byGate.get(event.gateId):null;
  if(!row)return none("unknown-operation");
  if(!eligible(s,row,kind))return none("progression-locked");
  if(kind==="hatch"&&!receiptOK(keyReceipt,"key",row,verifyReceipt))return none("key-not-committed");
  const failure=observe(event,kind==="key"?row.keyCell:row.hatchCell,read,revision,verifyObservation);if(failure)return none(failure);
  if(kind==="hatch"&&row.gateCells.some(p=>!rock(read(...p))))return none("gate-not-closed");
  if(revision()!==event.revision)return none("stale-source");
  return Object.freeze({reason:"owner-review",request:Object.freeze({kind,operationId:idFor(kind,row),scope,keyId:row.keyId,gateId:row.gateId,sourceRevision:event.revision,keyReceiptId:kind==="hatch"?keyReceipt.receiptId:null})});
 }
 // Reflect a verified committed owner transaction only; key ownership is
 // never inferred from discovery. The owner must atomically settle the hatch.
 function reflectHatch(raw,gateId,keyReceipt,hatchReceipt,read,revision,verifyReceipt){
  const s=state(raw),row=byGate.get(gateId),same=reason=>Object.freeze({state:s,reason,changed:false});
  if(!row)return same("unknown-gate");if(s.openDoors.includes(gateId))return same("already-open");
  if(!eligible(s,row,"hatch"))return same("progression-locked");
  if(!receiptOK(keyReceipt,"key",row,verifyReceipt)||!receiptOK(hatchReceipt,"hatch",row,verifyReceipt)||hatchReceipt.keyReceiptId!==keyReceipt.receiptId)return same("unverified-receipt");
  if(typeof read!=="function"||typeof revision!=="function"||typeof hatchReceipt.settledRevision!=="string"||!hatchReceipt.settledRevision||revision()!==hatchReceipt.settledRevision)return same("stale-source");
  if(row.gateCells.some(p=>read(...p)!==0)||revision()!==hatchReceipt.settledRevision)return same("unsettled-gate");
  return Object.freeze({state:state({...s,openDoors:[...s.openDoors,gateId]}),reason:"reflected",changed:true});
 }
 // Recovery consumes the existing owner's receipt lookup, not a new store.
 // Historical detached state may be parsed but cannot be admitted without the
 // corresponding committed receipts and a stable current source observation.
 function restore(raw,lookup,read,revision,verifyReceipt){
  const s=state(raw);
  if(typeof lookup!=="function"||typeof read!=="function"||typeof revision!=="function")throw Error("missing recovery authority");
  const start=revision();if(typeof start!=="string"||!start)throw Error("unknown recovery revision");
  for(const row of rows)if(s.openDoors.includes(row.gateId)){
   const k=lookup(idFor("key",row)),h=lookup(idFor("hatch",row));
   if(!receiptOK(k,"key",row,verifyReceipt)||!receiptOK(h,"hatch",row,verifyReceipt)||h.keyReceiptId!==k.receiptId||typeof h.settledRevision!=="string"||!h.settledRevision||row.gateCells.some(p=>read(...p)!==0))throw Error("unverified restored hatch");
  }
  if(revision()!==start)throw Error("stale recovery source");
  return s;
 }
 return Object.freeze({rows:Object.freeze(rows),scope,proposal,reflectHatch,restore,validateState:state});
}
