// Nominate the center for a source-sized survey. No placement, writes, or authority.
// Imported from the same checkout as the original CLI. All work uses the one wall-clock budget.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {openVillagePlacementStage,villagePlacementStageScope} from '../holds/src/civilization/placement-stage.mjs';
import {draftVillagePlacementStorage} from '../holds/src/civilization/placement-save-repair.mjs';
import {openM2World,planM2WorldChoice} from '../holds/src/manual-biomes/m2-runtime-bridge.mjs';
import {mountSettlementConstruction} from '../holds/src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionContains,settlementBiomeAt} from '../holds/src/civilization/site-discovery.mjs';
import {claimedColumns} from '../holds/tools/civilization/plan-initial-prestige-frontage.mjs';
import {originalModulePlacement} from '../holds/src/civilization/original-module-placement-contract.mjs';
const [script,builder,out,seedS,generator,region,id,...flags]=process.argv.slice(2);
const arg=name=>flags.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3);
const [rx,rz]=region.split(',').map(Number), seed=Number(seedS), bank=arg('source-stage');
const {placement}=JSON.parse(fs.readFileSync(bank)),scope=villagePlacementStageScope(placement);
assert.deepEqual([scope.seed,scope.generator],[seed,generator]);
const store=draftVillagePlacementStorage(seed,openVillagePlacementStage(placement,scope).stage.before),{world,source}=openM2World(store,planM2WorldChoice(seedS));
assert.equal(source,'primary');assert.equal(world.base.edits.size,0);
mountSettlementConstruction(world,store,{includePack3:true,allowCompactPack1:true});
const site=discoverProceduralSettlementSite(world,rx,rz,0);assert.equal(site?.classification,'town');
const row=JSON.parse(fs.readFileSync('/workspace/evidence/first-proofs.json')).rows.find(r=>r.canonicalId===id);
assert.equal(row.biome,site.biome);assert.notEqual(row.first.seed,seed);
const contract=arg('town-hearth-workplaces')?
 JSON.parse(fs.readFileSync(arg('town-hearth-workplaces'))).results.find(r=>r.canonicalId===id).placement:
 originalModulePlacement(JSON.parse(fs.readFileSync(arg('geometry-directory')+'/'+row.sourceVersion+'.json')),row.sourceVersion,site.biome);
assert.deepEqual(contract.dimensions,row.dimensions);assert.equal(contract.sourceVersion,row.sourceVersion);
const [w,,d]=contract.dimensions,[cx,,cz]=site.center,reach=225,x0=cx-reach,z0=cz-reach,size=2*reach+1,stride=size+1;
console.log(JSON.stringify({sector:{seed,site,dimensions:contract.dimensions,reach,authority:false},atMs:performance.now()}));
const owners=new Map();
assert(claimedColumns(world.base,x0,z0,x0+size-1,z0+size-1,world,owners,undefined,site.biome==='mountain'));
const marks=new Uint32Array(stride*stride),groves=new Uint32Array(stride*stride);
const sum=(t,l,f,r,b)=>t[b*stride+r]-t[b*stride+l]-t[f*stride+r]+t[f*stride+l];
for(let v=0;v<size;v++)for(let u=0;u<size;u++){
 const i=(v+1)*stride+u+1,x=x0+u,z=z0+v,k=owners.get(x+','+z);
 let hard=k==='landmark'||!settlementRegionContains(rx,rz,x,z)||settlementBiomeAt(x,z,seed)!==site.biome;
 if(site.biome!=='mountain')for(let y=3;y<=24&&!hard;y+=3)hard=world.base.surfaceLandmarkReserved(x,y,z);
 marks[i]=marks[i-1]+marks[i-stride]-marks[i-stride-1]+Number(hard);
 groves[i]=groves[i-1]+groves[i-stride]-groves[i-stride-1]+Number(k==='district-tree');
}
const choices=[];
for(let v=6;v+d+6<=size;v++)for(let u=6;u+w+6<=size;u++){
 if(sum(marks,u-2,v-2,u+w+2,v+d+2))continue;
 const x=x0+u+Math.floor(w/2),z=z0+v+Math.floor(d/2),trees=sum(groves,u-2,v-2,u+w+2,v+d+2);
 let room=0;for(let m=4;m<=14;m+=2){if(Math.min(u,v,size-u-w,size-v-d)<m||sum(marks,u-m,v-m,u+w+m,v+d+m))break;room=m;}
 choices.push({x,z,trees,room,distance:Math.round(Math.hypot(x-cx,z-cz))});
}
choices.sort((a,b)=>a.trees-b.trees||b.room-a.room||a.distance-b.distance);
const tested=[],picks=[];
for(const p of choices){
 if(tested.some(q=>Math.max(Math.abs(q.x-p.x),Math.abs(q.z-p.z))<16))continue;
 tested.push(p);
 const y=[];
 for(const dx of [-1,-.5,0,.5,1])for(const dz of [-1,-.5,0,.5,1]){
   const b=readSettlementPlotBearing(world,p.x+Math.round(dx*(w/2+1)),p.z+Math.round(dz*(d/2+1)),site.biome);
   if(b&&!b.water)y.push(b.topY);
 }
 const low=Math.min(...y),high=Math.max(...y),dev=y.reduce((a,b)=>a+b*b,0)/y.length-(y.reduce((a,b)=>a+b,0)/y.length)**2;
 if(y.length>=20&&high-low<=15)picks.push({...p,n:y.length,low,high,dev,score:dev+(25-y.length)+p.trees+Math.max(0,high-low-9)});
 if(tested.length>=28||performance.now()>28000)break;
}
picks.sort((a,b)=>a.score-b.score);
console.log(JSON.stringify({choices:choices.length,tested:tested.length,picks:picks.slice(0,5),atMs:performance.now()}));
if(!picks.length)process.exit(2);
const {x,z}=picks[0];
process.argv=[process.execPath,script,builder,out,seedS,generator,region,id,...flags,'--terrain-center='+x+','+z];
console.log(JSON.stringify({nativeCommand:process.argv,atMs:performance.now()}));
await import('../holds/tools/civilization/audit-original-city-service-terrain.mjs');
