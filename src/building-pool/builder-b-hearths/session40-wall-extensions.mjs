// HB6 S40 fixed, audited alternate wall extensions; no floor or original cell changes.
import {getHearthsSession40BearingSuccessors} from './session40-bearing.mjs';
import {auditHearthsServiceBearing} from './session24-bearing.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
const plans={"r1:stable:mountain:small:002":[],"r1:lighthouse:snow:small:004":[[38,22,6,10],[10,28,6,23],[24,28,6,23],[30,28,6,23]],"r1:harbor-office:mountain:small:002":[[26,18,6,11],[30,31,6,11],[37,24,6,11],[37,31,6,11]],"r1:lighthouse:snow:medium:003":[[15,31,6,10],[38,20,6,10],[51,31,6,10],[30,33,6,13],[30,39,6,13],[30,45,6,13],[37,46,6,13],[45,32,6,13]],"r1:stable:mountain:medium:001":[[17,5,6,7],[23,5,6,7],[24,10,6,7],[5,12,6,8],[5,18,6,8],[5,26,6,8],[11,12,6,8],[17,29,6,8]],"r1:harbor-office:snow:medium:003":[[43,33,6,7],[46,36,6,7],[55,27,6,7],[55,36,6,7],[8,8,6,8],[8,14,6,8],[8,20,6,8],[14,8,6,8]]};
const key=p=>p.join(','),solid=p=>p?.occupancy?.kind==='full-cell'&&['foundation','wall','partition','support'].includes(p.role),score=a=>a.unreachable.length+a.beyond5.length,shift=(a,p)=>a.map((v,i)=>v+p[i%3]),overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-7);
export function getHearthsSession40WallSuccessors(){return getHearthsSession40BearingSuccessors().map(s=>{
 const b=s.effective,map=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key)),protectedPortal=new Set(b.portals.flatMap(p=>{const [x,y,z]=p.at;return [p.at,[x-1,y,z],[x+1,y,z],[x,y,z-1],[x,y,z+1]]}).map(key)),added=[],extensions=[];
 const fixtures=b.placements.filter(p=>p.asset.startsWith('pack4:')).flatMap(p=>{const q=pack4BuilderPlacement(p);return [...q.physical.collision,...q.physical.visible.map(x=>x.bounds)].map(bb=>shift(bb,p.at));});
 let effective=b,after=s.after;
 for(const [x,z,start,top] of plans[b.id]){
  if(walk.has(key([x,1,z]))||protectedPortal.has(key([x,1,z]))||map.get(key([x,0,z]))?.role!=='foundation'||!map.get(key([x,top+1,z]))?.roofBacking)throw Error('Unsafe alternate site');
  for(let y=1;y<start;y++)if(!solid(map.get(key([x,y,z]))))throw Error('Ungrounded alternate site');
  const cells=[];for(let y=start;y<=top;y++){const at=[x,y,z],bb=[...at,...at.map(v=>v+1)];if(map.has(key(at))||!solid(map.get(key([x,y-1,z])))||fixtures.some(f=>overlap(bb,f)))throw Error('Unsafe alternate cell');const p={at,role:'support',asset:'live:wood',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},groundedPost:true,bearingSuccessor:'HB6-S40-wall-extension'};map.set(key(at),p);cells.push(p);added.push(p);}
  effective={...effective,placements:[...effective.placements,...cells]};const result=auditHearthsServiceBearing(effective);if(score(result)>=score(after)||result.unreachable.length>after.unreachable.length||result.groundedPosts!==result.postCells)throw Error('Non-improving alternate');after=result;extensions.push({at:[x,top+1,z],cells:cells.length});
 }
 return {id:b.id,original:s.original,standard:b,effective,before:s.before,standardAudit:s.after,after,piers:s.piers,extensions,quotaDelta:0};
});}
