import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir,readFile,rename,writeFile } from 'node:fs/promises';
import { dirname,resolve } from 'node:path';
import { gunzipSync,gzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { buildStageCacheManifest } from '../../scripts/ci/build-stage-cache-manifest.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { consecutiveVillageRoadStages,openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { openPinnedBuilderSources,readPinnedBlueprint } from './pinned-builder-sources.mjs';

// node tools/civilization/stage-small-forge-staffing.mjs BASE_CHECKOUT BASE_COMMIT BASE_MANIFEST_SHA256 PINNED_BUILDER FRESH_STAGE [TRANSFER_CACHE]
const [checkout,baseHead,baseManifestSha256,builder,stage,...options]=process.argv.slice(2);
const coppermarket=options.includes('--coppermarket');
const reuse=options.find(option=>option.startsWith('--reuse='))?.slice('--reuse='.length);
const paths=options.filter(option=>!option.startsWith('--'));
const [transfers]=paths;
const expectedCount=coppermarket?208:200;
const digestPattern=/^[a-f0-9]{64}$/;
assert.ok(checkout&&/^[a-f0-9]{40}$/.test(baseHead)&&digestPattern.test(baseManifestSha256)&&builder&&stage&&
  paths.length<=1&&options.length===paths.length+Number(coppermarket)+Number(Boolean(reuse)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const decode=bytes=>gunzipSync(bytes).toString();
const gitFile=name=>execFileSync('git',['show',baseHead+':'+name],{cwd:checkout,maxBuffer:32*1024*1024});
const manifestBytes=gitFile('nonblock-stage-assets.json');
assert.equal(sha(manifestBytes),baseManifestSha256);
const {version:baseVersion,assets}=JSON.parse(manifestBytes);
assert.match(baseVersion,/^\d{8}-v\d+$/);
const version=baseVersion+'01', release=baseVersion+'-small-forge-staffing-private-rc1';
const worker=gitFile('sw-m5.js').toString();
const baseRelease=/const ASSET_RELEASE='([^']+)'/.exec(worker)?.[1];
assert.ok(baseRelease);
const workerSource=gitFile('src/civilization/original-blacksmith-workplace.mjs').toString();
const townSource=gitFile('src/civilization/ordinary-desert-village.mjs').toString();
assert.match(workerSource,/catalog\?\.inspectBlueprint\?\.\(id, version\)/);
assert.match(townSource,/openPlacedDesertSmallBlacksmithWorker/);

const evidence=new URL('../../docs/developer-checkpoints/evidence/',import.meta.url);
const pairArchive=await readFile(new URL(coppermarket?
  '2026-12-16/business-1349-coppermarket-small-forge-portable.json.gz':
  '2026-12-14/original-desert-small-blacksmith-copperfold-town-stock-pair.json.gz',evidence));
const {placement,paving,report,record}=JSON.parse(decode(pairArchive));
const fixtureBytes=coppermarket?Buffer.from(JSON.stringify(report)):await readFile(new URL(
  '2026-12-14/original-desert-small-blacksmith-copperfold-town-stock-fixture.json',evidence));
const fixture=JSON.parse(fixtureBytes);
const native=coppermarket?report:fixture.observations[0];
assert.ok(consecutiveVillageRoadStages(placement,paving,fixture.scope));
if(coppermarket){
  assert.deepEqual([sha(placement),sha(paving),sha(record)],[native.placement,native.paving,native.digest]);
  assert.deepEqual([native.workForward.ok,native.workReverse.ok,native.addedPavers],[true,true,13]);
}else{
  assert.equal(fixture.settlement,'Coppermarket');
  assert.deepEqual([sha(placement),sha(paving)],[native.exactStageSha256,native.paving.sha256]);
  assert.ok(native.workday.forward.ok&&native.workday.reverse.ok&&native.workday.registeredStockPolicy===null);
}

const {builderHead,builderTree,inherited,sources}=await openPinnedBuilderSources(builder);
const canonicalId='r3:blacksmith:desert:small:1', original=sources.get(canonicalId), sourceVersion=original?.version;
const {stage:placed}=openVillagePlacementStage(placement,fixture.scope);
if(!coppermarket)assert.deepEqual([fixture.builderHead,fixture.builderTree],[builderHead,builderTree]);
else assert.equal(native.source.sourceBlob,original.sourceBlob);
assert.deepEqual(placed.plots,[{canonicalId,sourceVersion,origin:native.origin,turns:0}]);
const {blueprint}=await readPinnedBlueprint(inherited,original,transfers);
const payload=Buffer.from(JSON.stringify(blueprint));
assert.equal(sha(payload),sourceVersion);
const directory='assets/civilization/ordinary-desert-production/';
const indexPath=directory+'catalog.json.gz', approvalsPath=directory+'production-approvals.json.gz';
const pinsPath=directory+'catalog-pins.mjs';
const baseIndex=decode(gitFile(indexPath)),baseApprovals=decode(gitFile(approvalsPath));
const index=JSON.parse(baseIndex),approvals=JSON.parse(baseApprovals);
const pins=JSON.parse(/^export const pins = (\{[\s\S]*\});\s*$/.exec(gitFile(pinsPath).toString())[1]);
assert.deepEqual([pins.expectedBuilderHead,index.geometry.builderTree,pins.expectedIndexSha256,pins.expectedApprovalSha256,
  pins.expectedIndexBytes,pins.expectedApprovalBytes,approvals.indexSha256],
  [builderHead,builderTree,sha(baseIndex),sha(baseApprovals),Buffer.byteLength(baseIndex),Buffer.byteLength(baseApprovals),sha(baseIndex)]);
assert.equal(approvals.admissions.length,expectedCount);
assert.ok(!approvals.admissions.some(row=>row.canonicalId===canonicalId)&&!index.sources.some(row=>row.canonicalId===canonicalId));
assert.ok(!pins.geometry[sourceVersion]);
const beforeAdmissions=JSON.stringify(approvals.admissions);
const indexedBefore=structuredClone(index);
index.sources.push({...original,sourceSelection:'bounded'});
index.geometry.records.push({canonicalId,version:sourceVersion,sourcePath:original.sourcePath,
  sourceExport:original.sourceExport,sourceBlob:original.sourceBlob,producerId:blueprint.id,bytes:payload.length});
assert.deepEqual(index.sources.slice(0,-1),indexedBefore.sources);
assert.deepEqual(index.geometry.records.slice(0,-1),indexedBefore.geometry.records);
assert.deepEqual(index.ledger,indexedBefore.ledger);
const outputIndex=JSON.stringify(index),indexSha=sha(outputIndex);
const indexField=/("indexSha256"\s*:\s*")[a-f0-9]{64}(")/;
const outputApprovals=baseApprovals.replace(indexField,(_match,start,end)=>start+indexSha+end);
assert.notEqual(outputApprovals,baseApprovals);
assert.equal(JSON.stringify(JSON.parse(outputApprovals).admissions),beforeAdmissions);
assert.equal(outputApprovals.replace(indexField,(_match,start,end)=>start+approvals.indexSha256+end),baseApprovals);
const outputPins={...pins,expectedIndexBytes:Buffer.byteLength(outputIndex),expectedIndexSha256:indexSha,
  expectedApprovalBytes:Buffer.byteLength(outputApprovals),expectedApprovalSha256:sha(outputApprovals),
  geometry:{...pins.geometry,[sourceVersion]:'ordinary-desert-production/services'}};

function catalogFrom(index,approvals,pins){
  let reads=0;
  const open=openProductionBoundedSettlementCatalog('http://127.0.0.1/verified-small-forge/',{...pins,createBuildingCatalog,
    fetchGeometry(url){
      const filename=url.pathname.split('/').at(-1);
      if(filename==='catalog.json')return new Response(index);
      if(filename==='production-approvals.json')return new Response(approvals);
      assert.equal(filename,sourceVersion+'.json');
      reads++;
      return new Response(payload);
    }});
  return {open,reads:()=>reads};
}
const originalCatalog=catalogFrom(baseIndex,baseApprovals,pins),privateCatalog=catalogFrom(outputIndex,outputApprovals,outputPins);
const [a,b]=await Promise.all([originalCatalog.open,privateCatalog.open]);
assert.deepEqual([a.qualifiedVersions,b.qualifiedVersions,a.catalog.query({}).length,b.catalog.query({}).length],[expectedCount,expectedCount,3030,3030]);
for(const settlement of ['village','town','city']){
  assert.equal(JSON.stringify(a.catalog.query({settlement})),JSON.stringify(b.catalog.query({settlement})));
  assert.equal(await b.catalog.loadBlueprint(canonicalId,{settlement,version:sourceVersion}),null);
}
assert.equal(await a.catalog.inspectBlueprint(canonicalId,sourceVersion),null);
assert.equal(privateCatalog.reads(),0);
const readback=await b.catalog.inspectBlueprint(canonicalId,sourceVersion);
assert.equal(sha(JSON.stringify(readback)),sourceVersion);
assert.equal(privateCatalog.reads(),1);

const replaceStageFile=async(name,bytes)=>{
  const output=resolve(stage,name),temporary=output+'.private-write';
  await writeFile(temporary,bytes,{flag:'wx'});
  await rename(temporary,output);
};
if(reuse){
  const materializer=new URL('../devkit/materialize-stage.mjs',import.meta.url);
  execFileSync(process.execPath,[materializer.pathname,stage,'--source-ref='+baseHead,'--reuse='+resolve(reuse)],
    {cwd:checkout,stdio:['ignore','inherit','inherit']});
  for(const name of ['index.html','recover.html','src/app-update.mjs'])await replaceStageFile(name,gitFile(name));
}else await mkdir(stage);
const copies=new Map();
let gitFallbacks=0;
for(const [path,digest] of reuse?[]:Object.entries(assets)){
  const name=path==='./'?'index.html':path.replace(/^\.\//,'');
  if(copies.has(name)){
    assert.equal(copies.get(name),digest,name);
    continue;
  }
  let bytes=await readFile(resolve(checkout,name)).catch(error=>{if(error.code==='ENOENT')return null;throw error;});
  if(!bytes||sha(bytes)!==digest){
    bytes=gitFile(name);
    gitFallbacks++;
  }
  assert.equal(sha(bytes),digest,name);
  copies.set(name,digest);
  const output=resolve(stage,name);
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,bytes,{flag:'wx'});
}
for(const name of ['recover.html','manifest.webmanifest']){
  if(!reuse&&!copies.has(name))await writeFile(resolve(stage,name),gitFile(name),{flag:'wx'});
}
const stageWorker=gitFile('sw-nonblock-stage.js').toString();
assert.ok(stageWorker.includes("const STAGE_VERSION='"+baseVersion+"'"));
assert.ok(stageWorker.includes("const SITE_RELEASE='"+baseRelease+"'"));
await Promise.all([
  replaceStageFile('sw-m5.js',worker.replaceAll(baseRelease,release)),
  replaceStageFile('sw-nonblock-stage.js',stageWorker.replaceAll(baseRelease,release)
    .replace("const STAGE_VERSION='"+baseVersion+"'","const STAGE_VERSION='"+version+"'")),
  replaceStageFile(indexPath,gzipSync(outputIndex)),
  replaceStageFile(approvalsPath,gzipSync(outputApprovals)),
  replaceStageFile(pinsPath,'export const pins = '+JSON.stringify(outputPins,null,2)+';\n'),
]);
const payloadPath=directory+'services/'+sourceVersion+'.json.gz';
await mkdir(dirname(resolve(stage,payloadPath)),{recursive:true});
await writeFile(resolve(stage,payloadPath),gzipSync(payload),{flag:'wx'});
const privateManifest=await buildStageCacheManifest(stage,{updatePins:true});
assert.equal(privateManifest.version,version);
assert.deepEqual(Object.keys(privateManifest.assets).filter(path=>!Object.hasOwn(assets,path)),['./'+payloadPath]);
const allowed=new Set(['./','./index.html','./src/app-update.mjs','./recover.html','./sw-m5.js','./sw-nonblock-stage.js',
  ...[indexPath,approvalsPath,pinsPath].map(name=>'./'+name)]);
const updated=Object.entries(assets).filter(([path,digest])=>privateManifest.assets[path]!==digest).map(([path])=>path);
assert.ok(updated.every(path=>allowed.has(path)),JSON.stringify(updated));
const privateBytes=JSON.stringify(privateManifest,null,2)+'\n';
await replaceStageFile('nonblock-stage-assets.json',privateBytes);
console.log(JSON.stringify({baseHead,baseManifestSha256,version,release,manifestSha256:sha(privateBytes),assets:Object.keys(privateManifest.assets).length,
  sourceVersion,sourceFixtureSha256:sha(fixtureBytes),nativeStageSha256:sha(placement),pavingSha256:sha(paving),
  admissionCount:expectedCount,admissionListSha256:sha(beforeAdmissions),additionalOrdinaryOffers:0,verifiedPrivateSourceReads:1,gitFallbacks,updated,
  scope:fixture.scope,productionQualified:false,functionalQualified:false},null,2));

