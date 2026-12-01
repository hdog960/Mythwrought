import {roomCatalog19} from './functionality-nineteen.mjs';
import {markedTrial20} from './dungeon-function-twenty.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
import {allocation17} from './materials-seventeen.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
// Compact sealed main progression spine; optional loops remain separate candidates.
// All geometry is local; opening a gate requires caller-provided approved state, not a grant.
export function sealedSpine22(b){
 if(!Number.isInteger(b)||b<0||b>5)return null;
 const rooms=roomCatalog19(b).slice(0,4);rooms[1]=markedTrial20(b);
 const graph=dungeonGraph15(b),mat=allocation17()[b].ids.at(-1),cells=new Map(),gates=[],ports=[],floor=new Set();
 function put(x,y,z,material){const k=key(x,y,z),old=cells.get(k);if(old)return old.material===material;cells.set(k,Object.freeze({x,y,z,material}));return true;}
 let offset=0,previous=null;
 for(const r of rooms){
  const [a,c]=r.entrances,rx=Math.max(...r.cells.map(v=>Math.abs(v.x))),h=Math.max(...r.cells.map(v=>v.y))+2;
  if(previous)offset=previous.exit.z+10-a.z;
  const entry={x:a.x,y:a.y,z:a.z+offset},exit={x:c.x,y:c.y,z:c.z+offset};
  for(const v of r.cells)if(!put(v.x,v.y,v.z+offset,v.material))return null;
  // Outer shell, with only the two original axial ports open. No original cell changes.
  const L=-rx-1,R=rx+1,F=entry.z-1,B=exit.z+1;
  for(let z=F;z<=B;z++)for(let x=L;x<=R;x++){
   const k=key(x,0,z);if(!cells.has(k))put(x,0,z,mat);
   put(x,h,z,mat);
   if(x===L||x===R||z===F||z===B)for(let y=1;y<h;y++){
    if((z===F||z===B)&&Math.abs(x)<=1&&y<=3)continue;
    if(!cells.has(key(x,y,z)))put(x,y,z,mat);
   }
  }
  const p=Object.freeze({id:r.id,offset,entry:Object.freeze(entry),exit:Object.freeze(exit),bounds:Object.freeze({L,R,F,B,h})});ports.push(p);
  if(previous){
   const edge=graph.edges.find(e=>e.from===previous.id&&e.to===r.id);if(!edge)return null;
   const gateZ=previous.exit.z+5,gateCells=[];
   for(let z=previous.exit.z+2;z<=entry.z-2;z++)for(let x=-2;x<=2;x++){
    put(x,0,z,mat);put(x,4,z,mat);if(Math.abs(x)===2)for(let y=1;y<=3;y++)put(x,y,z,mat);
    else if(z===gateZ)for(let y=1;y<=3;y++)gateCells.push(Object.freeze({x,y,z}));
   }
   gates.push(Object.freeze({...edge,cells:Object.freeze(gateCells),z:gateZ}));
  }
  previous=p;
 }
 // Seal the outermost entry and exit on the candidate boundary; no outside bypass.
 for(const z of [ports[0].bounds.F,ports.at(-1).bounds.B])for(let x=-1;x<=1;x++)for(let y=1;y<=3;y++)put(x,y,z,mat);
 for(const v of cells.values())if(v.y===0&&!cells.has(key(v.x,1,v.z))&&!cells.has(key(v.x,2,v.z)))floor.add(key(v.x,1,v.z));
 return Object.freeze({rooms:Object.freeze(ports),gates:Object.freeze(gates),cells:Object.freeze([...cells.values()]),walkable:Object.freeze([...floor]),gateMaterial:mat,requiresOwner:true});
}
// Read-only geometry selector. The caller's verified owner gate set is not minted here.
export function spineReach22(layout,open=[]){
 if(!layout||!Array.isArray(open)||new Set(open).size!==open.length||open.some(g=>!layout.gates.some(e=>e.gate===g)))return null;
 const safe=new Set(layout.walkable),blocked=new Set(layout.gates.filter(g=>!open.includes(g.gate)).flatMap(g=>g.cells.filter(v=>v.y===1).map(v=>key(v.x,v.y,v.z))));
 const s=layout.rooms[0].entry,start=key(s.x,s.y,s.z);if(!safe.has(start))return null;
 const q=[start],seen=new Set(q);
 for(let i=0;i<q.length;i++){const [x,y,z]=q[i].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=key(x+dx,y,z+dz);if(safe.has(k)&&!blocked.has(k)&&!seen.has(k)){seen.add(k);q.push(k);}}}
 return Object.freeze({rooms:Object.freeze(layout.rooms.filter(r=>seen.has(key(r.entry.x,r.entry.y,r.entry.z))).map(r=>r.id)),positions:seen.size});
}
