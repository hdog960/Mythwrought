import {BIOMES} from './provider.mjs';
import {ALL_AW_120} from './native-batch-ten.mjs';
import {nativeModel17,nativeAdmission17} from './native-admission-seventeen.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
// Read-only generated-world geometry survey. Observation is supplied explicitly by the caller;
// witnesses are independent alternatives, not simultaneously allocated actors.
export function surveyNative18(world,points,{experimental=false,revision,observation,maxPerRegion=64}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||hasOverlay16(world.metadata)||!Array.isArray(points)||points.length>384||!Number.isSafeInteger(maxPerRegion)||maxPerRegion<1||maxPerRegion>64||!Number.isSafeInteger(revision)||revision<0||!observation)throw Error('bounded isolated survey required');
 const groups=BIOMES.map(()=>[]);for(const p of points){if(!Array.isArray(p)||p.length!==2||!p.every(Number.isSafeInteger)||p.some(v=>Math.abs(v)>2**30-8))throw Error('invalid point');const [x,z]=p,b=BIOMES.indexOf(world.surface(x,z).biome);if(b>=0&&groups[b].length<maxPerRegion&&!groups[b].some(q=>q[0]===x&&q[1]===z))groups[b].push([x,z]);}
 const witnesses=[],missing=[];let attempts=0;
 for(const d of ALL_AW_120){const m=nativeModel17(d.id),bottom=Math.min(0,Math.floor(Math.min(...m.body.map(p=>p.y-p.h/2))));let found=null;
  for(const [x,z] of groups[BIOMES.indexOf(d.biome)]){const y=world.surface(x,z).height+1-bottom;attempts++;const w=nativeAdmission17(world,{id:d.id,x,y,z,revision,observation});if(w){found=w;break;}}
  if(found)witnesses.push(found);else missing.push(d.id);
 }
 return Object.freeze({attempts,witnesses:Object.freeze(witnesses),missing:Object.freeze(missing),regionalPoints:Object.freeze(groups.map(g=>g.length))});
}
