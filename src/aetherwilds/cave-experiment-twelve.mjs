import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
import {BIOMES} from './provider.mjs';
import {cave11} from './dungeon-morphology-eleven.mjs';
const mix12=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
export function caveExperiment12(world,{experimental=false}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||world.metadata.expandedMorphology!==true||hasOverlay16(world.metadata))throw Error('compatible experimental source required');
 const seed=world.metadata.seed,cache=new Map();
 function site(i,j){const key=i+','+j;if(cache.has(key))return cache.get(key);const x=i*64+32,z=j*64+32,y=-57+mix12(seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^0x52)%25,b=BIOMES.indexOf(world.surface(x,z).biome);const v=Object.freeze({x,y,z,b});if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(key,v);return v;}
 function protectedColumn(x,z){const e=world.entrance(Math.floor(x/256),Math.floor(z/256));if(e&&x>=e.start&&x<=e.end+3&&Math.abs(z-e.z)<=2)return true;const i=Math.floor(x/128),j=Math.floor(z/128);return (world.deepRoute(i,j)??[]).some(v=>v.x===x&&v.z===z)||world.endpointPads(i,j).some(v=>v.x===x&&v.z===z);}
 function cell(x,y,z){const old=world.cell(x,y,z);if(old==='aw:air'||y>=-20||y<=-80||y>=world.surface(x,z).height-10)return old;const s=site(Math.floor(x/64),Math.floor(z/64));if(!cave11(s.b,x-s.x,y-s.y,z-s.z)||protectedColumn(x,z))return old;return 'aw:air';}
 return Object.freeze({...world,metadata:Object.freeze({...world.metadata,caveExperiment12:1}),cell,site,protectedColumn});
}
