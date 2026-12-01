import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
import {anomaly9} from './anomaly-nine.mjs';
// Internal experimental natural reader only. Preserves all existing route/support columns.
export function expandDeepAnomalies10(world,{experimental=false}={}){
 if(experimental!==true||world?.metadata?.expandedMorphology!==true||world.metadata.compositionRevision!==11||hasOverlay16(world.metadata))throw Error('explicit compatible experimental provider required');
 const cache=new Map(),seed=world.metadata.seed;
 function site(i,j){
 const k=i+','+j;if(cache.has(k))return cache.get(k);
 const route=world.deepRoute(i,j),pads=world.endpointPads(i,j);let value=null;
 if(route&&pads.length===2){const v=route.at(-1),p=pads[1];if(p.y===v.y&&Math.abs(p.x-v.x)+Math.abs(p.z-v.z)===1&&world.cell(p.x,p.y,p.z)!=='aw:air'&&world.cell(p.x,p.y+1,p.z)==='aw:air'&&world.cell(p.x,p.y+2,p.z)==='aw:air'){
 let n=Math.imul(seed^Math.imul(i,0x7f4a7c15)^Math.imul(j,0x6b43a1),0x85ebca6b);n=(n^(n>>>16))>>>0;
 value=Object.freeze({i,j,x:v.x,y:v.y+1,z:v.z,variant:n%3,route,pads});
 }}
 if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(k,value);return value;
 }
 function cell(x,y,z){
 const old=world.cell(x,y,z);if(old==='aw:air'||y<-207||y>-100)return old;
 const s=site(Math.floor(x/128),Math.floor(z/128));if(!s||!anomaly9(s.variant,x-s.x,y-s.y,z-s.z))return old;
 if([...s.route,...s.pads].some(v=>v.x===x&&v.z===z&&y>=v.y-2&&y<=v.y))return old;
 return 'aw:air';
 }
 return Object.freeze({...world,metadata:Object.freeze({...world.metadata,deepAnomalyExperiment:1}),cell,expandedAnomalySite:site});
}
