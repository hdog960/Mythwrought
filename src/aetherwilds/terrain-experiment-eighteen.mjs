import {BIOMES} from './provider.mjs';
import {TERRAIN17,terrain17} from './terrain-seventeen.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const mix18=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
// Independent read-only terrain17 mount; do not combine with any previous experimental overlay.
// Raised columns and shallow cuts retain natural material identities and preserve protected routes.
export function terrainExperiment18(world,{experimental=false}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||world.metadata.expandedMorphology!==true||hasOverlay16(world.metadata))throw Error('compatible isolated world required');
 const seed=world.metadata.seed,a=world.arrival(),cache=new Map();
 function protectedColumn(x,z){
  if(Math.max(Math.abs(x-Math.floor(a.x)),Math.abs(z-Math.floor(a.z)))<=5)return true;
  const e=world.entrance(Math.floor(x/256),Math.floor(z/256));
  if(e&&x>=e.start-2&&x<=e.end+5&&Math.abs(z-e.z)<=4)return true;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,zz=z+dz,i=Math.floor(xx/128),j=Math.floor(zz/128);if((world.deepRoute(i,j)??[]).some(v=>v.x===xx&&v.z===zz)||world.endpointPads(i,j).some(v=>v.x===xx&&v.z===zz))return true;}
  return false;
 }
 function column(x,z){
  const key=x+','+z;if(cache.has(key))return cache.get(key);
  const p=world.surface(x,z),i=Math.floor(x/112),j=Math.floor(z/112),u=x-i*112-56,v=z-j*112-56,h=mix18(seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)),b=BIOMES.indexOf(p.biome),variant=(h>>>8)%TERRAIN17[b].length;
  const requested=Math.max(-3,Math.min(5,Math.trunc(p.biomeWeights.reduce((sum,w,n)=>sum+w*terrain17(n,(h>>>8)%TERRAIN17[n].length,u,v),0))));
  let dy=0;
  if(requested!==0&&p.height+requested<110&&p.height+requested>0&&!protectedColumn(x,z)&&world.cell(x,p.height,z)===p.top){
   // Protect flora and natural overhead solids; cuts never cross a void or deep substrate.
   const clear=Array.from({length:Math.max(3,requested+2)},(_,k)=>world.cell(x,p.height+1+k,z)).every(v=>v==='aw:air');
   const solid=requested>=0||Array.from({length:-requested+2},(_,k)=>world.cell(x,p.height-k,z)).every((v,k)=>k===0?v===p.top:v==='aw:subsoil'||v===p.stone);
   if(clear&&solid)dy=requested;
  }
  const q=Object.freeze({original:p,surface:dy?Object.freeze({...p,height:p.height+dy}):p,delta:dy,variant,requested});if(cache.size>=2048)cache.delete(cache.keys().next().value);cache.set(key,q);return q;
 }
 function cell(x,y,z){const q=column(x,z),p=q.original,h=q.surface.height;
  if(q.delta>0&&y>=p.height&&y<=h)return y===h?p.top:'aw:subsoil';
  if(q.delta<0&&y>=h&&y<=p.height)return y===h?p.top:'aw:air';
  return world.cell(x,y,z);
 }
 return Object.freeze({...world,metadata:Object.freeze({...world.metadata,morphologyExperiment16:1,terrainExperiment18:1}),surface:(x,z)=>column(x,z).surface,cell,column,protectedColumn});
}
