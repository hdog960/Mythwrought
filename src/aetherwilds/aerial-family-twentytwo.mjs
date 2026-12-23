import {BIOMES} from './provider.mjs';
import {architecture21} from './architecture-twentyone.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const issued17=new WeakMap(),aerialBlueprint17=new Map(),keyA17=(x,y,z)=>[x,y,z].join(',');
export function planAerial22(world,i,j,{experimental=false,family=4}={}){
 if(![4,5].includes(family)||experimental!==true||world?.metadata?.compositionRevision!==11||hasOverlay16(world.metadata)||![i,j].every(Number.isSafeInteger)||Math.abs(i)>100000||Math.abs(j)>100000)return null;
 const s=world.aerialSite(i,j);if(!s)return null;const b=BIOMES.indexOf(s.biome);if(b<0)return null;
 const bk=b+':'+family;if(!aerialBlueprint17.has(bk))aerialBlueprint17.set(bk,architecture21(b,family));const a=aerialBlueprint17.get(bk),floor=a.cells.filter(c=>c.y===0);
 const rx=Math.max(...floor.map(c=>Math.abs(c.x))),rz=Math.max(...floor.map(c=>Math.abs(c.z))),maxY=Math.max(...a.cells.map(c=>c.y));
 for(const [ox,oz] of [[0,0],[-10,0],[10,0],[0,-10],[0,10],[-10,-10],[10,10],[-10,10],[10,-10]]){
 const x=s.x+ox,z=s.z+oz,heights=new Map();let high=-Infinity,low=Infinity,valid=true;
 for(let dz=-rz-2;dz<=rz+2&&valid;dz++)for(let dx=-rx-2;dx<=rx+2;dx++){let y=s.top+14;while(y>=s.top-20&&!world.aerial(x+dx,y,z+dz))y--;if(y<s.top-20||!world.aerial(x+dx,y-1,z+dz)||world.cell(x+dx,y,z+dz)==='aw:air'){valid=false;break;}heights.set(dx+','+dz,y);low=Math.min(low,y);high=Math.max(high,y);}
 if(!valid||high-low>5||high+1+maxY>254)continue;
 const y=high+1,mat=floor[0].material,overlay=new Map(),put=(xx,yy,zz,m)=>overlay.set(keyA17(xx,yy,zz),m);
 for(let dz=-rz-2;dz<=rz+2&&valid;dz++)for(let dx=-rx-2;dx<=rx+2;dx++){const floorY=heights.get(dx+','+dz);for(let q=floorY+1;q<=y;q++){if(world.cell(x+dx,q,z+dz)!=='aw:air'){valid=false;break;}put(x+dx,q,z+dz,mat);}
 if(Math.abs(dx)===rx+2||Math.abs(dz)===rz+2){for(let q=y+1;q<=y+2;q++){if(world.cell(x+dx,q,z+dz)!=='aw:air'){valid=false;break;}put(x+dx,q,z+dz,mat);}}}
 if(!valid)continue;
 for(const c of a.cells){if(world.cell(x+c.x,y+c.y,z+c.z)!=='aw:air'){valid=false;break;}put(x+c.x,y+c.y,z+c.z,c.material);}
 if(!valid)continue;
 const cell=(xx,yy,zz)=>overlay.get(keyA17(xx,yy,zz))??world.cell(xx,yy,zz);
 for(const e of a.entrances)for(let d=0;d<=1;d++)if(cell(x+e.x,y,z+e.z+Math.sign(e.z)*d)==='aw:air'||cell(x+e.x,y+1,z+e.z+Math.sign(e.z)*d)!=='aw:air'||cell(x+e.x,y+2,z+e.z+Math.sign(e.z)*d)!=='aw:air')valid=false;
 if(!valid)continue;
 const plan=Object.freeze({id:'aw:aerial-structure22:'+family+':'+world.metadata.seed+':'+i+':'+j,biome:s.biome,variant:s.variant,x,y,z,rx,rz,foundationColumns:heights.size,relief:high-low,cellCount:overlay.size,blueprint:a});issued17.set(plan,{world,overlay});return plan;
 }return null;
}
export function aerialOverlay22(world,plan,{experimental=false}={}){const p=issued17.get(plan);if(experimental!==true||p?.world!==world)throw Error('exact issued aerial plan required');return Object.freeze({metadata:Object.freeze({...world.metadata,structureExperiment:1}),cell:(x,y,z)=>p.overlay.get(keyA17(x,y,z))??world.cell(x,y,z),cellCount:p.overlay.size,cells:Object.freeze([...p.overlay].map(([k,material])=>{const [x,y,z]=k.split(',').map(Number);return Object.freeze({x,y,z,material});}))});}