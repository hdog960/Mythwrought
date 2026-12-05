import {BIOMES} from './provider.mjs';
import {architecture21} from './architecture-twentyone.mjs';
import {architecture18} from './architecture-eighteen.mjs';
import {architecture19} from './architecture-nineteen.mjs';
import {architecture20} from './architecture-twenty.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const key=(x,y,z)=>[x,y,z].join(','),issued=new WeakMap(),arrivals=new WeakMap(),blueprints=new Map();
// Independent elevated alternative, preserving existing flora and natural terrain.
// Four quadrant posts ground the connected floor; two approaches must reach natural ground.
export function elevatedFamily22(w,x,z,{experimental=false,family='exchange'}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||![x,z].every(Number.isSafeInteger)||Math.abs(x)>1e7||Math.abs(z)>1e7)return null;
 const biome=w.surface(x,z).biome,b=BIOMES.indexOf(biome);if(b<0)return null;
 const factories={exchange:()=>architecture18(b,0),triage:()=>architecture18(b,1),records:()=>architecture19(b,1),forge:()=>architecture20(b,0),cooking:()=>architecture20(b,2),dye:()=>architecture21(b,1)};if(!Object.hasOwn(factories,family))return null;const bk=b+':'+family;if(!blueprints.has(bk))blueprints.set(bk,factories[family]());const a=blueprints.get(bk),floor=a.cells.filter(v=>v.y===0),mat=floor[0].material;
 if(!arrivals.has(w))arrivals.set(w,w.arrival());const arrival=arrivals.get(w);
 function protectedAt(xx,zz){if(Math.max(Math.abs(xx-Math.floor(arrival.x)),Math.abs(zz-Math.floor(arrival.z)))<=8)return true;const e=w.entrance(Math.floor(xx/256),Math.floor(zz/256));return !!(e&&xx>=e.start-2&&xx<=e.end+5&&Math.abs(zz-e.z)<=4||w.aerialSite(Math.floor(xx/192),Math.floor(zz/192))||w.wonderSite(Math.floor(xx/192),Math.floor(zz/192)));}
 let high=-Infinity,low=Infinity;
 for(const v of floor){const xx=x+v.x,zz=z+v.z,p=w.surface(xx,zz);if(p.biome!==biome||protectedAt(xx,zz))return null;high=Math.max(high,p.height);low=Math.min(low,p.height);}
 if(high-low>5||high+4+Math.max(...a.cells.map(v=>v.y))>110)return null;
 const y=high+4,cells=new Map(),posts=[];
 const free=(xx,yy,zz)=>w.cell(xx,yy,zz)==='aw:air';
 const put=(xx,yy,zz,material)=>cells.set(key(xx,yy,zz),Object.freeze({x:xx,y:yy,z:zz,material}));
 for(const v of a.cells){const xx=x+v.x,yy=y+v.y,zz=z+v.z;if(!free(xx,yy,zz))return null;put(xx,yy,zz,v.material);}
 // Clear every walking cell, not just the authored solid geometry.
 const solid=new Set(a.cells.map(v=>key(v.x,v.y,v.z)));
 for(const v of floor)if(!solid.has(key(v.x,1,v.z))&&!solid.has(key(v.x,2,v.z))&&(!free(x+v.x,y+1,z+v.z)||!free(x+v.x,y+2,z+v.z)))return null;
 const px=Math.max(2,Math.floor(Math.max(...floor.map(q=>Math.abs(q.x)))/2)),pz=Math.max(2,Math.floor(Math.max(...floor.map(q=>Math.abs(q.z)))/2));
 for(const sx of [-1,1])for(const sz of [-1,1]){
 const v=floor.find(v=>v.x*sx>=px&&v.z*sz>=pz&&(()=>{const xx=x+v.x,zz=z+v.z,p=w.surface(xx,zz);if(w.cell(xx,p.height,zz)==='aw:air')return false;for(let q=p.height+1;q<y;q++)if(!free(xx,q,zz))return false;return true;})());
 if(!v)return null;const xx=x+v.x,zz=z+v.z,h=w.surface(xx,zz).height;for(let q=h+1;q<y;q++)put(xx,q,zz,mat);posts.push(Object.freeze({x:xx,z:zz,ground:h,top:y}));
 }
 const routes=[];
 for(const e of a.entrances){const sign=Math.sign(e.z),start={x:x+e.x,y,z:z+e.z},queue=[{p:start,path:[start]}],seen=new Set([key(start.x,start.y,start.z)]);let chosen=null;
 for(let n=0;n<queue.length&&n<2000;n++){const {p,path}=queue[n];if(path.length>1&&p.y===w.surface(p.x,p.z).height){chosen=path;break;}if(path.length>=18)continue;
 for(const [dx,dz] of [[0,sign],[1,0],[-1,0]]){const xx=p.x+dx,zz=p.z+dz;if((zz-start.z)*sign<1||Math.abs(xx-start.x)>5||Math.abs(zz-start.z)>14||protectedAt(xx,zz))continue;const s=w.surface(xx,zz);if(s.biome!==biome||w.cell(xx,s.height,zz)==='aw:air')continue;
 for(const h of [p.y-1,p.y,p.y+1]){if(h<s.height||h>y||!free(xx,h+1,zz)||!free(xx,h+2,zz))continue;let clear=true;for(let q=s.height+1;q<=h;q++)if(!free(xx,q,zz)||cells.has(key(xx,q,zz))){clear=false;break;}if(!clear)continue;
 if(path.some(q=>q.x===xx&&q.z===zz))continue;const k=key(xx,h,zz);if(seen.has(k))continue;seen.add(k);const v={x:xx,y:h,z:zz};queue.push({p:v,path:[...path,v]});}}
 }
 if(!chosen)return null;
 for(const p of chosen.slice(1)){const h=w.surface(p.x,p.z).height;for(let q=h+1;q<=p.y;q++)put(p.x,q,p.z,mat);}
 routes.push(Object.freeze(chosen.map(v=>Object.freeze({...v,y:v.y+1}))));
 }
 const plan=Object.freeze({id:'aw:elevated-family22:'+family+':'+w.metadata.seed+':'+x+':'+z,building:a.id,biome,x,y,z,posts:Object.freeze(posts),routes:Object.freeze(routes),cellCount:cells.size});issued.set(plan,{w,cells});return plan;
}
export function familyOverlay22(w,p,{experimental=false}={}){const q=issued.get(p);if(experimental!==true||q?.w!==w)throw Error('exact plan required');return Object.freeze({metadata:Object.freeze({...w.metadata,structureExperiment:1}),cells:Object.freeze([...q.cells.values()]),cell:(x,y,z)=>q.cells.get(key(x,y,z))?.material??w.cell(x,y,z)});}