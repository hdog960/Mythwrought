// Deterministic view-coverage suggestion before an installed run. No movement,
// placement or visual qualification is granted by this read-only graph search.
import assert from 'node:assert/strict';import {physicalRegionAt} from '../../src/world-height.mjs';import {housePositions} from '../../src/civilization/hearth-materializer.mjs';
const key=p=>p.join(','),center=([x,y,z])=>[x+.5,y,z+.5],neighbors=([x,y,z])=>[[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]];
export function selectPrestigeOwnerRoute(original,pose,{maxStops=32,ownerReach=1}={}){
 const facing=['north','east','south','west'][pose.turns];assert(facing&&Array.isArray(original.walkable)&&original.walkable.length&&ownerReach===1);
 const source=new Map(original.walkable.map(p=>[key(p),p]));const portal=original.portals.find(p=>p.from==='outside'&&p.passable);assert(portal);const start=source.get(key(portal.at))??source.get(key([portal.at[0],portal.at[1],portal.at[2]+1]));assert(start,'no authored entry floor');
 // Stops stay in authored coordinates, as the launcher takes them. Only the observed sections use the placed turn.
 const {at:global}=housePositions({original},{...pose,entrances:[{facing}]}),region=p=>physicalRegionAt(...global(p));
 const ownerMap=new Map();for(const {at} of original.placements){const o=region(at);ownerMap.set(o.key,{cx:o.cx,cz:o.cz});}
 const pending=new Set(ownerMap.keys()),cover=p=>{const r=region(p),hits=[];for(const k of pending){const o=ownerMap.get(k);if(Math.max(Math.abs(r.cx-o.cx),Math.abs(r.cz-o.cz))<=ownerReach)hits.push(k);}return hits;};
 const remove=p=>cover(p).forEach(k=>pending.delete(k));const path=[start];let current=start;remove(current);
 while(pending.size){const q=[current],prev=new Map([[key(current),null]]),distance=new Map([[key(current),0]]);for(let i=0;i<q.length;i++){const p=q[i];for(const n of neighbors(p)){const k=key(n);if(source.has(k)&&!prev.has(k)){prev.set(k,p);distance.set(k,i===0?1:distance.get(key(p))+1);q.push(n);}}}
 let pick;for(const p of q){const hits=cover(p).length;if(!hits)continue;const dist=distance.get(key(p)),score=hits*16-dist;if(!pick||score>pick.score||score===pick.score&&dist<pick.dist)pick={p,score,dist};}if(!pick)return {ok:false,reason:'no-ground-route-to-all-owners',missing:[...pending]};
 const walk=[];for(let p=pick.p;p;p=prev.get(key(p)))walk.push(p);walk.reverse();for(const p of walk.slice(1)){path.push(p);remove(p);}current=pick.p;
 }
 // Keep waypoints at direction changes and at the final exact grounded stop.
 const selected=path.filter((p,i)=>i===0||i===path.length-1||p[0]-path[i-1][0]!==path[i+1][0]-p[0]||p[2]-path[i-1][2]!==path[i+1][2]-p[2]);if(selected.length>maxStops)return {ok:false,reason:'owner-route-needs-longer-path',stops:selected.length};return {ok:true,suggestedStops:selected.map(center),pathCells:path.length,ownerKeys:[...ownerMap.keys()].sort(),authority:'advisory-only'};
}
