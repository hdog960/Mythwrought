import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile,readFile } from 'node:fs/promises';
import { getActiveResourcesInfo } from 'node:process';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { prepareExploredSettlement } from '../../src/civilization/ordinary-settlement-generation.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { mountainV8Storage } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR } from '../../src/environment-ground.mjs';
const seed=-1763390187,regionX=0,regionZ=-2,site='civ:surface-v1:'+seed+':'+regionX+':'+regionZ;
const saved=new Map(),storage={get length(){return saved.size},key:index=>[...saved.keys()][index]??null,getItem:key=>saved.get(key)??null,
 setItem:(key,v)=>saved.set(key,String(v)),removeItem:key=>saved.delete(key)};
const locks={request:(name,{mode},run)=>run({name,mode})};
const reads=[];
const indexedDB={databases:async()=>[],open(name,version){
 const req={transaction:{abort(){queueMicrotask(()=>req.onerror());}}};
 reads.push({name,version});
 queueMicrotask(()=>req.onupgradeneeded());
 return req;
}};
let geometryReads=0, geometryBytes=0;
const sourceVersions=new Set();
const cached=process.argv[2]!=='--uncached';
const production=await openOrdinaryDesertProduction({verifiedTextBudget:cached?2*1024*1024:0,assets:new URL('http://localhost/assets/civilization/'),async fetcher(url){
 const rel=new URL(url).pathname.replace('/assets/civilization/','assets/civilization/');
 const bytes=await readFile(new URL('../../'+rel,import.meta.url));
 if(/\/[a-f0-9]{64}\.json\.gz$/.test(rel)) {geometryReads++; geometryBytes+=bytes.length; sourceVersions.add(rel.split('/').at(-1));}
 return new Response(bytes);
}});
const {world}=await createMountainV8CandidateWorld(String(seed),{confirmed:true,generator:WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
 storage:mountainV8Storage(storage),factory:indexedDB,locks,allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true});
assert.equal(world.base.generationProfile.generator,'mythwrought-world-ascension-v120');
mountSettlementConstruction(world,mountainV8Storage(storage),{allowCompactPack1:true});
const before=[...saved], original=world.save(), pack2=world.pack2Snapshot();
const phases={};let service;
const start=performance.now(), cpu=process.cpuUsage();
const memoryBefore=process.memoryUsage();
const result=await prepareExploredSettlement({getWorld:()=>world,regionX,regionZ,catalog:production.catalog,
 residentCapacity:production.residentCapacity,buildHearthsDoorSuccessor:production.buildHearthsDoorSuccessor,
 storage,indexedDB,locks,verifyWriteAuthority:value=>value.seed===seed&&value.generator===world.base.generationProfile.generator&&value.site===site,
 acceptsSite:production.acceptsSite,async verifyServices(...arguments_) {
  service=await production.verifyServices(...arguments_);
  return service;
 }},{yieldToHost:async phase=>{ phases[phase]=(phases[phase]??0)+1; }});
assert.deepEqual([...saved],before);
assert.deepEqual(world.save(),original);
assert.deepEqual(world.pack2Snapshot(),pack2);
const sha=value=>createHash('sha256').update(value).digest('hex');
const evidence={site,cached,node:process.version,elapsedMs:Math.round(performance.now()-start),cpu:process.cpuUsage(cpu),
 memoryBefore,memoryAfter:process.memoryUsage(),activeResources:getActiveResourcesInfo(),geometryReads,geometryBytes,sourceVersions:sourceVersions.size,
 reads,phases,service,state:result.state,reason:result.reason,
 sectionKey:result.sectionKey,name:result.settlementIdentity?.displayName};
if(result.state==='ready'){
 const {stage}=openVillagePlacementStage(result.roadRecord,result.scope);
 assert.equal(result.scope.site,site);
 assert.equal(stage.plots.length,7);
 assert.equal(service.ok,true);
 assert.equal(service.beds,8);
 assert.ok(stage.road.length>0);
 assert.ok(phases['plot-source']>0);
 assert.equal(reads.length,2);
 evidence.plots=stage.plots.map(({canonicalId,sourceVersion,origin,turns})=>({canonicalId,sourceVersion,origin,turns}));
 evidence.placementSha256=sha(result.record);
 evidence.pavingSha256=sha(result.roadRecord);
 assert.equal(evidence.placementSha256,'01a08bf39a933fff01097bdf98e9535b5f48eec2e381b8b2508cd3a3db752dbd');
 assert.equal(evidence.pavingSha256,'d501f871cf97ba867fe6daf1ae17db17d8c9b80a7c4c7db83bbf2cb8a8c1a1a2');
 evidence.roadCells=stage.road.length;
 evidence.recordBytes=Buffer.byteLength(result.record)+Buffer.byteLength(result.roadRecord);
 if(process.env.MW_VILLAGE_DIRECT_STAGES) await writeFile(process.env.MW_VILLAGE_DIRECT_STAGES,
   JSON.stringify({placement:result.record,paving:result.roadRecord}),{flag:'wx'});
}
console.log(JSON.stringify(evidence,null,2));
assert.equal(result.state,'ready');
