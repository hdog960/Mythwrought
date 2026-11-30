import {BIOMES} from './provider.mjs';
import {ALL_AW_120} from './native-batch-ten.mjs';
const modelCache17=new Map();
export function nativeModel17(id){if(modelCache17.has(id))return modelCache17.get(id);const d=ALL_AW_120.find(v=>v.id===id);if(!d)return null;const body=d.body??d.parts?.map(([x,y,z,w,h,d])=>({x,y,z,w,h,d}));if(!Array.isArray(body)||body.length<1||body.length>64||body.some(p=>![p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)||p.w<=0||p.h<=0||p.d<=0))return null;const out=Object.freeze({...d,body:Object.freeze(body.map(p=>Object.freeze({...p})))});modelCache17.set(id,out);return out;}
// Request only: the supplied observation is controlled evidence, not authority.
export function nativeAdmission17(world,{id,x,y,z,revision,observation}={}){
 const d=nativeModel17(id);if(!d||world?.metadata?.dimension!=='aetherwilds_v1'||![x,y,z,revision].every(Number.isSafeInteger)||Math.abs(x)>2**30-8||Math.abs(z)>2**30-8||y<-208||y>250||revision<0||!observation||observation.revision!==revision||observation.resident!==true||observation.natural!==true||observation.edited!==false||observation.capacityAvailable!==true||observation.occupied!==false||observation.reservationClear!==true||!Number.isFinite(observation.playerDistance)||observation.playerDistance<12||observation.playerDistance>96)return null;
 if(world.surface(x,z).biome!==d.biome)return null;
 // Conservative voxel envelope around centered authored body. Require support, no overlap with natural solids or flora.
 const minX=Math.floor(Math.min(...d.body.map(p=>p.x-p.w/2))+.5),maxX=Math.ceil(Math.max(...d.body.map(p=>p.x+p.w/2))+.5)-1,minZ=Math.floor(Math.min(...d.body.map(p=>p.z-p.d/2))+.5),maxZ=Math.ceil(Math.max(...d.body.map(p=>p.z+p.d/2))+.5)-1,minY=Math.min(0,Math.floor(Math.min(...d.body.map(p=>p.y-p.h/2)))),maxY=Math.ceil(Math.max(...d.body.map(p=>p.y+p.h/2)))-1;
 if(maxX-minX>8||maxZ-minZ>8||maxY-minY>8||y+minY<-209||y+maxY>255)return null;
 for(let dz=minZ;dz<=maxZ;dz++)for(let dx=minX;dx<=maxX;dx++){if(world.surface(x+dx,z+dz).biome!==d.biome||world.cell(x+dx,y+minY-1,z+dz)==='aw:air')return null;for(let dy=minY;dy<=maxY;dy++)if(world.cell(x+dx,y+dy,z+dz)!=='aw:air')return null;}
 return Object.freeze({kind:'candidate-owner-native-admission',id,biome:d.biome,hostile:d.hostile,x,y,z,expectedRevision:revision});
}
