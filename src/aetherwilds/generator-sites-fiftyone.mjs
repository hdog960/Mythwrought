import {BIOMES,createAetherwildsProvider} from './provider.mjs';
import {createComposedWorld} from './composed-world.mjs';
import {caveVoid} from './native-geometry.mjs';
import {regionalCave} from './regional-geometry.mjs';
import {mountedCave9} from './content-nine.mjs';
import {diagnoseCompact33} from './compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from './compact-approach-thirtythree.mjs';
const AIR='aw:air',mix=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
export function naturalCaveCenter51(seed,i,j){if(![seed,i,j].every(Number.isSafeInteger))return null;return Object.freeze({x:i*64+32,z:j*64+32,y:-57+mix(seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^0x52)%25});}
// Derived from mounted cave sources; validate the actual composed material before using any anchor.
export function surveyGeneratorSites51(biome,{experimental=false,maxCenters=512,maxFull=64,maxRecords=4}={}){
 if(experimental!==true||![BIOMES[1],BIOMES[2]].includes(biome)||!Number.isSafeInteger(maxCenters)||maxCenters<1||maxCenters>512||!Number.isSafeInteger(maxFull)||maxFull<1||maxFull>64||!Number.isSafeInteger(maxRecords)||maxRecords<1||maxRecords>4)return null;
 const records=[],reasons={},stats={centers:0,biomeMatches:0,columns:0,shapeFloors:0,actualFloors:0,sparseRejects:0,full:0,approachRejects:0},seeds=biome===BIOMES[1]?[3610,3611]:[3620,3621],offsets=[[0,0],[8,0],[-8,0],[0,8],[0,-8],[16,0],[-16,0],[0,16],[0,-16],[8,8],[-8,-8],[8,-8],[-8,8],[24,-8],[-24,8]];
 outer:for(const seed of seeds){const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base,{expandedMorphology:true}),s=w.metadata.seed;for(let radius=0;radius<=16;radius++)for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;if(stats.centers>=maxCenters||stats.full>=maxFull)break outer;stats.centers++;const c=naturalCaveCenter51(s,i,j);if(w.surface(c.x,c.z).biome!==biome)continue;stats.biomeMatches++;
 for(const [u,v] of offsets){const x=c.x+u,z=c.z+v,p=w.surface(x,z);if(p.biome!==biome)continue;stats.columns++;const shape=y=>caveVoid(s,x,y,z,p.height)||regionalCave(s,x,y,z,biome,p.height)||mountedCave9(s,x,y,z,p.height,base.surface);
 for(let y=c.y-18;y<=c.y+3;y++){if(shape(y-1)||!shape(y)||!shape(y+1))continue;stats.shapeFloors++;if(w.cell(x,y-1,z)===AIR||w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR)continue;stats.actualFloors++;
 for(let rotation=0;rotation<4;rotation++){const [fx,fz]=[[0,1],[-1,0],[0,-1],[1,0]][rotation];let good=true;for(const t of [7,22,39,56,73,90]){const X=x+fx*t,Z=z+fz*t;if(w.surface(X,Z).biome!==biome||w.cell(X,y-2,Z)===AIR||w.cell(X,y+10,Z)===AIR){good=false;break;}}if(!good){stats.sparseRejects++;continue;}if(stats.full>=maxFull)break outer;stats.full++;const d=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation});reasons[d.reason]=(reasons[d.reason]??0)+1;if(!d.plan)continue;const a=reserveCompactApproach33(w,d.plan,{experimental:true});if(!a){stats.approachRejects++;continue;}if(records.some(v=>v.seed===seed&&Math.abs(v.x-x)+Math.abs(v.z-z)<64))continue;records.push(Object.freeze({w,p:d.plan,approach:a,seed,x,y,z,rotation,center:c}));if(records.length>=maxRecords)break outer;}
 }}}}
 return Object.freeze({biome,stats:Object.freeze(stats),reasons:Object.freeze(reasons),records:Object.freeze(records)});
}
