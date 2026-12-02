// S15 analytic upper route; real candidate stair/oak/roof producer, conservative window boxes.
import {joineryShape} from '../../block-packs/pack-2/joinery.mjs';
import {pack2Shape} from '../../block-packs/pack-2/definitions.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
export function auditSession15Upper(bp){
 const EPS=1e-8,R=.28,H=1.78,full=[0,0,0,1,1,1],cells=new Map();
 for(const p of bp.placements){let boxes;if(p.asset.startsWith('live:')||p.asset==='pack4:030')boxes=[full];else if(p.asset==='pack2:013')boxes=pack2Shape(59,0).boxes;else if(p.asset==='pack2:017')boxes=joineryShape(64,{rotation:p.joineryRotation,variant:'lower',open:false}).boxes;else if(p.asset==='pack3:023'||p.asset==='pack3:025')boxes=pack3RoofById(p.asset==='pack3:023'?109:111).collision.boxes;else throw Error(p.asset);cells.set(p.at.join(','),boxes.map(b=>b.map((v,i)=>v+p.at[i%3])));}
 let comparisons=0,supportChecks=0,sweeps=0;const failures=[],path=bp.upperNavigation.path,over=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>EPS);
 function sweep(a,b){sweeps++;const t=[Math.min(a[0],b[0])-R,Math.min(a[1],b[1]),Math.min(a[2],b[2])-R,Math.max(a[0],b[0])+R,Math.max(a[1],b[1])+H,Math.max(a[2],b[2])+R];for(let x=Math.floor(t[0]);x<=Math.floor(t[3]-EPS);x++)for(let y=Math.floor(t[1]);y<=Math.floor(t[4]-EPS);y++)for(let z=Math.floor(t[2]);z<=Math.floor(t[5]-EPS);z++)for(const u of cells.get([x,y,z].join(','))??[]){comparisons++;if(over(t,u))failures.push({a,b,u});}}
 for(const p of path){let supported=false;for(const y of [Math.floor(p[1]),Math.floor(p[1]-EPS)])for(const b of cells.get([Math.floor(p[0]),y,Math.floor(p[2])].join(','))??[]){supportChecks++;if(Math.abs(b[4]-p[1])<EPS&&p[0]>=b[0]&&p[0]<b[3]&&p[2]>=b[2]&&p[2]<b[5])supported=true;}if(!supported)failures.push({p,reason:'foot support'});}
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],lift=[a[0],b[1],a[2]];if(a[1]!==b[1])sweep(a,lift);sweep(lift,b);}
 return {id:bp.id,points:path.length,sweeps,comparisons,supportChecks,failures,passed:failures.length===0,scope:'Actual stair/oak/roof shapes; conservative window full-cell occupancy; analytic lift-horizontal body clearance, not runtime controller/load.'};
}
