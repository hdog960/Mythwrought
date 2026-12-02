import assert from 'node:assert/strict';
import {createAetherwildsProvider,BIOMES} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {ACQUISITION16,harvestCandidate16} from '../aw-source/src/aetherwilds/harvest-sixteen.mjs';
import {ALL_AW_120} from '../aw-source/src/aetherwilds/native-batch-ten.mjs';
import {nativeModel17,nativeAdmission17} from '../aw-source/src/aetherwilds/native-admission-seventeen.mjs';
import {planCrossing} from '../aw-source/src/aetherwilds/crossing.mjs';
import {inspectNaturalAWSource,inspectAWArrival} from '../src/age-of-integration/aw-natural-readiness.mjs';
const sourceCommit='8540637a96455919916bc54a32531982a2790ffb',proposals=ACQUISITION16,targets=new Set(proposals.map(p=>p.source)),found=new Map(),actors=new Map(),regional=[],arrivals=[];
let assertions=0,sourceReads=0,actorAttempts=0,columns=0;const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);};
for(const seed of [9101,9102]){
 const world=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),centers=new Map(),points=new Map(BIOMES.map(b=>[b,[]]));
 for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){const x=i*768+384,z=j*768+384,b=world.surface(x,z).biome;if(!centers.has(b))centers.set(b,[]);if(centers.get(b).length<4)centers.get(b).push([x,z]);}
 for(const [b,sites] of centers)for(const [cx,cz] of sites)for(let dz=-12;dz<=12;dz++)for(let dx=-12;dx<=12;dx++){
  const x=cx+dx,z=cz+dz,p=world.surface(x,z);if(p.biome!==b)continue;columns++;
  if(points.get(b).length<160&&[-1,1].every(d=>world.surface(x+d,z).height===p.height&&world.surface(x,z+d).height===p.height))points.get(b).push([x,z]);
  // Exact generated cells: surface, buried stone, flora and canopy range.
  for(const dy of [-5,-1,0,1,2,3,4,5,6,7,8,9,10,11,12]){const y=p.height+dy;if(y<-209||y>250)continue;const m=world.cell(x,y,z);sourceReads++;if(!targets.has(m)||found.has(m))continue;const v=inspectNaturalAWSource(world,{source:m,point:{x,y,z},seed:world.metadata.seed,sourceCommit,proposals});eq(!!v,true);eq(v.eligibleToSettle,false);eq(v.maturityVerified,false);eq(inspectNaturalAWSource(world,{source:m,point:{x,y,z},seed:world.metadata.seed+1,sourceCommit,proposals}),null);eq(harvestCandidate16(m,{...v.point,dimension:'aetherwilds_v1',material:m,resident:true,natural:true,edited:false,mature:false,revision:91}),null);found.set(m,{seed,...v});}
 }
 const obs={revision:91,resident:true,natural:true,edited:false,capacityAvailable:true,occupied:false,reservationClear:true,playerDistance:32};
 for(const d of ALL_AW_120){if(actors.has(d.id))continue;const m=nativeModel17(d.id),bottom=Math.min(0,Math.floor(Math.min(...m.body.map(p=>p.y-p.h/2))));for(const [x,z] of points.get(d.biome)){actorAttempts++;const y=world.surface(x,z).height+1-bottom,v=nativeAdmission17(world,{id:d.id,x,y,z,revision:91,observation:obs});if(v){eq(v.kind,'candidate-owner-native-admission');eq(nativeAdmission17(world,{...v,revision:91,observation:{...obs,capacityAvailable:false}}),null);eq(nativeAdmission17(world,{...v,revision:91,observation:{...obs,reservationClear:false}}),null);actors.set(d.id,{seed,...v,authority:false});break;}}}
 const landing=inspectAWArrival(world);eq(!!landing,true);eq(landing.cells.length,25);eq(landing.rodSiteEmpty,true);eq(landing.crossingReady,false);const r=landing.arrival.rod,main={dimension:'main',x:0,y:20,z:0};const denied=planCrossing({state:{revision:91,player:main},request:{id:'readiness',expectedRevision:91,rod:main,pair:{id:'unbound',a:main,b:r}},observe:q=>({loaded:true,rod:false,pairId:'unbound',revision:91,safe:false})});eq(denied.ok,false);arrivals.push({seed,arrival:landing.arrival,columns:25,cellReadbacks:75,rodSiteEmpty:true,unboundCrossingDenied:true});regional.push({seed,regions:[...centers.keys()],actorPoints:[...points].map(([biome,p])=>({biome,count:p.length}))});
}
eq(found.size>0,true);eq(actors.size>0,true);eq(new Set([...found.keys()]).size,found.size);eq(new Set([...actors.keys()]).size,actors.size);
console.log('S91 AW natural readiness',JSON.stringify({assertions,columns,sourceReads,actorAttempts,sourceWitnesses:found.size,missingSources:[...targets].filter(m=>!found.has(m)),sources:[...found.values()],actorWitnesses:actors.size,missingActors:ALL_AW_120.filter(d=>!actors.has(d.id)).map(d=>d.id),regionalActors:BIOMES.map(b=>({biome:b,count:[...actors.values()].filter(a=>a.biome===b).length})),regional,arrivals,canonicalAdmissions:0,canonicalAcquisitions:0,placedRods:0}));
