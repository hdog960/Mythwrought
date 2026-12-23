import {BIOMES} from './provider.mjs';
import {MATERIAL14} from './architecture-fourteen.mjs';
import {dungeonGraph13} from './dungeon-thirteen.mjs';
const namesDungeon14=[['Wind cistern','Gale council'],['Sap reservoir','Root council'],['Spore reservoir','Cap council'],['Mist cistern','Eclipse council'],['Prism reservoir','Lumen council'],['Titan cistern','Sun council']];
export function dungeonRoom14(b,k){
 if(!Number.isInteger(b)||b<0||b>5||![0,1].includes(k))throw RangeError('room');
 const rx=10+b+(k===1?2:0),rz=10+(b%3)+(k===0?2:0),h=7+k,[wall,trim,roof]=MATERIAL14.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map(),put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)+Math.abs(z)<=rx+rz-2:(x/rx)**2+(z/rz)**2<=1.04);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;
 // Solid floor and recessed side reservoirs separated from the passage by a raised curb.
 put(x,0,z,Math.abs(x)<=2?trim:wall);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 put(x,h,z,roof);
 if(k===0&&Math.abs(x)===4&&Math.abs(z)%5===0)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===1&&Math.abs(x)>=4&&Math.abs(x)<=rx-4&&Math.abs(z)===3)put(x,1,z,trim);
 }
 return Object.freeze({id:'aw:dungeon-room:'+b+':'+(k===0?'reservoir':'council'),name:namesDungeon14[b][k],biome:BIOMES[b],kind:k===0?'reservoir':'council',cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
export function dungeonGraph14(b){const old=dungeonGraph13(b),p='aw:dungeon-room:'+b+':';return Object.freeze({...old,rooms:Object.freeze([...old.rooms,p+'reservoir',p+'council']),edges:Object.freeze([...old.edges,...[['trial','reservoir','reservoir-admission'],['reservoir','council','council-admission'],['council','trial','return-verified']].map(([from,to,gate])=>Object.freeze({from:p+from,to:p+to,gate}))])});}
export function optionalTransition14(b,v){if(!v||v.dimension!=='aetherwilds_v1'||v.resident!==true||v.pending!==false||v.ownerProof!==true||!Number.isSafeInteger(v.revision)||v.revision<0)return null;const e=dungeonGraph14(b).edges.slice(6).find(e=>e.from===v.from&&e.to===v.to&&e.gate===v.gate);return e?Object.freeze({kind:'request-owner-dungeon-transition',...e,expectedRevision:v.revision}):null;}
