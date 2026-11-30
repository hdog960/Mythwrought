import {nativeModel17,nativeAdmission17} from './native-admission-seventeen.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
export const MISSING18=Object.freeze(['aw:facet-stinger','aw:suncrest-hunter','aw:prism-drill','aw:sun-claw','aw:opal-crab','aw:shard-kestrel','aw:amber-gecko','aw:dune-hammer','aw:opal-scorpion','aw:sand-basilisk','aw:lumen-moth','aw:facet-ram','aw:sun-vulture','aw:sun-tortoise','aw:bone-hyena','aw:sun-scorpion','aw:quartz-mantis','aw:aurora-wyrm','aw:sand-grouse','aw:titan-jackal']);
// Search only the previously missing models, retaining the original conservative admission predicate.
export function targetedNative19(world,points,{experimental=false,revision,observation}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||hasOverlay16(world.metadata)||!Array.isArray(points)||points.length>512||!Number.isSafeInteger(revision)||revision<0||!observation)throw Error('isolated targeted survey required');
 const groups=new Map([['prismatic-valley',[]],['golden-savannah',[]]]),seen=new Set();
 for(const p of points){if(!Array.isArray(p)||p.length!==2||!p.every(Number.isSafeInteger)||p.some(v=>Math.abs(v)>2**30-8))throw Error('invalid coordinate');const key=p.join(',');if(seen.has(key))continue;seen.add(key);const q=world.surface(...p);groups.get(q.biome)?.push(p);}
 const witnesses=[],missing=[];let attempts=0;
 for(const id of MISSING18){const d=nativeModel17(id),bottom=Math.min(0,Math.floor(Math.min(...d.body.map(p=>p.y-p.h/2))));let found=null;
 for(const [x,z] of groups.get(d.biome)){const y=world.surface(x,z).height+1-bottom;attempts++;const w=nativeAdmission17(world,{id,x,y,z,revision,observation});if(w){found=w;break;}}
 if(found)witnesses.push(found);else missing.push(id);}
 return Object.freeze({witnesses:Object.freeze(witnesses),missing:Object.freeze(missing),attempts,points:Object.freeze([...groups].map(([biome,p])=>Object.freeze({biome,count:p.length})))});
}
