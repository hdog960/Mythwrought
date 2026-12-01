// HB6 S41 fixed, audited alternate wall extensions; no floor or original cell changes.
import {getHearthsSession41BearingSuccessors} from './session41-bearing.mjs';
import {auditHearthsServiceBearing} from './session24-bearing.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
const plans={"r1:lighthouse:snow:small:004":[],"r1:harbor-office:mountain:small:002":[[25,35,6,9]],"r1:lighthouse:snow:medium:003":[[45,40,6,13],[45,46,6,13],[3,15,6,24],[52,17,6,30],[56,34,6,30],[59,24,6,30]],"r1:stable:mountain:medium:001":[[19,12,6,8],[23,29,6,8],[15,41,6,9],[22,41,6,9],[23,49,6,9],[29,49,6,9],[39,41,6,9],[42,44,6,9]],"r1:harbor-office:snow:medium:003":[[22,8,6,8],[23,14,6,8],[23,20,6,8],[14,32,6,9],[14,38,6,9],[14,44,6,9],[21,45,6,9],[29,32,6,9]],"r1:stable:mountain:medium:005":[[12,34,6,7],[12,40,6,7],[13,45,6,7],[22,34,6,7],[25,12,6,8],[25,18,6,8],[31,12,6,8],[36,13,6,8]],"r1:lighthouse:enchanted-forest:medium:002":[[19,35,6,7],[19,41,6,7],[20,46,6,7],[25,35,6,7],[28,46,6,7],[5,20,6,8],[5,26,6,8],[5,32,6,8]],"r1:farm-barn:snow:large:002":[[3,32,6,6],[58,32,6,7],[21,3,6,9],[32,3,6,9],[32,19,6,9],[8,20,6,11],[31,34,6,11],[40,20,6,11]],"r1:lighthouse:desert:large:003":[[24,45,6,6],[31,53,6,6],[39,47,6,6],[39,53,6,6],[4,19,6,7],[4,25,6,7],[4,33,6,7],[4,39,6,7]]};
const key=p=>p.join(','),solid=p=>p?.occupancy?.kind==='full-cell'&&['foundation','wall','partition','support'].includes(p.role),score=a=>a.unreachable.length+a.beyond5.length,shift=(a,p)=>a.map((v,i)=>v+p[i%3]),overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-7);
export function getHearthsSession41WallSuccessors(){return getHearthsSession41BearingSuccessors().map(s=>{
 const b=s.effective,map=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key)),protectedPortal=new Set(b.portals.flatMap(p=>{const [x,y,z]=p.at;return [p.at,[x-1,y,z],[x+1,y,z],[x,y,z-1],[x,y,z+1]]}).map(key)),added=[],extensions=[];
 const fixtures=b.placements.filter(p=>p.asset.startsWith('pack4:')).flatMap(p=>{const q=pack4BuilderPlacement(p);return [...q.physical.collision,...q.physical.visible.map(x=>x.bounds)].map(bb=>shift(bb,p.at));});
 let effective=b,after=s.after;
 for(const [x,z,start,top] of plans[b.id]){
  if(walk.has(key([x,1,z]))||protectedPortal.has(key([x,1,z]))||map.get(key([x,0,z]))?.role!=='foundation'||!map.get(key([x,top+1,z]))?.roofBacking)throw Error('Unsafe alternate site');
  for(let y=1;y<start;y++)if(!solid(map.get(key([x,y,z]))))throw Error('Ungrounded alternate site');
  const cells=[];for(let y=start;y<=top;y++){const at=[x,y,z],bb=[...at,...at.map(v=>v+1)];if(map.has(key(at))||!solid(map.get(key([x,y-1,z])))||fixtures.some(f=>overlap(bb,f)))throw Error('Unsafe alternate cell');const p={at,role:'support',asset:'live:wood',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},groundedPost:true,bearingSuccessor:'HB6-S41-wall-extension'};map.set(key(at),p);cells.push(p);added.push(p);}
  effective={...effective,placements:[...effective.placements,...cells]};const result=auditHearthsServiceBearing(effective);if(score(result)>=score(after)||result.unreachable.length>after.unreachable.length||result.groundedPosts!==result.postCells)throw Error('Non-improving alternate');after=result;extensions.push({at:[x,top+1,z],cells:cells.length});
 }
 return {id:b.id,original:s.original,standard:b,effective,before:s.before,standardAudit:s.after,after,piers:s.piers,extensions,quotaDelta:0};
});}
