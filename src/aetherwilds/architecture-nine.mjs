import {BIOMES} from './provider.mjs';
import {architecture8} from './architecture-eight.mjs';
import {MATERIAL9} from './content-nine.mjs';
const dirs9=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const k9=(x,y,z)=>[x,y,z].join(',');
export function reinforce8(b){
 const a=architecture8(b),cells=new Map(a.cells.map(v=>[k9(v.x,v.y,v.z),v]));
 const floors=a.cells.filter(v=>v.y===0),roofY=Math.min(...a.cells.filter(v=>v.y>=4&&v.material!==floors[0].material).map(v=>v.y));
 // Continuous ceiling diaphragm connects the stepped roof to the wall ring.
 const ceiling=[5,7,6,5,8,6][b];
 const put=(x,y,z,m)=>cells.set(k9(x,y,z),Object.freeze({x,y,z,material:m}));
 for(const v of floors){put(v.x,ceiling,v.z,MATERIAL9[b*3][0]);const top=Math.max(...a.cells.filter(q=>q.x===v.x&&q.z===v.z).map(q=>q.y));for(let y=ceiling+1;y<top;y++)put(v.x,y,v.z,MATERIAL9[b*3][0]);}
 return Object.freeze({...a,cells:Object.freeze([...cells.values()])});
}
export const NAMES9=Object.freeze([['Meadow waystation','Wind crypt'],['Root council hall','Root cistern'],['Spore market','Mycelial vault'],['Mire watchhall','Ash ossuary'],['Prism gallery','Facet reliquary'],['Sun caravan court','Sandstone refuge']]);
// Two independent building families per region. No natural stamp yet.
export function architecture9(b,underground=false){
 if(!Number.isInteger(b)||b<0||b>5)throw RangeError('biome');
 const rx=[7,9,8,6,10,9][b],rz=underground?[5,6,7,8,5,7][b]:[6,5,8,7,6,8][b],h=underground?4:5+b%3;
 const cells=new Map(),put=(x,y,z,m)=>cells.set(k9(x,y,z),Object.freeze({x,y,z,material:m}));
 const [stone,trim,tile]=MATERIAL9.slice(b*3,b*3+3).map(v=>v[0]);
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&!(Math.abs(x)>rx-2&&Math.abs(z)>rz-2&&b%3===1);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++)if(inside(x,z)){
 put(x,0,z,Math.abs(x)<=1?trim:stone);
 const wall=dirs9.filter(d=>d[1]===0).some(([dx,_,dz])=>!inside(x+dx,z+dz));
 if(wall)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,y===h-1?trim:stone);
 put(x,h,z,tile);
 // Roof ribs joined to the ceiling; internal pillars separate side bays.
 if(!underground&&((b%2===0&&z%3===0)||(b%2===1&&x%3===0)))put(x,h+1,z,trim);
 if(underground&&Math.abs(x)===3&&z%4===0)for(let y=1;y<h;y++)put(x,y,z,stone);
 if(!underground&&Math.abs(x)===rx-2&&z%4===0)for(let y=1;y<h;y++)put(x,y,z,trim);
 }
 return Object.freeze({id:'aw:architecture9:'+b+':'+(underground?'below':'surface'),name:NAMES9[b][+underground],biome:BIOMES[b],underground,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
export function auditBuilding9(a){
 const cells=new Set(a.cells.map(v=>k9(v.x,v.y,v.z))),floor=a.cells.filter(v=>v.y===0),walk=new Set(floor.filter(v=>!cells.has(k9(v.x,1,v.z))&&!cells.has(k9(v.x,2,v.z))).map(v=>k9(v.x,1,v.z)));
 const flood=(starts,allowed,dirs)=>{const seen=new Set(),q=[];for(const v of starts){const k=k9(...v);if(allowed.has(k)&&!seen.has(k)){seen.add(k);q.push(v);}}for(let i=0;i<q.length;i++)for(const d of dirs){const v=q[i].map((x,j)=>x+d[j]),k=k9(...v);if(allowed.has(k)&&!seen.has(k)){seen.add(k);q.push(v);}}return seen;};
 const grounded=flood(floor.map(v=>[v.x,0,v.z]),cells,dirs9),access=flood([[a.entrances[0].x,1,a.entrances[0].z]],walk,dirs9.filter(d=>d[1]===0));
 return Object.freeze({cells:cells.size,grounded:grounded.size,walkable:walk.size,reachable:access.size,exit:access.has(k9(a.entrances[1].x,1,a.entrances[1].z))});
}
