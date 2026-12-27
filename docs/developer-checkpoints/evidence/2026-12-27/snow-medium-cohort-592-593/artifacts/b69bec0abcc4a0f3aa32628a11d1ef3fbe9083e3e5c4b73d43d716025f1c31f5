import {BIOMES} from './provider.mjs';
export const ARCHITECTURE_NAMES=Object.freeze(['Windward shelter','Root archive','Spore observatory','Mire refuge','Prism atelier','Sunward court']);
const floorMat=['aw:verdant-stone','aw:rootstone','aw:glowing-fungal-stone','aw:cursed-stone','aw:refracted-marble','aw:gold-sandstone'];
const accent=['aw:dreamwood','aw:living-bark','aw:cyan-mycelium','aw:bog-clay','aw:radiant-moss','aw:woven-grass'];
// Authored independent build shapes; no main-world stamp or player-edit mutation.
export function architecture8(b){
 if(!Number.isInteger(b)||b<0||b>5)throw RangeError('biome');
 const cells=new Map(),put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const rx=[5,6,7,5,7,8][b],rz=[4,7,5,8,6,5][b],height=[4,6,5,4,7,5][b];
 const inside=(x,z)=>b===2?Math.abs(x)/rx+Math.abs(z)/rz<=1.35:b===4?Math.abs(x)+Math.abs(z)<=rx+1:Math.abs(x)<=rx&&Math.abs(z)<=rz;
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++)if(inside(x,z)){
 put(x,0,z,floorMat[b]);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>!inside(x+u,z+v)||Math.abs(x+u)>rx||Math.abs(z+v)>rz);
 if(edge)for(let y=1;y<=height;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,floorMat[b]);
 const roof=height+1+(b===0?Math.floor((rz-Math.abs(z))/2):b===1?Math.floor((rx-Math.abs(x))/2):b===2?Math.floor(Math.max(0,3-Math.hypot(x,z)/2)):b===4?Math.floor(Math.max(0,4-(Math.abs(x)+Math.abs(z))/3)):b===5?Math.floor((rx-Math.abs(x))/3):0);
 put(x,roof,z,accent[b]);
 if(edge)for(let y=height+1;y<roof;y++)put(x,y,z,floorMat[b]);
 }
 for(const x of [-2,2])for(let y=1;y<=2;y++)put(x,y,0,accent[b]);
 return Object.freeze({id:'aw:architecture:'+b,name:ARCHITECTURE_NAMES[b],biome:BIOMES[b],cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
