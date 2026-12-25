// QA only. Read the detached checkout, overlay exact pending sources in a new private directory.
// Usage: BUILDER=/path/to/frozen node build.mjs CHECKOUT NEW_DIRECTORY NATIVE_PAIR...
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,out,...pairs]=process.argv.slice(2).map(p=>resolve(p));
assert(root && out && pairs.length && !out.startsWith(root+'/'),'Pass CHECKOUT NEW_DIRECTORY PAIR...');
const builder=resolve(process.env.BUILDER??'/workspace/builder');
const get=(rel,dir=root)=>import(pathToFileURL(resolve(dir,rel)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:32*1024*1024});
const prod='assets/civilization/ordinary-desert-production';
const {bindPendingWriterSources}=await get('tools/civilization/prestige-qualification-flow.mjs');
const {openOriginalServiceProduction,writeOriginalServiceProduction}=await get('tools/civilization/write-original-service-production.mjs');
const {villagePlacementStageScope,openVillagePlacementStage,consecutiveVillageRoadStages}=await get('src/civilization/placement-stage.mjs');
const {settlementClassForSite}=await get('src/civilization/settlement-identity.mjs');
const {requireNewAlphaBuilding}=await get('src/civilization/alpha-building-scope.mjs');
const inputs=[];
for(const file of pairs){
  const raw=await readFile(file),{placement,paving}=JSON.parse(raw),scope=villagePlacementStageScope(placement);
  assert.equal(settlementClassForSite(scope.site),'village');
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  const stage=openVillagePlacementStage(paving,scope).stage;
  assert(stage.road.length && stage.plots.length===1 && !stage.extension);
  const [plot]=stage.plots;
  assert(plot.canonicalId.startsWith('r3:gatehouse:') && plot.turns===0);
  requireNewAlphaBuilding(plot);
  inputs.push({scope,plot,pair:sha(raw),placementSha256:sha(placement),pavingSha256:sha(paving),stage,biome:plot.canonicalId.split(':')[2]});
}
const unique=[...new Map(inputs.map(row=>[row.plot.canonicalId,row])).values()];
const pending=await bindPendingWriterSources({root,builder,entries:unique.map(({plot:{canonicalId,sourceVersion},biome})=>({canonicalId,sourceVersion,biome}))});
const {builderHead,builderTree}=pending;
const stock=await openOriginalServiceProduction(resolve(root,prod),{builderHead,builderTree});
const prior=stock.packet.admissions.length;
assert(!stock.packet.admissions.some(r=>unique.some(({plot})=>r.canonicalId===plot.canonicalId||r.sourceVersion===plot.sourceVersion)));
const {catalog,geometry,payloads}=pending.prepareTransfer(stock);
await mkdir(out);
const output=resolve(out,'pending-only');
const result=await writeOriginalServiceProduction({output,builderHead,builderTree,catalog,packet:stock.packet,geometry,payloads,candidateOnly:true,
  entries:pending.bound.map((entry,i)=>{
    const prefix='sha256:'+unique[i].pair+'#',later=prefix+'pending-installed-run';
    return {...entry,role:'gatehouse-guard',classes:['village'],turns:0,native:prefix+entry.canonicalId,functional:later,originalVisual:later};
  })});
const decision=JSON.parse(await readFile(resolve(output,'decision.json')));
assert.deepEqual([decision.status,decision.candidateVersions,decision.priorProductionVersions],['pending-canonical-review',unique.length,prior]);
const base=git('rev-parse','HEAD').toString().trim();
const old=JSON.parse(await readFile(resolve(root,'nonblock-stage-assets.json')));
const officialStage=JSON.parse(git('show','HEAD:nonblock-stage-assets.json')).version;
for(const item of ['assets','src','mob-preview','tests/helpers','tests/civ-prestige-initial-road-browser.mjs','styles.css','index.html','recover.html','manifest.webmanifest','sw-m5.js','sw-nonblock-stage.js']){
  await cp(resolve(root,item),resolve(out,item),{recursive:true});
}
for(const key of Object.keys(old.assets).filter(k=>k.startsWith('./docs/'))){
  const path=resolve(out,key);
  await mkdir(dirname(path),{recursive:true});
  const bytes=await readFile(resolve(root,key)).catch(e=>{if(e.code!=='ENOENT')throw e;return git('show','HEAD:'+key.slice(2))});
  assert.equal(sha(bytes),old.assets[key]);
  await writeFile(path,bytes);
}
await cp(output,resolve(out,prod),{recursive:true});
const {buildStageCacheManifest}=await get('scripts/ci/build-stage-cache-manifest.mjs');
const privateBase=await buildStageCacheManifest(out,{updatePins:true});
const token=sha(JSON.stringify(privateBase)).slice(0,12),version='20261225-v'+parseInt(token,16);
const release='20261225-alpha-private-defense-'+token;
const worker=await readFile(resolve(out,'sw-m5.js'),'utf8'),stageWorker=await readFile(resolve(out,'sw-nonblock-stage.js'),'utf8');
const oldRelease=worker.match(/const ASSET_RELEASE='([^']+)'/)[1];
await writeFile(resolve(out,'sw-m5.js'),worker.replaceAll(oldRelease,release));
await writeFile(resolve(out,'sw-nonblock-stage.js'),stageWorker.replaceAll(oldRelease,release).replace("const STAGE_VERSION='"+privateBase.version+"'","const STAGE_VERSION='"+version+"'"));
const sealed=await buildStageCacheManifest(out,{updatePins:true});
assert.equal(sealed.version,version);
assert.deepEqual(await buildStageCacheManifest(out),sealed);
const manifest=JSON.stringify(sealed,null,2)+'\n';
await writeFile(resolve(out,'nonblock-stage-assets.json'),manifest);
const expected=new Set(Object.keys(old.assets));
for(const {plot} of unique)expected.add('./'+prod+'/services/'+plot.sourceVersion+'.json.gz');
assert.deepEqual(new Set(Object.keys(sealed.assets)),expected,'Private shell inventory mismatch');
for(const [key,digest] of Object.entries(sealed.assets))assert.equal(sha(await readFile(resolve(out,key==='./'?'index.html':key))),digest,key);
const source=path=>get('src/'+path+'.mjs',out);
const {openOrdinaryDesertProduction}=await source('civilization/ordinary-desert-production');
const {draftVillagePlacementStorage}=await source('civilization/placement-save-repair');
const {openManual14ConstructionWorldStorage}=await source('civilization/manual14-construction-world-storage');
const {openManual14ExpandedStore}=await source('builder-assets/manual14-expanded-store');
const {resolveOriginalManual14Construction}=await source('civilization/manual14-expanded-world');
const {openM2World,planM2WorldChoice}=await source('manual-biomes/m2-runtime-bridge');
const {mountSettlementConstruction}=await source('civilization/settlement-materializer');
const {inspectPlacedGatehouseGuard}=await source('civilization/original-gatehouse-guard');
const {originalPlacedGatehouseGateGroups}=await source('civilization/original-gatehouse-gate');
const {collides}=await source('voxel');
const {catalog:active}=await openOrdinaryDesertProduction({assets:new URL('http://localhost/assets/civilization/'),fetcher:async url=>new Response(await readFile(resolve(out,new URL(url).pathname.slice(1))))});
const cases=[];
for(const {stage,...row} of inputs){
  const {scope:{seed,generator},plot}=row;
  const {canonicalId,sourceVersion}=plot;
  const blueprint=await active.loadBlueprint(canonicalId,{settlement:'village',version:sourceVersion});
  assert.equal(sha(JSON.stringify(blueprint)),sourceVersion);
  const bank=draftVillagePlacementStorage(seed,stage.staged);
  let storage=bank,expandedManual14Store;
  if(stage.staged.constructionFence){
    expandedManual14Store=await openManual14ExpandedStore(bank,{seed,generator,resolveSource:source=>resolveOriginalManual14Construction(active,source),hasWriteAuthority:()=>false});
    assert.equal(expandedManual14Store.state,'current');
    storage=openManual14ConstructionWorldStorage(bank,{seed,generator,constructionFence:stage.staged.constructionFence[0],manual14:stage.staged.manual14});
  }
  const opened=openM2World(storage,planM2WorldChoice(String(seed)));
  assert.equal(opened.source,'primary');
  const {world}=opened;
  mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:true,expandedManual14Store});
  const roads=stage.road.map(r=>r.at);
  assert(roads.every(c=>world.get(...c)===71));
  const {course:guardRoute}=inspectPlacedGatehouseGuard(world,blueprint,plot);
  const [{cells:gate,rotation}]=originalPlacedGatehouseGateGroups(blueprint,plot);
  assert(rotation===2 && gate.length && gate.every(c=>world.get(...c)===67 && world.getPack2State(...c)?.open));
  const stand=(x,y,z)=>{
    const feet=[y,y-.5].find(f=>!collides(world,x,f,z)&&collides(world,x,f-.002,z));
    return feet===undefined?null:[x,feet,z];
  };
  const gateSeats=[];
  const level=Math.min(...gate.map(c=>c[1]));
  for(const [x,y,z] of gate.filter(c=>c[1]===level)){
    for(const d of [1,2,3]){
      const at=stand(x+.5,y,z+.5-d);
      if(at)gateSeats.push({gate:[x,y,z],at});
    }
  }
  assert(gateSeats.some(s=>s.at[1]%1!==0 || s.at[2]===s.gate[2]-1.5));
  const [x,y,z]=guardRoute.at(-1);
  const observer=[[4,2],[3,2],[2,2],[1,2],[0,2],[-1,2],[-2,2],[2,-2],[0,-2],[-2,-2]].map(([dx,dz])=>stand(x+dx,Math.ceil(y),z+dz)).find(Boolean);
  assert(observer);
  cases.push({...row,roads,guardRoute,gate,gateSeats,observer,dimensions:active.get(canonicalId).placement.dimensions});
}
const setup={base,officialStage,version,manifest:sha(manifest),release,cases};
await writeFile(resolve(out,'gatehouse-installed-setup.json'),JSON.stringify(setup,null,2)+'\n');
console.log(JSON.stringify({base,officialStage,version,release,manifest:sha(manifest),assets:expected.size,...result,status:decision.status,admitted:false,
  cases:cases.map(({plot,pair,scope,gate,guardRoute,observer,gateSeats})=>({plot,pair,scope,panels:gate.length,guardRoute,observer,seat:gateSeats.find(s=>s.at[1]%1!==0||s.at[2]===s.gate[2]-1.5)}))},null,2));
