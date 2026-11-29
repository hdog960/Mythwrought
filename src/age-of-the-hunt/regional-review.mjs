import {getSpecies} from '../mobs/species.mjs';
import {spawnEligible} from '../mobs/ecology.mjs';
import {sense} from '../mobs/behavior.mjs';
// Read-only regional and physical cover review; no spawn or detection mutation.
export function inspectRegionalCandidate({query,site,observer,speciesId}={}){
 const no=reason=>Object.freeze({ok:false,reason});
 if(!query||!["revision","environment","residentAt","grounded","volume","medium"].every(k=>typeof query[k]==="function")||!Array.isArray(site)||!Array.isArray(observer)||site.length!==3||observer.length!==3||![...site,...observer].every(Number.isFinite)||site[1]<-210||site[1]>256||typeof speciesId!=="string")return no("invalid-source");
 try{
 const species=getSpecies(speciesId),rev=query.revision(),p=Object.freeze([...site]),o=Object.freeze([...observer]);
 if(!species||species.implementation!=="preview"||!Number.isSafeInteger(rev)||rev<0||query.residentAt(p)!==true)return no("unavailable");
 const env=query.environment(p);
 if(!env||env.hazard!==false||!species.habitat.biomes.includes(env.biome)||!spawnEligible(query,species,p,o)||query.revision()!==rev)return no("ineligible-habitat");
 const grounded=query.grounded(p,species.body),mode=query.medium([p[0],p[1]+Math.min(.18,species.body.height*.3),p[2]]);
 if(query.revision()!==rev||query.residentAt(p)!==true)return no("stale-source");
 return Object.freeze({ok:true,candidate:Object.freeze({speciesId,classification:species.classification,biome:env.biome,revision:rev,light:env.light,dayPhase:env.dayPhase??null,traceMedium:grounded&&mode==="air"&&species.movement.capabilities.includes("walk")?"ground-candidate":"no-ground-trace",reviewOnly:true,naturalLifetimeVerified:false})});
 }catch{return no("unavailable")}
}
export function inspectCoverCandidate({query,mob,target}={}){
 const no=reason=>Object.freeze({ok:false,reason});
 const p=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&v[1]>=-210&&v[1]<=256;
 if(!query||!["revision","environment","volume","residentAt","lineOfSight"].every(k=>typeof query[k]==="function")||!p(mob?.position)||!p(target?.position)||target.alive!==true||typeof target.id!=="string")return no("invalid-source");
 try{
 const sp=getSpecies(mob.species?.id),r=query.revision();
 if(!sp||!Number.isSafeInteger(r)||r<0||!["active","idle"].includes(mob.state)||!Number.isFinite(target.height)||target.height<=0||target.height>3.5)return no("invalid-source");
 const a=[...mob.position],z=[...target.position];
 const d=Math.hypot(...a.map((x,i)=>x-z[i]));
 if(d>sp.perception.sight||d<.1||query.residentAt(a)!==true||query.residentAt(z)!==true||query.environment(a)?.hazard!==false||query.environment(z)?.hazard!==false)return no("unavailable");
 const from=[a[0],a[1]+sp.body.height*.72,a[2]],to=[z[0],z[1]+target.height*.72,z[2]];
 const observed=sense(query,{...mob,position:a,species:sp},{target:{...target,position:z}});
 const length=Math.hypot(...from.map((x,i)=>x-to[i]));
 let solid=false;
 // Conservative physical witness only: an explicitly resident solid
 // volume along the actual eye ray, not merely a false LOS return.
 for(let i=1;i<Math.ceil(length/.1);i++){
 const f=i/Math.ceil(length/.1),point=from.map((x,j)=>x+(to[j]-x)*f);
 if(query.residentAt(point)!==true)return no("unknown-ray");
 const status=query.volume([point[0],point[1]-.06,point[2]],{radius:.08,height:.12});
 if(status==="unknown")return no("unknown-ray");
 if(status==="solid")solid=true;
 }
 if(query.revision()!==r||query.residentAt(a)!==true||query.residentAt(z)!==true)return no("stale-source");
 return Object.freeze({ok:true,review:Object.freeze({speciesId:sp.id,revision:r,visible:observed.visible,coverCandidate:observed.visible===false&&solid,heardPlayer:null,reviewOnly:true,authoritativeDetection:false})});
 }catch{return no("unavailable")}
}
