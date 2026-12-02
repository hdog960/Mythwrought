// EN13 bounded same-ID support and fail-closed static paired door audit.
import {getEn13Buildings} from './en13-buildings.mjs';
import {getEn12ReinforcedBuildings,RELEASED_BODY} from './en12-physical-overlays.mjs';
const k=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
const dirs=[[0,-1],[1,0],[0,1],[-1,0]],hit=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-5&&a[i]<b[i+3]-1e-5),box=v=>[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1];
function reach(bp,m){
 const walk=(x,z)=>m.get(k(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!m.has(k(x,y,z)));
 const a=bp.openings.find(o=>o.type==='entrance'),q=[[a.x,a.z]],seen=new Set([xz(a.x,a.z)]);
 for(let i=0;i<q.length;i++)for(const [dx,dz] of dirs){let x=q[i][0]+dx,z=q[i][1]+dz;if(walk(x,z)&&!seen.has(xz(x,z))){seen.add(xz(x,z));q.push([x,z]);}}
 return bp.voxels.filter(v=>v.kind==='floor').every(v=>!walk(v.x,v.z)||seen.has(xz(v.x,v.z)))&&[...bp.routeTargets,...bp.openings.filter(o=>o.type!=='window')].every(v=>seen.has(xz(v.x,v.z)))?seen.size:0;
}
export function reinforceEn13(bp){
 if(!['r2:market-square:desert:small:03','r2:jeweler:mountain:medium:03'].includes(bp.id))throw Error('unassigned');
 const m=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),floor=bp.voxels.filter(v=>v.kind==='floor'),oak=(x,z,y)=>m.get(k(x,y,z))?.material==='pack2:013';
 const supports=floor.filter(v=>[2,3,4,5].every(y=>oak(v.x,v.z,y))),distance=v=>Math.min(...supports.map(s=>Math.abs(s.x-v.x)+Math.abs(s.z-v.z))),max=()=>Math.max(...floor.map(distance));
 const before=max(),sites=[],added=[],avoid=[...bp.openings.filter(o=>o.type!=='window'),...bp.routeTargets,...bp.voxels.filter(v=>['fixture','decor'].includes(v.kind))];
 for(let i=0;i<2;i++){
  const ranked=floor.filter(v=>[2,3,4,5].every(y=>!m.has(k(v.x,y,v.z)))&&m.get(k(v.x,0,v.z))?.material==='pack1:002'&&oak(v.x,v.z,1)&&oak(v.x,v.z,6)&&avoid.every(a=>Math.abs(a.x-v.x)+Math.abs(a.z-v.z)>=4)).sort((a,b)=>distance(b)-distance(a)||a.z-b.z||a.x-b.x);
  let found=false;for(const v of ranked){const trial=[2,3,4,5].map(y=>({x:v.x,y,z:v.z,kind:'wall',material:'pack2:013',role:'EN13 reinforced bearing pier'}));for(const t of trial)m.set(k(t.x,t.y,t.z),t);if(reach(bp,m)){added.push(...trial);sites.push([v.x,v.z]);supports.push(v);found=true;break;}for(const t of trial)m.delete(k(t.x,t.y,t.z));}if(!found)throw Error('no bounded site');
 }
 return {...bp,voxels:[...m.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...sites.map(([x,z])=>({x,z,roofElevation:6}))],reinforcement:{originalId:bp.id,quotaDelta:0,sourceOnly:true,sites,added,beforeMaxBearingDistance:before,afterMaxBearingDistance:max(),reachable:reach(bp,m)}};
}
export function getEn13ReinforcedBuildings(){return getEn13Buildings().map(reinforceEn13);}
export function auditEn13Pairs(bp,api,types=['entrance','internal-doorway']){
 const floors=new Set(bp.voxels.filter(v=>v.kind==='floor').map(v=>xz(v.x,v.z))),results=[];
 for(const type of types){
  const pending=bp.openings.filter(o=>o.type===type).slice();
  while(pending.length){
   const a=pending.shift(),near=pending.filter(b=>a.y===b.y&&Math.abs(a.x-b.x)+Math.abs(a.z-b.z)===1);
   if(near.length!==1)throw Error('ambiguous source pair '+bp.id);
   const b=near[0];pending.splice(pending.indexOf(b),1);
   const entries=[a,b],axis=a.x===b.x?'z':'x',record={id:bp.id,type,entries:entries.map(o=>[o.x,o.y,o.z]),sourceOnly:true,livePlaced:false,quotaDelta:0};
   const normal=dirs.filter(([dx,dz])=>(axis==='x'?dx===0:dz===0)&&entries.every(o=>type==='entrance'?!floors.has(xz(o.x+dx,o.z+dz))&&floors.has(xz(o.x-dx,o.z-dz)):floors.has(xz(o.x+dx,o.z+dz))&&floors.has(xz(o.x-dx,o.z-dz))));
   if(normal.length!==(type==='entrance'?1:2)){results.push({...record,qualified:false,reason:'invalid-approach'});continue;}
   const [dx,dz]=normal[0],yaw=dirs.findIndex(v=>v[0]===dx&&v[1]===dz),c=[(a.x+b.x+1)/2,a.y,(a.z+b.z+1)/2],r=RELEASED_BODY.radius,h=RELEASED_BODY.height,sweep=[c[0]-Math.abs(dx)*1.5-r,c[1],c[2]-Math.abs(dz)*1.5-r,c[0]+Math.abs(dx)*1.5+r,c[1]+h,c[2]+Math.abs(dz)*1.5+r];
   const obstacles=bp.voxels.filter(v=>hit(sweep,box(v))).map(v=>[v.x,v.y,v.z]);
   if(obstacles.length){results.push({...record,qualified:false,reason:'source-obstacle',obstacles});continue;}
   const variants=[];
   for(const turns of [[yaw,(yaw+2)%4],[(yaw+2)%4,yaw]]){
    const leaves=entries.flatMap((o,i)=>[0,1].map(dy=>({at:[o.x,o.y+dy,o.z],symbol:'pack2:020',rotation:turns[i]})));
    const boxes=open=>leaves.flatMap(l=>api.resolvePack2BuilderAsset(l.symbol,l.rotation,{open}).shape.boxes.map(b=>b.map((n,i)=>n+l.at[i%3])));
    const closed=boxes(false),opened=boxes(true),lat=axis==='x'?0:2,low=Math.min(a[axis],b[axis]);
    let end=low,gap=0;for(const [lo,hi] of closed.filter(b=>b[1]<c[1]+h&&b[4]>c[1]).map(b=>[b[lat],b[lat+3]]).sort((a,b)=>a[0]-b[0])){gap=Math.max(gap,lo-end);end=Math.max(end,hi);}gap=Math.max(gap,low+2-end);
    variants.push({leaves,openClear:!opened.some(b=>hit(sweep,b)),closedBlocks:closed.some(b=>hit(sweep,b)),largestClosedProjectedGap:gap,closedBoxes:closed.length,openBoxes:opened.length,otherCollision:[...closed,...opened].some(b=>bp.voxels.some(v=>hit(b,box(v))))});
   }
   const chosen=variants.find(v=>v.openClear&&v.closedBlocks&&v.largestClosedProjectedGap<2*r&&!v.otherCollision);
   results.push(chosen?{...record,qualified:true,normal:[dx,dz],sweep,...chosen}:{...record,qualified:false,reason:'no-physical-pair',variants});
  }
 }
 return results;
}
export function getEn13DoorAudit(api){return [...getEn13ReinforcedBuildings().flatMap(bp=>auditEn13Pairs(bp,api)),...getEn12ReinforcedBuildings().flatMap(bp=>auditEn13Pairs(bp,api,['internal-doorway']))];}
