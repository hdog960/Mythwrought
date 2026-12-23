import {BIOMES} from './provider.mjs';
export const MATERIAL16=Object.freeze([
 ['aw:petal-slate','#adc5a1','#eadab9'],['aw:wind-lattice','#a0b7a8','#dfeddc'],['aw:cloud-porcelain','#c7d9db','#f0eeea'],
 ['aw:root-slate','#887654','#bdac81'],['aw:sap-lattice','#a98a5e','#dac69b'],['aw:elder-mosaic','#84a775','#d9d5a1'],
 ['aw:gill-slate','#ab89bc','#e3c1d8'],['aw:cap-lattice','#83b4a6','#d8e4c6'],['aw:spore-porcelain','#c5a5d3','#efcddc'],
 ['aw:fen-slate','#60756e','#b2bfb7'],['aw:veil-lattice','#777587','#b6b0cb'],['aw:mist-mosaic','#69677c','#9faeb8'],
 ['aw:facet-slate','#9bbdd9','#e6d3ed'],['aw:lumen-lattice','#9cd1c6','#deead6'],['aw:aurora-porcelain','#b3b7e0','#f1d9e2'],
 ['aw:dune-slate','#bd975d','#f0d1a2'],['aw:bone-lattice','#cfbc9a','#f0e4c7'],['aw:titan-fired-porcelain','#cbb178','#e9cd9c']
].map(Object.freeze));
const name16=[['Petal cloister court','Wind smithy','Cloud signal station','Meadow covered bridge','Sky bell refuge'],['Root cloister court','Sap smithy','Canopy signal station','Bough covered bridge','Canopy sky refuge'],['Cap cloister court','Spore smithy','Gill signal station','Mycelium covered bridge','Spore sky refuge'],['Fen cloister court','Veil smithy','Mist signal station','Eclipse covered bridge','Spectral sky refuge'],['Facet cloister court','Lumen smithy','Aurora signal station','Prism covered bridge','Glint sky refuge'],['Sun cloister court','Bone smithy','Titan signal station','Dune covered bridge','Sun sky refuge']];
export function architecture16(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>4)throw RangeError('shape');
 const rx=[10,9,7,6,11][k]+b,rz=[11,8,7,17,9][k]+b%3,h=[5,7,12,6,8][k], [stone,trim,roof]=MATERIAL16.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map();
 const put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k!==4||Math.abs(x)+Math.abs(z)<=rx+rz-4);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;
 put(x,0,z,(x===0||Math.abs(z)===rz)?trim:stone);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 // Open colonnade, smithy work bays, narrow signal tower, bridge rails, enclosed island refuge.
 if(edge)for(let y=1;y<h;y++){
 const gate=Math.abs(x)<=1&&y<=3;
 const wall=k===0?Math.abs(z)===rz||Math.abs(z)%4===0:k===1?true:k===2?true:k===3?y===1||Math.abs(z)%5===0:k===4?true:false;
 if(!gate&&wall)put(x,y,z,stone);}
 if(k!==0||Math.abs(x)>=rx-3||Math.abs(z)>=rz-3)put(x,h,z,roof);
 if(k===0&&Math.abs(x)===rx-4&&Math.abs(z)%4===0&&Math.abs(z)<rz-3)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===1&&Math.abs(x)===rx-3&&Math.abs(z)%5<=1&&Math.abs(z)<rz-3)for(let y=1;y<=2;y++)put(x,y,z,trim);
 if(k===2&&Math.abs(x)<=1&&Math.abs(z)<=1)for(let y=h+1;y<=h+5;y++)put(x,y,z,trim);
 if(k===3&&Math.abs(x)===rx&&Math.abs(z)%5===0)put(x,h+1,z,trim);
 if(k===4&&Math.abs(x)===4&&Math.abs(z)===3)for(let y=1;y<h;y++)put(x,y,z,trim);
 }
 return Object.freeze({id:'aw:architecture16:'+b+':'+k,name:name16[b][k],biome:BIOMES[b],aerial:k===4,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
