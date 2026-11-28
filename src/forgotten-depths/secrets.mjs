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
