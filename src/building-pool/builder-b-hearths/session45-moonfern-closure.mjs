// HB6 S45 final Moonfern grounded root. One walk cell consumed; all room access retained.
import {getHearthsSession44WallSuccessors} from './session44-wall-extensions.mjs';
import {auditHearthsServiceBearing} from './session24-bearing.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
const key=p=>p.join(','),shift=(a,p)=>a.map((v,i)=>v+p[i%3]),overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-7),inside=(p,r)=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i]);
export function getHearthsSession45MoonfernClosure(){
 const original=getHearthsSession44WallSuccessors().find(s=>s.id==='r1:lighthouse:enchanted-forest:medium:002').effective,before=auditHearthsServiceBearing(original);
 if(before.unreachable.length||JSON.stringify(before.beyond5)!=='[[30,11,40]]'||before.groundedRoots!==86)throw Error('Moonfern baseline mismatch');
 const x=30,z=40,map=new Map(original.placements.map(p=>[key(p.at),p])),walk=new Set(original.walkable.map(key)),portalGuard=new Set(original.portals.flatMap(p=>{const [x,y,z]=p.at;return [p.at,[x-1,y,z],[x+1,y,z],[x,y,z-1],[x,y,z+1]]}).map(key));
 if(!walk.has(key([x,1,z]))||portalGuard.has(key([x,1,z]))||map.get(key([x,0,z]))?.role!=='foundation'||!map.get(key([x,11,z]))?.roofBacking)throw Error('unsafe root');
 const fixtures=original.placements.filter(p=>p.asset.startsWith('pack4:')).flatMap(p=>{const q=pack4BuilderPlacement(p);return [...q.physical.collision,...q.physical.visible.map(x=>x.bounds)].map(bb=>shift(bb,p.at));});
 const added=[];let comparisons=0;for(let y=1;y<11;y++){const at=[x,y,z],bb=[...at,...at.map(v=>v+1)];if(map.has(key(at)))throw Error('occupied root');for(const f of fixtures){comparisons++;if(overlap(bb,f))throw Error('fixture collision');}added.push({at,role:'support',asset:'live:wood',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},groundedPost:true,bearingSuccessor:'HB6-S45-nearby-root'});}
 const walkable=original.walkable.filter(p=>key(p)!==key([x,1,z])),set=new Set(walkable.map(key)),seen=new Set(),q=[walkable[0]];
 for(let i=0;i<q.length;i++){const v=q[i],k=key(v);if(!set.has(k)||seen.has(k))continue;seen.add(k);q.push([v[0]-1,1,v[2]],[v[0]+1,1,v[2]],[v[0],1,v[2]-1],[v[0],1,v[2]+1]);}
 if(seen.size!==set.size||!original.rooms.every(r=>walkable.some(p=>inside(p,r))))throw Error('disconnected room');
 for(const p of original.portals){const [x,y,z]=p.at,to=original.rooms.find(r=>r.id===p.to),from=original.rooms.find(r=>r.id===p.from);if(!set.has(key(p.at))||![[1,0],[0,1],[-1,0],[0,-1]].some(([dx,dz])=>{const a=[x-dx,y,z-dz],q=[x+dx,y,z+dz];return set.has(key(q))&&inside(q,to)&&(from?set.has(key(a))&&inside(a,from):!map.has(key([a[0],0,a[2]])));}))throw Error('room-side portal');}
 const effective={...original,placements:[...original.placements,...added],walkable},after=auditHearthsServiceBearing(effective);
 if(after.unreachable.length||after.beyond5.length||after.groundedRoots!==87||after.groundedPosts!==after.postCells||comparisons!==6540)throw Error('closure failed');
 return {id:original.id,original,effective,before,after,piers:[{at:[30,11,40],cells:10}],quotaDelta:0,comparisons};
}
