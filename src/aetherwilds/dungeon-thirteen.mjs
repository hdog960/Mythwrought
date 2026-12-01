import {BIOMES} from './provider.mjs';
import {MATERIAL13} from './architecture-thirteen.mjs';
import {dungeonGraph12} from './dungeons-twelve.mjs';
const namesDungeon13=[['Whisper bridge chamber','Wind archive'],['Sap bridge hall','Elder archive'],['Cap crossing','Spore archive'],['Spectral crossing','Mourning archive'],['Facet crossing','Aurora archive'],['Bone crossing','Titan archive']];
export function dungeonRoom13(b,k){
 if(!Number.isInteger(b)||b<0||b>5||![0,1].includes(k))throw RangeError('room');
 const rx=10+b,rz=12-k*3+(b%3),h=7+k, [wall,trim,roof]=MATERIAL13.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map(),put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)<=rx-3||Math.abs(z)>rz-4:Math.abs(x)+Math.abs(z)<=rx+rz-2);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;
 // Crossing rooms have a narrow central bridge with full-depth side galleries; archive rooms have side shelves.
 put(x,0,z,Math.abs(x)<=2?trim:wall);const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 put(x,h,z,roof);
 if(k===0&&Math.abs(x)===3&&Math.abs(z)%4===0)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===1&&Math.abs(x)>=rx-4&&Math.abs(x)<=rx-2&&z%4===0)for(let y=1;y<=3;y++)put(x,y,z,trim);
 }
 return Object.freeze({id:'aw:dungeon-room:'+b+':'+(k===0?'crossing':'archive'),name:namesDungeon13[b][k],biome:BIOMES[b],kind:k===0?'crossing':'archive',cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
// Optional branch proposals retain original progression edges; no unlock/receipt state.
export function dungeonGraph13(b){const old=dungeonGraph12(b),prefix='aw:dungeon-room:'+b+':',rooms=[...old.rooms,prefix+'crossing',prefix+'archive'],extra=[['gallery','crossing','crossing-admission'],['crossing','archive','archive-admission'],['archive','gallery','return-verified']].map(([from,to,gate])=>Object.freeze({from:prefix+from,to:prefix+to,gate}));return Object.freeze({...old,rooms:Object.freeze(rooms),edges:Object.freeze([...old.edges,...extra])});}
export function optionalTransition13(b,v){if(!v||v.dimension!=='aetherwilds_v1'||v.resident!==true||v.pending!==false||v.ownerProof!==true||!Number.isSafeInteger(v.revision)||v.revision<0)return null;const e=dungeonGraph13(b).edges.slice(3).find(e=>e.from===v.from&&e.to===v.to&&e.gate===v.gate);return e?Object.freeze({kind:'request-owner-dungeon-transition',...e,expectedRevision:v.revision}):null;}
