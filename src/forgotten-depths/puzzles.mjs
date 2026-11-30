// FD9 detached physical puzzle observations; no XP, reward, live interaction or storage authority.
export function puzzleCatalog(base,furnished){
 const v=furnished.view(furnished.gates.map(g=>g.id)),out=[];
 for(const q of base.rooms){if(q.role!=="puzzle")continue;let h=2166136261;for(const c of `${base.dungeonId}/${q.id}/puzzle-v1`)h=Math.imul(h^c.charCodeAt(0),16777619);
  const kind=((h>>>8)%4===0)?"paired-switches":["rune-sequence","weighted-pedestals","dial-alignment"][(h>>>0)%3];
  const stations=[[-3,0],[0,-3],[3,0],[0,3]].map(([x,z],i)=>Object.freeze({id:`s${i}`,cell:Object.freeze([q.x+x,q.y+1,q.z+z])}));
  if(stations.some(s=>v.cell(...s.cell)!==2||v.cell(s.cell[0],s.cell[1]+1,s.cell[2])!==2||v.cell(s.cell[0],s.cell[1]-1,s.cell[2])!==1))throw Error("puzzle socket obstructed");
  const order=[0,1,2,3];let n=h>>>0;for(let i=3;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[order[i],order[j]]=[order[j],order[i]];}
  // Permutation of 0..3 cannot be the all-zero initial dial configuration.
  const target=kind==="paired-switches"?((h>>>16)&1?[0,1,0,1]:[1,0,1,0]):order;
  out.push(Object.freeze({id:`puzzle:${q.id}`,roomId:q.id,kind,stations:Object.freeze(stations),target:Object.freeze(target)}));
 }return Object.freeze(out);
}

export function initialPuzzleState(spec){return Object.freeze({id:spec.id,step:0,dials:Object.freeze([0,0,0,0]),solved:false,revision:0});}

function clearPuzzleSight(body,target,read,allowTarget=false){
 // Match the original voxel AABB's 1e-5 vertical contact tolerance; never snap the actor or the sight ray.
 // Traverse the short eye-height segment, including the actor's feet/head cells.
 if(read(Math.floor(body[0]),Math.floor(body[1]+1e-5),Math.floor(body[2]))!==0||read(Math.floor(body[0]),Math.floor(body[1]+1e-5)+1,Math.floor(body[2]))!==0)return false;
 const start=[body[0],body[1]+1.4,body[2]],end=[target[0]+.5,target[1]+1.4,target[2]+.5],n=Math.max(1,Math.ceil(Math.hypot(...end.map((x,i)=>x-start[i]))*8));
 if(n>48)return false;
 // Visit every positive-length voxel interval; fixed-distance sampling can skip
 // a narrow corner crossing even when both endpoints and actor bounds are clear.
 const cuts=[0,1],delta=end.map((x,i)=>x-start[i]);
 for(let j=0;j<3;j++){
  if(delta[j]===0)continue;
  for(let plane=Math.floor(Math.min(start[j],end[j]))+1;plane<Math.max(start[j],end[j]);plane++){
   const t=(plane-start[j])/delta[j];if(t>0&&t<1)cuts.push(t);
  }
 }
 cuts.sort((a,b)=>a-b);
 const clearAt=t=>read(...start.map((x,j)=>Math.floor(x+delta[j]*t)))===0;
 for(let i=0;i<cuts.length;i++){
  if(!clearAt(cuts[i]))return false;
  if(i>0&&cuts[i]>cuts[i-1]&&!clearAt((cuts[i]+cuts[i-1])/2))return false;
 }
 return allowTarget||read(...target)===0;
}
export function applyPuzzle(spec,state,event,readCell){
 if(!spec||state?.id!==spec.id||!Number.isSafeInteger(state.revision)||state.revision<0||state.revision>=Number.MAX_SAFE_INTEGER||!Number.isInteger(state.step)||state.step<0||state.step>4||!Array.isArray(state.dials)||state.dials.length!==4||state.dials.some(n=>!Number.isInteger(n)||n<0||n>3)||typeof state.solved!=="boolean"||typeof readCell!=="function")throw Error("invalid puzzle state");
 const same=reason=>Object.freeze({state,reason,solvedNow:false});
 if(!event||event.expectedRevision!==state.revision)return same("stale");
 if(state.solved)return same("already-solved");
 let step=state.step,dials=[...state.dials],solved=false;
 const idx=spec.stations.findIndex(s=>s.id===event.station);
 if(spec.kind==="weighted-pedestals"){
  if(event.type!=="inspect-weights")return same("wrong-action");
  const center=[(spec.stations[0].cell[0]+spec.stations[2].cell[0])/2,spec.stations[0].cell[1],(spec.stations[1].cell[2]+spec.stations[3].cell[2])/2],p=event.body;
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||Math.hypot(p[0]-center[0]-.5,p[1]-center[1],p[2]-center[2]-.5)>1.25||readCell(Math.floor(p[0]),Math.floor(p[1]+1e-5),Math.floor(p[2]))!==0||readCell(Math.floor(p[0]),Math.floor(p[1]+1e-5)+1,Math.floor(p[2]))!==0)return same("out-of-reach");
  if(spec.stations.some(s=>!clearPuzzleSight(p,s.cell,readCell,true)))return same("blocked-sight");
  const ids=spec.stations.map(s=>readCell(...s.cell));
  if(ids.some(id=>![0,3,4,8].includes(id)))return same("unknown-weight");
  solved=ids.every((id,i)=>spec.target.slice(0,2).includes(i)?id!==0:id===0);
  if(!solved)return same("weights-mismatch");
 }else{
  if(event.type!=="interact"||idx<0||readCell(...spec.stations[idx].cell)!==0||!Array.isArray(event.body)||event.body.length!==3||!event.body.every(Number.isFinite))return same("unavailable");
  const p=spec.stations[idx].cell;if(Math.hypot(event.body[0]-p[0]-.5,event.body[1]-p[1],event.body[2]-p[2]-.5)>2.5)return same("out-of-reach");
  if(!clearPuzzleSight(event.body,p,readCell))return same("blocked-sight");
  if(spec.kind==="rune-sequence"){step=idx===spec.target[step]?step+1:idx===spec.target[0]?1:0;solved=step===4;}
  else if(spec.kind==="paired-switches"){if(dials.some(n=>n>1))return same("invalid-switch-state");dials[idx]^=1;dials[(idx+1)%4]^=1;solved=dials.every((n,i)=>n===spec.target[i]);}
  else if(spec.kind==="dial-alignment"){dials[idx]=(dials[idx]+1)%4;solved=dials.every((n,i)=>n===spec.target[i]);}
  else return same("unknown-kind");
 }
 return Object.freeze({state:Object.freeze({id:spec.id,step,dials:Object.freeze(dials),solved,revision:state.revision+1}),reason:solved?"solved":"progress",solvedNow:solved});
}

const PUZZLE_CLUES=Object.freeze({"forgotten-prison":"The gaoler's tally","forbidden-archives":"The index of seals","eternal-catacombs":"The funeral procession","fallen-sanctuary":"The votive rite","abandoned-foundry":"The forge sequence","sunken-treasury":"The tribute ledger","drowned-kingdom":"The tidekeeper's record","shattered-conclave":"The fractured prophecy"});
export function inspectPuzzleClue(spec,theme,event,read){
 const title=PUZZLE_CLUES[theme?.id],idx=spec?.stations.findIndex(s=>s.id===event?.station);
 if(!title||idx<0||typeof read!=="function"||!Array.isArray(event?.body)||event.body.length!==3||!event.body.every(Number.isFinite))return null;
 const p=spec.stations[idx].cell,b=event.body;if(Math.hypot(b[0]-p[0]-.5,b[1]-p[1],b[2]-p[2]-.5)>2.5||read(Math.floor(b[0]),Math.floor(b[1]+1e-5),Math.floor(b[2]))!==0||read(Math.floor(b[0]),Math.floor(b[1]+1e-5)+1,Math.floor(b[2]))!==0)return null;
 if(![0,3,4,8].includes(read(...p))||!clearPuzzleSight(b,p,read,true))return null;
 const clue=spec.kind==="rune-sequence"?`Rite position ${spec.target.indexOf(idx)+1} of four`:spec.kind==="weighted-pedestals"?(spec.target.slice(0,2).includes(idx)?"This pedestal bears an offering mark.":"This pedestal bears an empty mark."):spec.kind==="paired-switches"?`Set lamp ${idx+1} ${spec.target[idx]?"lit":"dark"}; this switch toggles lamps ${idx+1} and ${(idx+1)%4+1}.`:`Align this dial to ${spec.target[idx]} marks.`;
 return Object.freeze({station:spec.stations[idx].id,title,clue});
}
