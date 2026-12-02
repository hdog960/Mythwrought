// Candidate-only transactional paired joinery state adapter. No engine hooks or production save writes.
import {dunewellDoorSidecar} from './session03-dunewell-doors.mjs';
const hit=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-8),key=p=>p.join(',');
export function makeDunewellPairController(api,side=dunewellDoorSidecar(),restored=null){
 const defs=new Map(side.pairs.map(p=>[key(p.at),p])),states=new Map([...defs].map(([id,p])=>[id,{revision:0,open:false}]));
 if(restored){if(restored.format!=='b8-dunewell-candidate-v1'||restored.id!==side.id||!Array.isArray(restored.pairs)||restored.pairs.length!==defs.size)throw Error('snapshot mismatch');const seen=new Set();for(let p of restored.pairs){if(!defs.has(p.id)||seen.has(p.id)||!Number.isSafeInteger(p.revision)||p.revision<0||typeof p.open!=='boolean')throw Error('invalid snapshot');seen.add(p.id);states.set(p.id,{revision:p.revision,open:p.open});}}
 const boxes=(id,open)=>defs.get(id).panels.flatMap(p=>api.joineryShape(p.id,{rotation:p.rotation,variant:p.variant,open}).boxes.map(b=>b.map((n,i)=>n+p.at[i%3])));
 const snapshot=()=>({format:'b8-dunewell-candidate-v1',id:side.id,pairs:[...states].map(([id,s])=>({id,...s}))});
 function transition(id,expected,occupants=[]){const s=states.get(id);if(!s||s.revision!==expected)return {ok:false,reason:'stale-or-unknown'};if(!Array.isArray(occupants)||occupants.some(b=>!Array.isArray(b)||b.length!==6||b.some(x=>!Number.isFinite(x))||[0,1,2].some(i=>b[i]>=b[i+3])))return {ok:false,reason:'invalid-occupant'};
 const next=!s.open,target=boxes(id,next);if(occupants.some(a=>target.some(b=>hit(a,b))))return {ok:false,reason:'occupied-target'};
 const panels=defs.get(id).panels.map(p=>{const prev=api.joineryCell(p.id,{rotation:p.rotation,variant:p.variant,open:s.open});const n=api.nextJoineryState(p.id,prev);if(n.open!==next||JSON.stringify(api.parseJoineryCell(n))!==JSON.stringify(n))throw Error('producer transition mismatch');return {at:p.at,...n};});
 if(s.revision===Number.MAX_SAFE_INTEGER)return {ok:false,reason:'revision-exhausted'};states.set(id,{revision:s.revision+1,open:next});return {ok:true,revision:s.revision+1,panels};}
 return {snapshot,transition,boxes};
}

