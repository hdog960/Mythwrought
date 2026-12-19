import {BIOMES} from './provider.mjs';
import {MATERIAL10} from './content-ten.mjs';
export const BUILDING10_NAMES=Object.freeze([['Windbell cloister','Meadow echo shrine'],['Canopy workshop','Buried root library'],['Fungal amphitheatre','Spore cistern'],['Mist lantern lodge','Mourning crypt'],['Prismatic rotunda','Crystal echo chamber'],['Sun caravanserai','Giants memorial vault']]);
export function architecture10(b,below=false){
 if(!Number.isInteger(b)||b<0||b>5)throw RangeError('region');
 const rx=[9,8,10,7,10,12][b],rz=[6,9,7,8,10,7][b],h=below?5:6+b%2;
 const [wall,trim,roof]=MATERIAL10.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map();
 const put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(b===4?x*x/(rx*rx)+z*z/(rz*rz)<=1.06:b===2?Math.abs(x)+Math.abs(z)<=rx+rz-3:true);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;
 put(x,0,z,(x===0||z===0)?trim:wall);
 const boundary=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(boundary)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 put(x,h,z,roof);
 if(b===0&&Math.abs(x)===3&&z%4===0||b===1&&Math.abs(z)===3&&x%4===0&&Math.abs(x)>1||b===2&&Math.abs(x)===rx-3&&Math.abs(z)<3||b===3&&Math.abs(x)===4&&Math.abs(z)===4||b===4&&Math.abs(x)===5&&Math.abs(z)===3||b===5&&Math.abs(x)===rx-3&&z%3===0)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(!below&&((b%2===0&&z===0)||(b%2===1&&x===0)))put(x,h+1,z,trim);
 // Below-ground ribs and roof reinforcement use distinct layout, not a second copy.
 if(below&&Math.abs(x)>1&&Math.abs(x)%3===0&&z%4===0)put(x,h-1,z,trim);
 }
 return Object.freeze({id:'aw:architecture10:'+b+':'+(below?'below':'surface'),name:BUILDING10_NAMES[b][+below],biome:BIOMES[b],underground:below,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
