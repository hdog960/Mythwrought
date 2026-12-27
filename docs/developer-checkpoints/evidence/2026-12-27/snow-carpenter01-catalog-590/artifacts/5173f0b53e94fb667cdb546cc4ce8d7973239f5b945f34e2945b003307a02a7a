import {BIOMES} from './provider.mjs';
import {MATERIAL11} from './architecture-eleven.mjs';
export const MATERIAL12=Object.freeze([
 ['aw:wind-carved-tile','#99b7a0','#e3dfba'],['aw:cloud-fiberboard','#b5c9bd','#e9eee0'],['aw:meadow-inlay','#8eae73','#d7e2ae'],
 ['aw:elder-rune-brick','#82634b','#c1a079'],['aw:canopy-lattice','#9caa77','#dfd5a5'],['aw:root-ceramic','#a47955','#d9ba91'],
 ['aw:spore-laminate','#a17bb1','#e0b1cb'],['aw:mycelium-paver','#79b1a4','#cbe8c5'],['aw:fungal-inlay','#b58fa7','#edc4d9'],
 ['aw:ghost-brick','#515970','#9c9db0'],['aw:veil-ceramic','#72727f','#b7a8be'],['aw:mire-inlay','#687c76','#9ca8a4'],
 ['aw:prismatic-paver','#9ac9e3','#e9d4ed'],['aw:facet-laminate','#aab1d6','#e8d1df'],['aw:crystal-ceramic','#b2dcd9','#f0ecce'],
 ['aw:sun-laminate','#b68d53','#e6c78c'],['aw:bone-mosaic','#c8b38e','#f0e4c7'],['aw:dune-ceramic','#d1ab75','#ead0a0']
].map(Object.freeze));
const names12=Object.freeze([['Windmill storehouse','Buried wind archive'],['Root hospice','Sap reservoir'],['Spore drying hall','Cap cellars'],['Mist observatory','Veil ossuary'],['Facet artisan hall','Crystal cistern'],['Sun bazaar','Giant bone reliquary']]);
export function architecture12(b,below=false){
 if(!Number.isInteger(b)||b<0||b>5)throw RangeError('biome');
 const rx=[10,11,9,10,13,12][b],rz=[8,9,12,11,9,10][b],h=below?5:7+b%2;
 const [wall,trim,roof]=MATERIAL12.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map();
 const put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 // Six distinct plan families; underground construction has additional internal crosswalls with doors.
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(b===0?Math.abs(x)<=rx-3||Math.abs(z)<=rz-3:b===1?Math.abs(x)+Math.abs(z)<=rx+rz-3:b===2?Math.abs(x)<=rx-2||Math.abs(z)>rz/3:b===3?Math.abs(x)<=rx-2||Math.abs(z)<rz/2:b===4?(x/rx)**2+(z/rz)**2<=1.08:Math.abs(z)<=rz-2||Math.abs(x)<rx-3);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;
 put(x,0,z,(x===0||z===0)?trim:wall);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 put(x,h,z,roof);
 if(below&&z===0&&Math.abs(x)>2&&Math.abs(x)<rx-1)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(!below&&Math.abs(x)===4+b%3&&z%4===0)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(!below&&(b%2===0?z===0:x===0))put(x,h+1,z,trim);
 }
 return Object.freeze({id:'aw:architecture12:'+b+':'+(+below),name:names12[b][+below],biome:BIOMES[b],underground:below,cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
