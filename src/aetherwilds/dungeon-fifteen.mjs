import {BIOMES} from './provider.mjs';
import {MATERIAL15} from './architecture-fifteen.mjs';
import {dungeonGraph14} from './dungeon-fourteen.mjs';
const kinds15=['workshop','observatory','vault','retreat'];
const namesDungeon15=[['Wind instrument workshop','Cloud observatory','Petal vault','Gale retreat'],['Sap workshop','Root observatory','Heartwood vault','Canopy retreat'],['Spore workshop','Cap observatory','Mycelium vault','Gill retreat'],['Mist workshop','Eclipse observatory','Veil vault','Shadow retreat'],['Facet workshop','Aurora observatory','Lumen vault','Prism retreat'],['Bone workshop','Titan observatory','Sun vault','Dune retreat']];
export function dungeonRoom15(b,k){
 if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>3)throw RangeError('room');
 const rx=9+b+k,rz=10+b%3+2*k,h=[6,9,7,5][k], [wall,trim,roof]=MATERIAL15.slice(b*3,b*3+3).map(v=>v[0]),cells=new Map(),put=(x,y,z,material)=>cells.set([x,y,z].join(','),Object.freeze({x,y,z,material}));
 const inside=(x,z)=>Math.abs(x)<=rx&&Math.abs(z)<=rz&&(k===0?Math.abs(x)<=rx-2||Math.abs(z)<=rz-2:k===1?(x/rx)**2+(z/rz)**2<=1.05:k===2?Math.abs(x)+Math.abs(z)<=rx+rz-3:true);
 for(let z=-rz;z<=rz;z++)for(let x=-rx;x<=rx;x++){if(!inside(x,z))continue;put(x,0,z,(Math.abs(x)<=1||z===0)?trim:wall);
 const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!inside(x+dx,z+dz));
 if(edge)for(let y=1;y<h;y++)if(!(Math.abs(x)<=1&&y<=3))put(x,y,z,wall);
 put(x,h,z,roof);
 if(k===0&&Math.abs(x)===rx-4&&Math.abs(z)%4===0&&Math.abs(z)<rz-3)put(x,1,z,trim);
 if(k===1&&Math.abs(x)===3&&Math.abs(z)===4)for(let y=1;y<h;y++)put(x,y,z,trim);
 if(k===2&&Math.abs(x)===rx-4&&Math.abs(z)%4<=1&&Math.abs(z)<rz-3)for(let y=1;y<=3;y++)put(x,y,z,trim);
 if(k===3&&z===0&&Math.abs(x)>2&&Math.abs(x)<rx-2)for(let y=1;y<h;y++)put(x,y,z,trim);
 }
 return Object.freeze({id:'aw:dungeon-room:'+b+':'+kinds15[k],name:namesDungeon15[b][k],biome:BIOMES[b],kind:kinds15[k],cells:Object.freeze([...cells.values()]),entrances:Object.freeze([{x:0,y:1,z:-rz},{x:0,y:1,z:rz}].map(Object.freeze))});
}
export function dungeonGraph15(b){const old=dungeonGraph14(b),p='aw:dungeon-room:'+b+':';return Object.freeze({...old,rooms:Object.freeze([...old.rooms,...kinds15.map(k=>p+k)]),edges:Object.freeze([...old.edges,...[['archive','workshop','workshop-admission'],['workshop','observatory','observatory-admission'],['observatory','archive','return-verified'],['council','vault','vault-admission'],['vault','retreat','retreat-admission'],['retreat','council','return-verified']].map(([from,to,gate])=>Object.freeze({from:p+from,to:p+to,gate}))])});}
export function optionalTransition15(b,v){if(!v||v.dimension!=='aetherwilds_v1'||v.resident!==true||v.pending!==false||v.ownerProof!==true||!Number.isSafeInteger(v.revision)||v.revision<0)return null;const e=dungeonGraph15(b).edges.slice(9).find(e=>e.from===v.from&&e.to===v.to&&e.gate===v.gate);return e?Object.freeze({kind:'request-owner-dungeon-transition',...e,expectedRevision:v.revision}):null;}
