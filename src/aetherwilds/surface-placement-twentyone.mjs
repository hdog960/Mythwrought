import {BIOMES} from './provider.mjs';
import {architecture21} from './architecture-twentyone.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const key=(x,y,z)=>[x,y,z].join(','),issued=new WeakMap(),cache=new Map(),arrivals=new WeakMap();
const denied=reason=>Object.freeze({reason,plan:null});
function protectedColumn(w,x,z,a){
 if(Math.max(Math.abs(x-Math.floor(a.x)),Math.abs(z-Math.floor(a.z)))<=8)return true;
 const e=w.entrance(Math.floor(x/256),Math.floor(z/256));if(e&&x>=e.start-2&&x<=e.end+5&&Math.abs(z-e.z)<=4)return true;
 return !!(w.aerialSite(Math.floor(x/192),Math.floor(z/192))||w.wonderSite(Math.floor(x/192),Math.floor(z/192)));
}
export function diagnoseSurface21(w,x,z,{experimental=false}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||![x,z].every(Number.isSafeInteger)||Math.abs(x)>1e7||Math.abs(z)>1e7)return denied('boundary');
 const b=BIOMES.indexOf(w.surface(x,z).biome);if(b<0)return denied('biome');
 if(!cache.has(b))cache.set(b,architecture21(b,0));const building=cache.get(b),floor=building.cells.filter(v=>v.y===0);if(!arrivals.has(w))arrivals.set(w,w.arrival());const arrival=arrivals.get(w),heights=new Map();let high=-Infinity,low=Infinity;
 for(const v of floor){const xx=x+v.x,zz=z+v.z,p=w.surface(xx,zz);if(p.biome!==BIOMES[b])return denied('mixed-biome');high=Math.max(high,p.height);low=Math.min(low,p.height);heights.set(key(v.x,0,v.z),p.height);}
 if(high-low>5||high+1+Math.max(...building.cells.map(v=>v.y))>110)return denied('relief');
 const y=high+1,m=new Map(),put=(xx,yy,zz,mat)=>{if(w.cell(xx,yy,zz)!=='aw:air')return false;m.set(key(xx,yy,zz),mat);return true;};
 for(const v of floor){const xx=x+v.x,zz=z+v.z,h=heights.get(key(v.x,0,v.z));if(protectedColumn(w,xx,zz,arrival))return denied('protected');if(w.cell(xx,h,zz)==='aw:air')return denied('unsupported');for(let q=h+1;q<y;q++)if(!put(xx,q,zz,v.material))return denied('foundation-obstruction');}
 for(const v of building.cells)if(!put(x+v.x,y+v.y,z+v.z,v.material))return denied('building-obstruction');
 const cell=(xx,yy,zz)=>m.get(key(xx,yy,zz))??w.cell(xx,yy,zz),routes=[],solids=new Set(building.cells.map(v=>key(v.x,v.y,v.z)));
 for(const v of floor)if(!solids.has(key(v.x,1,v.z))&&!solids.has(key(v.x,2,v.z))&&(cell(x+v.x,y+1,z+v.z)!=='aw:air'||cell(x+v.x,y+2,z+v.z)!=='aw:air'))return denied('interior-obstruction');
 for(const e of building.entrances){const sign=Math.sign(e.z),route=[];let last=y;
 for(let d=0;d<=8;d++){const xx=x+e.x,zz=z+e.z+sign*d,p=w.surface(xx,zz),h=d===0?y:Math.max(p.height,last-1);
 if(protectedColumn(w,xx,zz,arrival)||p.biome!==BIOMES[b]||Math.abs(h-last)>1||w.cell(xx,p.height,zz)==='aw:air')return denied('approach-terrain');
 if(d)for(let q=p.height+1;q<=h;q++)if(!put(xx,q,zz,floor[0].material))return denied('approach-obstruction');
 if(cell(xx,h,zz)==='aw:air'||cell(xx,h+1,zz)!=='aw:air'||cell(xx,h+2,zz)!=='aw:air')return denied('approach-clearance');
 route.push(Object.freeze({x:xx,y:h+1,z:zz}));last=h;if(d>=2&&h===p.height)break;}
 const end=route.at(-1);if(end.y!==w.surface(end.x,end.z).height+1)return denied('approach-length');routes.push(Object.freeze(route));}
 const plan=Object.freeze({id:'aw:surface21:'+w.metadata.seed+':'+x+':'+z,biome:BIOMES[b],building:building.id,x,y,z,cellCount:m.size,routes:Object.freeze(routes),supportColumns:floor.length});issued.set(plan,{w,m});return Object.freeze({reason:'admitted',plan});
}
export function surfaceOverlay21(w,p,{experimental=false}={}){
 const q=issued.get(p);if(experimental!==true||q?.w!==w)throw Error('exact plan required');
 return Object.freeze({metadata:Object.freeze({...w.metadata,structureExperiment:1}),cell:(x,y,z)=>q.m.get(key(x,y,z))??w.cell(x,y,z),cells:Object.freeze([...q.m].map(([k,material])=>{const [x,y,z]=k.split(',').map(Number);return Object.freeze({x,y,z,material});}))});
}
