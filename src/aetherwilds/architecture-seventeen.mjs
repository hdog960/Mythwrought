import {BIOMES} from './provider.mjs';
import {allocation17} from './materials-seventeen.mjs';
const namesArch17=[
 ['Petal assembly court','Cloud conservatory','Wind apothecary','Meadow guildhall','Gale posthouse','Cloud lookout'],
 ['Sap assembly court','Canopy conservatory','Root apothecary','Bough guildhall','Elder posthouse','Canopy lookout'],
 ['Cap assembly court','Spore conservatory','Gill apothecary','Mycelium guildhall','Mold posthouse','Cap lookout'],
 ['Veil assembly court','Mist conservatory','Fen apothecary','Eclipse guildhall','Haunt posthouse','Mist lookout'],
 ['Opal assembly court','Facet conservatory','Lumen apothecary','Prism guildhall','Aurora posthouse','Glint lookout'],
 ['Sun assembly court','Amber conservatory','Dune apothecary','Titan guildhall','Bone posthouse','Sun lookout']
];
export function architecture17(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>5)throw RangeError('shape');
 const rx=k===5?4+b%3:[12,10,9,13,8][k]+b,rz=k===5?4+Math.floor(b/3):[11,13,8,10,9][k]+b%3,h=[6,8,5,9,7,4][k];
 const [wall,trim,roof]=allocation17()[b].ids.slice(-3),cells=new Map(),put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)+Math.abs(z)<=rx+rz-3:k===1?(x/rx)**2+(z/rz)**2<=1.06:k===2?Math.abs(x)<=rx-2||Math.abs(z)<=rz-3:k===3?Math.abs(x)<=rx-3||Math.abs(z)>rz-3:k===4?Math.abs(z)<=rz-2||Math.abs(x)<rx-3:true);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;put(x,0,z,(x===0||z===0)?trim:wall);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++){const gate=Math.abs(x)<=1&&y<=3;const window=k===1&&y>=2&&y<=4&&Math.abs(x)%3===1;const court=k===0&&y>1&&Math.abs(z)%4!==0&&Math.abs(z)!==rz;if(!gate&&!window&&!court)put(x,y,z,wall);}
 if(k!==0||Math.abs(x)>=rx-3||Math.abs(z)>=rz-3)put(x,h,z,roof);
 if(k===0&&Math.abs(x)===rx-4&&z%5===0&&Math.abs(z)<rz-3)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===1&&Math.abs(x)===4&&Math.abs(z)%5===0&&Math.abs(z)<rz-3)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===2&&Math.abs(x)===rx-4&&Math.abs(z)%4<=1&&Math.abs(z)<rz-3)for(let y=1;y<=2;y++)put(x,y,z,trim);
 if(k===3&&z===0&&Math.abs(x)>3&&Math.abs(x)<rx-4)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===4&&Math.abs(x)===rx-4&&Math.abs(z)%4===0&&Math.abs(z)<rz-3)put(x,1,z,trim);
 if(k===5&&Math.abs(x)<=1&&Math.abs(z)<=1)for(let y=h+1;y<=h+2+b%2;y++)put(x,y,z,trim);
 if(k===1&&x===0)put(x,h+1,z,trim);
 }
 return Object.freeze({id:'aw:architecture17:'+b+':'+k,name:namesArch17[b][k],biome:BIOMES[b],aerial:k===5,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
