// FD9 individual secret progression; no shared runtime or save writes.
import {validateDungeonState} from './state.mjs';
import {puzzleCatalog,applyPuzzle} from './puzzles.mjs';
export function secretCatalog(graph,base,furnished){
 if(graph.dungeonId!==base.dungeonId||graph.digest!==base.layoutDigest)throw Error("secret layout identity");
 const rooms=new Map(graph.rooms.map(q=>[q.id,q])),physical=new Map(base.rooms.map(q=>[q.id,q])),gates=new Map(furnished.gates.map(g=>[g.id,g])),closed=furnished.view(),out=[];
 for(const e of graph.edges){if(e.kind!=="hidden")continue;
  // Generated hidden edge orientation is parent -> newly grown secret.
  const parent=rooms.get(e.a),child=rooms.get(e.b),p=physical.get(e.a),q=physical.get(e.b),door=gates.get(e.id),corridor=base.corridors.find(c=>c.id===e.id);
  if(!parent||!child?.secret||!p||!q||door?.kind!=="concealed-door"||!corridor)throw Error("invalid secret edge");
  const [x,y,z]=corridor.gate,dx=Math.sign(q.x-p.x),dz=Math.sign(q.z-p.z),approach=[];
  for(let i=1;i<=3;i++)for(let dy=0;dy<=1;dy++)approach.push([x-dx*i,y+dy,z-dz*i]);
  if(approach.some(a=>closed.cell(...a)!==2)||door.cells.some(a=>closed.cell(...a)!==1))throw Error("secret approach obstructed");
  out.push(Object.freeze({id:e.id,from:parent.id,to:child.id,anchor:Object.freeze([x-dx*2,y,z-dz*2]),approach:Object.freeze(approach.map(a=>Object.freeze(a))),gate:door,requiredPuzzle:parent.role==="puzzle"?`puzzle:${parent.id}`:null}));
 }return Object.freeze(out);
}

function reachableRooms(graph,openIds){
 const opened=new Set(openIds),reached=new Set([graph.entrance]),adj=new Map(graph.rooms.map(q=>[q.id,[]]));
 for(const e of graph.edges){if((e.kind==="stair"||e.kind==="hidden")&&!opened.has(e.id))continue;adj.get(e.a).push(e.b);adj.get(e.b).push(e.a);}
 for(const id of reached)for(const next of adj.get(id))reached.add(next);
 return reached;
}

export function revealSecret(graph,base,furnished,state,binding,event,readCell){
 // Only the detached dungeon state transition; caller must authenticate actor, revision,
 // read snapshot and save transaction before live admission.
 if(binding?.identity?.dungeonId!==graph.dungeonId||binding.identity.layoutDigest!==graph.digest||base.layoutDigest!==graph.digest||typeof readCell!=="function")throw Error("secret identity");
 const current=validateDungeonState(state,binding.identity,binding.catalog),same=reason=>Object.freeze({state:current,reason,opened:false});
 if(!event||event.dungeonId!==graph.dungeonId||event.layoutDigest!==graph.digest||typeof event.edgeId!=="string"||!Array.isArray(event.body)||event.body.length!==3||!event.body.every(Number.isFinite))return same("invalid-observation");
 const spec=secretCatalog(graph,base,furnished).find(s=>s.id===event.edgeId);if(!spec)return same("unknown-secret");
 if(current.openDoors.includes(spec.id))return same("already-open");
 if(!current.discovered.includes(spec.from)||!reachableRooms(graph,current.openDoors).has(spec.from))return same("unreachable-parent");
 if(spec.requiredPuzzle&&!current.solvedPuzzles.includes(spec.requiredPuzzle))return same("puzzle-locked");
 const p=spec.anchor;if(Math.hypot(event.body[0]-p[0]-.5,event.body[1]-p[1],event.body[2]-p[2]-.5)>1.5)return same("out-of-reach");
 if(spec.approach.some(a=>readCell(...a)!==0))return same("blocked-approach");
 if(spec.gate.cells.some(a=>![3,8].includes(readCell(...a))))return same("invalid-gate-observation");
 const next=validateDungeonState({...current,openDoors:[...current.openDoors,spec.id]},binding.identity,binding.catalog);
 return Object.freeze({state:next,reason:"opened",opened:true});
}

export function commitPuzzleSolution(graph,base,furnished,state,binding,puzzleId,progress,event,readCell){
 const current=validateDungeonState(state,binding.identity,binding.catalog);
 const same=reason=>Object.freeze({state:current,progress,reason,solvedNow:false});
 if(binding.identity.dungeonId!==graph.dungeonId||binding.identity.layoutDigest!==graph.digest||base.layoutDigest!==graph.digest)throw Error("puzzle layout identity");
 const spec=puzzleCatalog(base,furnished).find(p=>p.id===puzzleId);
 if(!spec||!current.discovered.includes(spec.roomId)||!reachableRooms(graph,current.openDoors).has(spec.roomId))return same("unreachable-puzzle");
 if(current.solvedPuzzles.includes(puzzleId))return same("already-solved");
 // Progress is dungeon-owned detached transient state; live caller must authenticate actor and transaction.
 const result=applyPuzzle(spec,progress,event,readCell);
 if(!result.solvedNow)return Object.freeze({state:current,progress:result.state,reason:result.reason,solvedNow:false});
 const next=validateDungeonState({...current,solvedPuzzles:[...current.solvedPuzzles,puzzleId]},binding.identity,binding.catalog);
 return Object.freeze({state:next,progress:result.state,reason:"solved",solvedNow:true});
}

// Receipt-backed admission/recovery for concealed doors. Legacy detached
// revealSecret remains a preview; it is never a substitute for settlement.
export function compileSecretProgression(graph,base,furnished,binding){
 const identity=Object.freeze({...binding.identity});
 if(identity.dungeonId!==graph.dungeonId||identity.layoutDigest!==graph.digest||identity.seed!==graph.seed)throw Error("secret identity");
 const rows=secretCatalog(graph,base,furnished),byId=new Map(rows.map(s=>[s.id,s]));
 const scope=Object.freeze([identity.seed,identity.profile,identity.sourceVersion,identity.dungeonId,identity.layoutVersion,identity.layoutDigest]);
 const operationId=s=>JSON.stringify([...scope,"secret",s.id]);
 const state=raw=>validateDungeonState(raw,identity,binding.catalog);
 function eligible(s,row){return s.discovered.includes(row.from)&&reachableRooms(graph,s.openDoors.filter(id=>id!==row.id)).has(row.from)&&(!row.requiredPuzzle||s.solvedPuzzles.includes(row.requiredPuzzle));}
 function validReceipt(row,rec,verify){return !!rec&&rec.operationId===operationId(row)&&rec.edgeId===row.id&&Array.isArray(rec.scope)&&rec.scope.length===scope.length&&scope.every((v,i)=>v===rec.scope[i])&&rec.status==="committed"&&typeof rec.receiptId==="string"&&rec.receiptId.length>0&&rec.receiptId.length<=160&&typeof rec.settledRevision==="string"&&rec.settledRevision.length>0&&typeof verify==="function"&&verify(rec,identity)===true;}
 function proposal(raw,event,read,revision,verify){
  const s=state(raw),row=byId.get(event?.edgeId),none=reason=>Object.freeze({reason,request:null});
  if(!row||s.openDoors.includes(row.id)||!eligible(s,row))return none("progression-locked");
  if(!event||Object.keys(identity).some(k=>event[k]!==identity[k])||typeof event.revision!=="string"||!event.revision||typeof revision!=="function"||revision()!==event.revision||typeof read!=="function"||typeof verify!=="function"||verify(event,identity)!==true)return none("unverified-observation");
  const p=event.body,a=row.anchor;
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||Math.abs(p[1]-a[1])>.08||Math.hypot(p[0]-a[0]-.5,p[2]-a[2]-.5)>.24||![3,8].includes(read(a[0],a[1]-1,a[2])))return none("out-of-reach");
  if(!revealSecret(graph,base,furnished,s,binding,event,read).opened||revision()!==event.revision)return none("blocked-or-stale");
  return Object.freeze({reason:"owner-review",request:Object.freeze({operationId:operationId(row),scope,edgeId:row.id,sourceRevision:event.revision,remove:row.gate.cells})});
 }
 function reflect(raw,id,rec,read,revision,verify){
  const s=state(raw),row=byId.get(id),same=reason=>Object.freeze({state:s,reason,changed:false});
  if(!row||s.openDoors.includes(id)||!eligible(s,row))return same("progression-locked");
  if(!validReceipt(row,rec,verify)||typeof read!=="function"||typeof revision!=="function"||revision()!==rec.settledRevision)return same("unverified-receipt");
  if(row.gate.cells.some(p=>read(...p)!==0)||revision()!==rec.settledRevision)return same("unsettled-gate");
  return Object.freeze({state:state({...s,openDoors:[...s.openDoors,id]}),reason:"reflected",changed:true});
 }
 function restore(raw,lookup,read,revision,verify){
  const s=state(raw);
  if(typeof lookup!=="function"||typeof read!=="function"||typeof revision!=="function")throw Error("missing secret recovery authority");
  const start=revision();if(typeof start!=="string"||!start)throw Error("unknown recovery revision");
  for(const row of rows)if(s.openDoors.includes(row.id)){
   if(!eligible(s,row)||!validReceipt(row,lookup(operationId(row)),verify)||row.gate.cells.some(p=>read(...p)!==0))throw Error("unverified restored secret");
  }
  if(revision()!==start)throw Error("stale secret recovery");
  return s;
 }
 return Object.freeze({rows,proposal,reflect,restore,operationId:id=>{const row=byId.get(id);if(!row)throw Error("unknown secret");return operationId(row);}});
}

// A historical solved bit is not proof of a committed puzzle outcome.
// This is a read-only owner receipt adapter; existing detached preview and
// schema-1 state are unchanged. Ordinary edits after completion are allowed.
export function restorePuzzleSolutions(graph,base,furnished,raw,binding,lookup,verify){
 if(binding?.identity?.dungeonId!==graph.dungeonId||binding.identity.layoutDigest!==graph.digest||base.layoutDigest!==graph.digest||typeof lookup!=="function"||typeof verify!=="function")throw Error("puzzle recovery authority");
 const identity=binding.identity,s=validateDungeonState(raw,identity,binding.catalog),byId=new Map(puzzleCatalog(base,furnished).map(p=>[p.id,p])),reachable=reachableRooms(graph,s.openDoors);
 for(const id of s.solvedPuzzles){
  const spec=byId.get(id),rec=lookup(identity,id),p=rec?.progress;
  if(!spec||!s.discovered.includes(spec.roomId)||!reachable.has(spec.roomId)||!rec||rec.puzzleId!==id||rec.status!=="committed"||typeof rec.receiptId!=="string"||!rec.receiptId||rec.receiptId.length>160||!rec.identity||Object.keys(rec.identity).length!==Object.keys(identity).length||Object.keys(identity).some(k=>rec.identity[k]!==identity[k])||!p||Object.keys(p).length!==5||p.id!==id||p.solved!==true||!Number.isSafeInteger(p.revision)||p.revision<1||!Array.isArray(p.dials)||p.dials.length!==4||p.dials.some(n=>!Number.isInteger(n)||n<0||n>3))throw Error("unverified puzzle outcome");
  if(spec.kind==="rune-sequence"?(p.step!==4||p.revision<4||p.dials.some(n=>n!==0)):p.step!==0||(spec.kind==="weighted-pedestals"?p.dials.some(n=>n!==0):p.dials.some((n,i)=>n!==spec.target[i])))throw Error("invalid solved puzzle");
  if(verify(rec,identity)!==true)throw Error("unverified puzzle receipt");
 }
 return s;
}
