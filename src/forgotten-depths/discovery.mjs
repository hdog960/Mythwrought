// FD13/14/15 detached physical observations and discovered-only map descriptors. Shared Navigation and Skill own rendering, markers and XP. No storage writes.
import {validateDungeonState} from './state.mjs';
import {secretCatalog} from './secrets.mjs';
export function compileDiscovery(graph,base,furnished,binding){
 if(graph.dungeonId!==base.dungeonId||graph.digest!==base.layoutDigest||binding?.identity?.dungeonId!==graph.dungeonId||binding.identity.layoutDigest!==graph.digest)throw Error("discovery identity");
 const identity=Object.freeze({...binding.identity}),rooms=new Map(base.rooms.map(q=>[q.id,q])),logical=new Map(graph.rooms.map(q=>[q.id,q])),edges=new Map(graph.edges.map(e=>[e.id,e])),adj=new Map(graph.rooms.map(q=>[q.id,[]])),keys=new Map(graph.keys.map(k=>[k.id,k])),secrets=new Map(secretCatalog(graph,base,furnished).map(q=>[q.id,q]));
 for(const e of graph.edges){adj.get(e.a).push(e);adj.get(e.b).push(e);}
 const gated=e=>e.kind==="stair"||e.kind==="hidden",other=(e,id)=>e.a===id?e.b:e.a;
 function integrity(raw){
  const s=validateDungeonState(raw,identity,binding.catalog),known=new Set(s.discovered),open=new Set(s.openDoors),solved=new Set(s.solvedPuzzles),defeated=new Set(s.defeatedBosses);
  if(known.size&&!known.has(graph.entrance))throw Error("missing discovered entrance");
  for(const id of open){const e=edges.get(id);if(e.kind==="stair"){const k=keys.get(e.keyId),upper=logical.get(e.a).floor<logical.get(e.b).floor?e.a:e.b;if(!known.has(k.room)||!known.has(upper))throw Error("stair without key discovery");}else{const p=secrets.get(id);if(!known.has(p.from)||p.requiredPuzzle&&!solved.has(p.requiredPuzzle))throw Error("secret without prerequisite");}}
  const reached=new Set(known.has(graph.entrance)?[graph.entrance]:[]);
  for(const id of reached)for(const e of adj.get(id)){const n=other(e,id);if(known.has(n)&&(!gated(e)||open.has(e.id)))reached.add(n);}
  if(reached.size!==known.size)throw Error("disconnected discovery");
  for(const field of ["disarmedTraps","solvedPuzzles","defeatedBosses","claimedRewards"])for(const id of s[field]){
   const roomId=id.slice(id.indexOf(":")+1);if(!known.has(roomId))throw Error("progression without discovery");
   if(field==="claimedRewards"&&["boss","miniboss"].includes(logical.get(roomId).role)&&!defeated.has(`encounter:${roomId}`))throw Error("reward without defeat");
  }
  return s;
 }
 function transition(raw,event,read,revision,verifyObservation){
  const s=integrity(raw),same=reason=>Object.freeze({state:s,reason,discovered:false,landmark:null});
  if(!event||event.dungeonId!==identity.dungeonId||event.layoutDigest!==identity.layoutDigest||event.profile!==identity.profile||event.sourceVersion!==identity.sourceVersion||typeof event.revision!=="string"||!event.revision||typeof revision!=="function"||revision()!==event.revision||typeof read!=="function"||typeof verifyObservation!=="function"||verifyObservation(event,identity)!==true)return same("unverified-observation");
  const q=rooms.get(event.roomId);if(!q)return same("unknown-room");if(s.discovered.includes(q.id))return same("already-discovered");
  if(q.id===graph.entrance){if(s.discovered.length||event.fromRoom!==null||event.kind!=="cave-entry")return same("wrong-entrance");}
  else{const e=adj.get(q.id).find(e=>other(e,q.id)===event.fromRoom&&e.id===event.edgeId);if(event.kind!=="room-entry"||!s.discovered.includes(event.fromRoom)||!e||gated(e)&&!s.openDoors.includes(e.id))return same("unreachable-entry");}
  const p=event.body;if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||p[0]<q.inner.x0+.28||p[0]>q.inner.x1+.72||p[2]<q.inner.z0+.28||p[2]>q.inner.z1+.72||Math.abs(p[1]-q.y-1)>.08)return same("outside-room");
  for(let x=Math.floor(p[0]-.28+1e-6);x<=Math.floor(p[0]+.28-1e-6);x++)for(let z=Math.floor(p[2]-.28+1e-6);z<=Math.floor(p[2]+.28-1e-6);z++){
   if(![3,8].includes(read(x,q.y,z))||read(x,q.y+1,z)!==0||read(x,q.y+2,z)!==0)return same("blocked-body");
  }
  if(revision()!==event.revision)return same("stale-source");
  const next=integrity({...s,discovered:[...s.discovered,q.id]});
  // Only meaningful generated landmark candidates, never XP or automatic award.
  const landmark=["entrance","boss"].includes(q.role)?Object.freeze({kind:q.role==="entrance"?"cave-entrance":"landmark",landmarkId:`fd-discovery:${q.id}`,identity,position:Object.freeze([...p]),status:"requires-committed-owner-verification"}):null;
  return Object.freeze({state:next,reason:"discovered",discovered:true,landmark});
 }
 function mapDescriptors(raw,floor){
  const s=integrity(raw);if(!Number.isInteger(floor)||floor<0||floor>=graph.floors.length)throw Error("invalid floor");
  const known=new Set(s.discovered),open=new Set(s.openDoors),claimed=new Set(s.claimedRewards),defeated=new Set(s.defeatedBosses);
  const visible=base.rooms.filter(q=>q.floor===floor&&known.has(q.id)).map(q=>Object.freeze({id:q.id,kind:q.role,x:q.x+.5,y:q.y+1,z:q.z+.5,claimed:claimed.has(`reward:${q.id}`),defeated:defeated.has(`encounter:${q.id}`)}));
  const links=graph.edges.filter(e=>known.has(e.a)&&known.has(e.b)&&(!gated(e)||open.has(e.id))&&(rooms.get(e.a).floor===floor||rooms.get(e.b).floor===floor)).map(e=>Object.freeze({id:e.id,from:e.a,to:e.b,kind:e.kind}));
  // No total room count, undiscovered coordinates, hidden edges, future floors or replacement map renderer.
  return Object.freeze({floor,rooms:Object.freeze(visible),links:Object.freeze(links)});
 }
 return Object.freeze({integrity,transition,mapDescriptors});
}
