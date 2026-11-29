import {BIOMES} from './provider.mjs';
import {skullRuin11,raiderCamp11} from './architecture-eleven.mjs';
import {architecture12} from './architecture-twelve.mjs';
const k13=(x,y,z)=>[x,y,z].join(',');
const mix13=(s,i,j)=>{let v=Math.imul(s^Math.imul(i,0x5bd1e995)^Math.imul(j,0x27d4eb2d),0x85ebca6b);return(v^(v>>>16))>>>0;};
const plans13=new WeakMap(),blueprints13=new Map();
function shape13(b,kind,variant){const key=[b,kind,variant].join(',');if(!blueprints13.has(key))blueprints13.set(key,kind==='skull'?skullRuin11(variant):kind==='camp'?raiderCamp11(variant):architecture12(b));return blueprints13.get(key);}
function tryStructure13(world,i,j,ox,oz,{experimental=false}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||![i,j].every(Number.isSafeInteger)||Math.abs(i)>100000||Math.abs(j)>100000)return null;
 const h=mix13(world.metadata.seed,i,j);if(h%5!==0)return null;
 const x=i*192+96+ox,z=j*192+96+oz,b=BIOMES.indexOf(world.surface(x,z).biome);if(b<0)return null;
 const kind=b===5?['skull','camp','building'][(h>>>8)%3]:'building',variant=(h>>>12)%3,a=shape13(b,kind,variant);
 const minX=Math.min(...a.cells.map(c=>c.x)),maxX=Math.max(...a.cells.map(c=>c.x)),minZ=Math.min(...a.cells.map(c=>c.z)),maxZ=Math.max(...a.cells.map(c=>c.z)),maxY=Math.max(...a.cells.map(c=>c.y));
 const L=x+minX-1,R=x+maxX+1,F=z+minZ-18,B=z+maxZ+18;
 let low=Infinity,high=-Infinity;
 for(let zz=F;zz<=B;zz+=4)for(let xx=L;xx<=R;xx+=4){const p=world.surface(xx,zz);if(p.biome!==BIOMES[b])return null;low=Math.min(low,p.height);high=Math.max(high,p.height);}
 if(high-low>12)return null;
 for(let zz=F;zz<=B;zz++)for(let xx=L;xx<=R;xx++){const p=world.surface(xx,zz);if(p.biome!==BIOMES[b])return null;low=Math.min(low,p.height);high=Math.max(high,p.height);}
 if(high-low>12||high+maxY+1>254)return null;
 for(let jj=Math.floor(F/256);jj<=Math.floor(B/256);jj++)for(let ii=Math.floor(L/256);ii<=Math.floor(R/256);ii++){const e=world.entrance(ii,jj);if(e&&e.start<=R&&e.end+3>=L&&e.z+2>=F&&e.z-2<=B)return null;}
 // Disjoint placement experiments: no stacking over tree or aerial site reservation.
 for(let jj=Math.floor(F/192);jj<=Math.floor(B/192);jj++)for(let ii=Math.floor(L/192);ii<=Math.floor(R/192);ii++)if(world.aerialSite(ii,jj)||world.wonderSite(ii,jj))return null;
 const y=high+1,approaches=[];
 for(const v of a.cells.filter(v=>v.y===0)){const p=world.surface(x+v.x,z+v.z);if(world.cell(x+v.x,p.height,z+v.z)==='aw:air')return null;}
 for(const e of a.entrances){const sign=Math.sign(e.z);let prev=y;const route=[];
 for(let d=1;d<=16;d++){const xx=x+e.x,zz=z+e.z+sign*d,p=world.surface(xx,zz),fy=Math.max(p.height,prev-1);
 if(Math.abs(fy-prev)>1||world.cell(xx,p.height,zz)==='aw:air'||world.cell(xx,fy+1,zz)!=='aw:air'||world.cell(xx,fy+2,zz)!=='aw:air')return null;
 route.push(Object.freeze({x:xx,y:fy,z:zz,natural:p.height}));prev=fy;
 if(d>=3&&fy===p.height){const next=world.surface(xx,zz+sign);if(Math.abs(next.height-fy)<=1&&world.cell(xx,next.height,zz+sign)!=='aw:air'&&world.cell(xx,next.height+1,zz+sign)==='aw:air'&&world.cell(xx,next.height+2,zz+sign)==='aw:air')break;}}
 const last=route.at(-1),next=world.surface(last.x,last.z+sign);if(last.y!==last.natural||Math.abs(last.y-next.height)>1||world.cell(last.x,next.height,last.z+sign)==='aw:air'||world.cell(last.x,next.height+1,last.z+sign)!=='aw:air'||world.cell(last.x,next.height+2,last.z+sign)!=='aw:air')return null;approaches.push(Object.freeze(route));}
 const plan=Object.freeze({id:'aw:structure13:'+world.metadata.seed+':'+i+':'+j,kind,biome:BIOMES[b],variant,x,y,z,blueprint:a,approaches:Object.freeze(approaches),bounds:Object.freeze({L,R,F,B})});plans13.set(plan,world);return plan;
}
export function planStructure13(world,i,j,options={}){
 if(options.experimental!==true||world?.metadata?.compositionRevision!==11||world.metadata.treeExperiment||world.metadata.structureExperiment||world.metadata.deepAnomalyExperiment||world.metadata.caveExperiment12||world.metadata.morphologyExperiment14)return null;
 if(![i,j].every(Number.isSafeInteger)||Math.abs(i)>100000||Math.abs(j)>100000||mix13(world.metadata.seed,i,j)%5!==0)return null;
 for(const [ox,oz] of [[0,0],[-32,0],[32,0],[0,-32],[0,32],[-32,-32],[32,32],[-32,32],[32,-32]]){const p=tryStructure13(world,i,j,ox,oz,options);if(p)return p;}return null;
}
export function structureOverlay13(world,p,{experimental=false}={}){
 if(experimental!==true||plans13.get(p)!==world)throw Error('exact plan required');
 const cells=new Map(),put=(x,y,z,v)=>cells.set(k13(x,y,z),v),a=p.blueprint;
 for(const v of a.cells){const x=p.x+v.x,y=p.y+v.y,z=p.z+v.z;put(x,y,z,v.material);
 if(v.y===0){const s=world.surface(x,z);for(let q=s.height+1;q<y;q++)put(x,q,z,v.material);}}
 for(const route of p.approaches)for(const v of route)for(let y=v.natural+1;y<=v.y;y++)put(v.x,y,v.z,a.cells[0].material);
 const cell=(x,y,z)=>cells.get(k13(x,y,z))??world.cell(x,y,z);
 for(const route of p.approaches)for(const v of route)if(cell(v.x,v.y,v.z)==='aw:air'||cell(v.x,v.y+1,v.z)!=='aw:air'||cell(v.x,v.y+2,v.z)!=='aw:air')return null;
 for(const e of a.entrances)if(cell(p.x+e.x,p.y,p.z+e.z)==='aw:air'||cell(p.x+e.x,p.y+1,p.z+e.z)!=='aw:air'||cell(p.x+e.x,p.y+2,p.z+e.z)!=='aw:air')return null;
 return Object.freeze({metadata:Object.freeze({...world.metadata,structureExperiment:1}),cell,cellCount:cells.size,site:p.id});
}
