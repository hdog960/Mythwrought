// FD9 detached physical puzzle observations; no XP, reward, live interaction or storage authority.
export function puzzleCatalog(base,furnished){
 const v=furnished.view(furnished.gates.map(g=>g.id)),out=[];
 for(const q of base.rooms){if(q.role!=="puzzle")continue;let h=2166136261;for(const c of `${base.dungeonId}/${q.id}/puzzle-v1`)h=Math.imul(h^c.charCodeAt(0),16777619);
  const kind=["rune-sequence","weighted-pedestals","dial-alignment"][(h>>>0)%3];
  const stations=[[-3,0],[0,-3],[3,0],[0,3]].map(([x,z],i)=>Object.freeze({id:`s${i}`,cell:Object.freeze([q.x+x,q.y+1,q.z+z])}));
  if(stations.some(s=>v.cell(...s.cell)!==2||v.cell(s.cell[0],s.cell[1]+1,s.cell[2])!==2||v.cell(s.cell[0],s.cell[1]-1,s.cell[2])!==1))throw Error("puzzle socket obstructed");
  const order=[0,1,2,3];let n=h>>>0;for(let i=3;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[order[i],order[j]]=[order[j],order[i]];}
  // Permutation of 0..3 cannot be the all-zero initial dial configuration.
  out.push(Object.freeze({id:`puzzle:${q.id}`,roomId:q.id,kind,stations:Object.freeze(stations),target:Object.freeze(order)}));
 }return Object.freeze(out);
}

export function initialPuzzleState(spec){return Object.freeze({id:spec.id,step:0,dials:Object.freeze([0,0,0,0]),solved:false,revision:0});}

export function applyPuzzle(spec,state,event,readCell){
 if(!spec||state?.id!==spec.id||!Number.isSafeInteger(state.revision)||state.revision<0||state.revision>=Number.MAX_SAFE_INTEGER||!Number.isInteger(state.step)||state.step<0||state.step>4||!Array.isArray(state.dials)||state.dials.length!==4||state.dials.some(n=>!Number.isInteger(n)||n<0||n>3)||typeof state.solved!=="boolean"||typeof readCell!=="function")throw Error("invalid puzzle state");
 const same=reason=>Object.freeze({state,reason,solvedNow:false});
 if(!event||event.expectedRevision!==state.revision)return same("stale");
 if(state.solved)return same("already-solved");
 let step=state.step,dials=[...state.dials],solved=false;
 const idx=spec.stations.findIndex(s=>s.id===event.station);
 if(spec.kind==="weighted-pedestals"){
  if(event.type!=="inspect-weights")return same("wrong-action");
  const ids=spec.stations.map(s=>readCell(...s.cell));
  if(ids.some(id=>![0,3,4,8].includes(id)))return same("unknown-weight");
  solved=ids.every((id,i)=>spec.target.slice(0,2).includes(i)?id!==0:id===0);
  if(!solved)return same("weights-mismatch");
 }else{
  if(event.type!=="interact"||idx<0||readCell(...spec.stations[idx].cell)!==0||!Array.isArray(event.body)||event.body.length!==3||!event.body.every(Number.isFinite))return same("unavailable");
  const p=spec.stations[idx].cell;if(Math.hypot(event.body[0]-p[0]-.5,event.body[1]-p[1],event.body[2]-p[2]-.5)>2.5)return same("out-of-reach");
  if(spec.kind==="rune-sequence"){step=idx===spec.target[step]?step+1:idx===spec.target[0]?1:0;solved=step===4;}
  else if(spec.kind==="dial-alignment"){dials[idx]=(dials[idx]+1)%4;solved=dials.every((n,i)=>n===spec.target[i]);}
  else return same("unknown-kind");
 }
 return Object.freeze({state:Object.freeze({id:spec.id,step,dials:Object.freeze(dials),solved,revision:state.revision+1}),reason:solved?"solved":"progress",solvedNow:solved});
}
