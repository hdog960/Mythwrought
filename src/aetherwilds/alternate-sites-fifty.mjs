import {createAetherwildsProvider} from './provider.mjs';
import {createComposedWorld} from './composed-world.mjs';
import {diagnoseCompact33} from './compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from './compact-approach-thirtythree.mjs';
// Fresh seed/position candidates, deterministic bounded survey. No previous known primary anchor.
export function surveyAlternateSites50(biome,{experimental=false,maxFull=64,maxLocations=4800}={}){
 if(experimental!==true||!['elderwood','fungal-expanse'].includes(biome)||!Number.isSafeInteger(maxFull)||maxFull<1||maxFull>64||!Number.isSafeInteger(maxLocations)||maxLocations<1||maxLocations>4800)return null;
 const AIR='aw:air',records=[],reasons={};let locations=0,anchors=0,full=0,sparse=0;
 const seeds=biome==='elderwood'?[3510,3511,3512]:[3520,3521,3522];
 outer:for(const seed of seeds){const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});for(let j=-23;j<=23;j+=2)for(let i=-23;i<=23;i+=2)for(const [dx,dz] of [[8,8],[-16,8],[8,-16]]){
 if(locations>=maxLocations||full>=maxFull)break outer;locations++;const x=i*128+64+dx,z=j*128+64+dz;if(w.surface(x,z).biome!==biome)continue;
 for(let y=-85;y<=-42;y++){if(w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR||w.cell(x,y-1,z)===AIR)continue;anchors++;
 for(let rotation=0;rotation<4;rotation++){const [fx,fz]=[[0,1],[-1,0],[0,-1],[1,0]][rotation];let ok=true;
 for(const t of [7,22,39,56,73,90]){const X=x+fx*t,Z=z+fz*t;if(w.surface(X,Z).biome!==biome||w.cell(X,y-2,Z)===AIR||w.cell(X,y+10,Z)===AIR){ok=false;break;}}
 if(!ok){sparse++;continue;}if(full>=maxFull)break outer;full++;const d=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation});reasons[d.reason]=(reasons[d.reason]??0)+1;if(!d.plan)continue;const approach=reserveCompactApproach33(w,d.plan,{experimental:true});if(!approach){reasons.approach=(reasons.approach??0)+1;continue;}
 records.push(Object.freeze({w,p:d.plan,approach,seed,x,y,z,rotation}));if(records.length>=3)break outer;
 }}}}
 return Object.freeze({locations,anchors,full,sparse,reasons:Object.freeze(reasons),records:Object.freeze(records)});
}
