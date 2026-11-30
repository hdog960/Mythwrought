import {BIOMES} from './provider.mjs';
import {terrain11} from './dungeon-morphology-eleven.mjs';
import {terrain14,cave14} from './morphology-fourteen.mjs';
import {terrain15,cave15} from './morphology-fifteen.mjs';
import {terrain16,cave16} from './morphology-sixteen.mjs';
const mix16=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
export function morphologyExperiment16(world,{experimental=false}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||world.metadata.expandedMorphology!==true||world.metadata.caveExperiment12||world.metadata.deepAnomalyExperiment||world.metadata.treeExperiment||world.metadata.structureExperiment||world.metadata.morphologyExperiment14||world.metadata.morphologyExperiment16)throw Error('compatible isolated world required');
 const seed=world.metadata.seed,cache=new Map(),surfaceCache=new Map();
 function protectedColumn(x,z){const e=world.entrance(Math.floor(x/256),Math.floor(z/256));if(e&&x>=e.start-1&&x<=e.end+4&&Math.abs(z-e.z)<=3)return true;
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,zz=z+dz,i=Math.floor(xx/128),j=Math.floor(zz/128);if((world.deepRoute(i,j)??[]).some(v=>v.x===xx&&v.z===zz)||world.endpointPads(i,j).some(v=>v.x===xx&&v.z===zz))return true;}return false;}
 const arrival=world.arrival();
 function surface(x,z){const key=x+','+z;if(surfaceCache.has(key))return surfaceCache.get(key);const p=world.surface(x,z),i=Math.floor(x/112),j=Math.floor(z/112),u=x-i*112-56,v=z-j*112-56,h=mix16(seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)),d=p.biomeWeights.reduce((sum,w,b)=>sum+w*(h%6===0?terrain11(b,u,v):h%6===1?terrain14(b,(h>>>8)%2,u,v):h%6===2?terrain15(b,u,v):terrain16(b,(h>>>8)%2,u,v)),0);
 // Only raise terrain. Do not bury existing surface flora, sky geometry, spawn, or access columns.
 const dy=Math.max(0,Math.min(5,Math.floor(d)));
 const safe=dy>0&&p.height+dy<110&&Math.max(Math.abs(x-Math.floor(arrival.x)),Math.abs(z-Math.floor(arrival.z)))>4&&!protectedColumn(x,z)&&Array.from({length:dy+2},(_,k)=>world.cell(x,p.height+1+k,z)).every(v=>v==='aw:air');
 const q=safe?Object.freeze({...p,height:p.height+dy}):p;if(surfaceCache.size>=2048)surfaceCache.delete(surfaceCache.keys().next().value);surfaceCache.set(key,q);return q;}
 function site(i,j){const key=i+','+j;if(cache.has(key))return cache.get(key);const x=i*64+32,z=j*64+32,h=mix16(seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^0x52),s=Object.freeze({x,z,y:-57+h%25,b:BIOMES.indexOf(world.surface(x,z).biome),k:(h>>>12)%2,family:(h>>>18)%3});if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(key,s);return s;}
 function cell(x,y,z){const p=world.surface(x,z),q=surface(x,z),old=world.cell(x,y,z);if(q.height>p.height&&y>=p.height&&y<=q.height)return y===q.height?p.top:'aw:subsoil';
 if(old==='aw:air'||y>=-20||y<=-80||y>=p.height-10)return old;const s=site(Math.floor(x/64),Math.floor(z/64));const u=x-s.x,v=y-s.y,w=z-s.z,carve=s.family===0?cave14(s.b,s.k,u,v,w):s.family===1?cave15(s.b,u,v,w):cave16(s.b,s.k,u,v,w);return carve&&!protectedColumn(x,z)?'aw:air':old;}
 return Object.freeze({...world,metadata:Object.freeze({...world.metadata,morphologyExperiment16:1}),surface,cell,site,protectedColumn});
}
