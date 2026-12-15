import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildStageCacheManifest } from '../../scripts/ci/build-stage-cache-manifest.mjs';

const [checkout, packet, stage, ...extra] = process.argv.slice(2);
assert.ok(checkout && packet && stage && !extra.length, 'Pass BASE_GIT_CHECKOUT PRIVATE_PACKET NEW_PRIVATE_STAGE');
const sourceHead = 'a74f31893a13cfdc9805acfc2a71a8083e41bd75';
const baseManifestSha256 = '18faee31ab9852b5c8281f8516d1d0a138241fca92516ccba001c6e293db3854';
const baseWorkerSha256 = 'b18144cb925d275fa7dec788cb27da4d97ef7ec39ad1d11b3b4c1bc59856a452';
const baseRelease = '20261214-sirocco-receiving-rc1';
const version = '20261214-v126101';
const release = '20261214-sunspire-production-candidate-rc1';
const canonicalId = 'r4:schoolhouse:desert:large:01';
const sourceVersion = '7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d';
const directory = 'assets/civilization/ordinary-desert-production/';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const gitFile = name => execFileSync('git', ['show', sourceHead + ':' + name], {cwd:checkout,maxBuffer:32*1024*1024});
const original = gitFile('nonblock-stage-assets.json');
assert.equal(sha(original), baseManifestSha256);
const { assets } = JSON.parse(original);
const worker = gitFile('sw-m5.js');
assert.equal(sha(worker), baseWorkerSha256);
const gz = raw => JSON.parse(gunzipSync(raw));
const get = name => readFile(resolve(packet,name));
const names = ['catalog.json.gz','catalog-pins.mjs','production-approvals.json.gz'];
const proposed = new Map(await Promise.all(names.map(async name => [name,await get(name)])));
const beforeCatalog = gz(gitFile(directory+'catalog.json.gz')), afterCatalog = gz(proposed.get('catalog.json.gz'));
const beforeApprovals = gz(gitFile(directory+'production-approvals.json.gz')), afterApprovals = gz(proposed.get('production-approvals.json.gz'));
const readPins = bytes => JSON.parse(/^export const pins = (\{[\s\S]*\});\s*$/.exec(bytes.toString('utf8'))[1]);
const beforePins = readPins(gitFile(directory+'catalog-pins.mjs')), afterPins = readPins(proposed.get('catalog-pins.mjs'));
const exactEntry = afterApprovals.admissions.at(-1);
const decision = await get('decision.json');
const review = JSON.parse(decision);
assert.deepEqual([beforeApprovals.admissions.length,afterApprovals.admissions.length,review.priorProductionVersions,review.candidateVersions,
  review.status,review.entries[0].turns,exactEntry.canonicalId,exactEntry.sourceVersion,exactEntry.settlements,exactEntry.placement.orientations,exactEntry.receipts.approval],
[197,198,197,1,'pending-canonical-review',[0,2],canonicalId,sourceVersion,['city'],[0,2],'sha256:'+sha(decision)+'#'+canonicalId]);
assert.deepEqual(afterApprovals.admissions.slice(0,-1),beforeApprovals.admissions);
assert.deepEqual(afterCatalog.sources.slice(0,-1),beforeCatalog.sources);
assert.deepEqual(afterCatalog.geometry.records.slice(0,-1),beforeCatalog.geometry.records);
assert.deepEqual(Object.fromEntries(Object.entries(afterPins.geometry).filter(([key])=>key!==sourceVersion)),beforePins.geometry);
assert.deepEqual([afterCatalog.sources.at(-1).canonicalId,afterCatalog.geometry.records.at(-1).version,afterPins.geometry[sourceVersion]],
  [canonicalId,sourceVersion,'ordinary-desert-production/services']);
const receiving = gitFile(directory+'service-receiving.mjs');
assert.deepEqual(await get('service-receiving.mjs'),receiving);
assert.equal(sha(receiving),'90fa5e86d13e58b93913accfeda1876fa088b25eb3f8d9d332cf6dd1d19871bf');
const payloadName='services/'+sourceVersion+'.json.gz';
assert.equal(sha(gunzipSync(await get(payloadName))),sourceVersion);
await mkdir(stage);
let gitFallbacks=0;
const copied=new Map();
for(const [entry,digest] of Object.entries(assets)){
  const name=entry==='./'?'index.html':entry.replace(/^\.\//,'');
  if(copied.has(name)){assert.equal(copied.get(name),digest);continue;}
  let raw=await readFile(resolve(checkout,name)).catch(error=>{if(error.code!=='ENOENT')throw error;return null;});
  if(!raw||sha(raw)!==digest){raw=gitFile(name);gitFallbacks++;}
  assert.equal(sha(raw),digest,name);
  const output=resolve(stage,name);
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,raw,{flag:'wx'});
  copied.set(name,digest);
}
for(const name of ['recover.html','manifest.webmanifest']){
  await writeFile(resolve(stage,name),gitFile(name));
}
await writeFile(resolve(stage,'sw-m5.js'),worker.toString('utf8').replaceAll(baseRelease,release));
const stagedWorker=resolve(stage,'sw-nonblock-stage.js');
const workerBefore=await readFile(stagedWorker,'utf8');
await writeFile(stagedWorker,workerBefore.replaceAll(baseRelease,release)
  .replace("const STAGE_VERSION='20261214-v1261'", "const STAGE_VERSION='"+version+"'"));
for(const [name,raw] of proposed)await writeFile(resolve(stage,directory+name),raw);
await copyFile(resolve(packet,payloadName),resolve(stage,directory+payloadName));
const manifest=await buildStageCacheManifest(stage,{updatePins:true});
assert.equal(manifest.version,version);
assert.deepEqual(Object.keys(manifest.assets).filter(path=>!Object.hasOwn(assets,path)),['./'+directory+payloadName]);
const allowed=new Set(['./','./index.html','./src/app-update.mjs','./recover.html','./sw-m5.js','./sw-nonblock-stage.js',...names.map(name=>'./'+directory+name)]);
const updated=Object.entries(assets).filter(([path,hash])=>manifest.assets[path]!==hash).map(([path])=>path);
assert.ok(updated.every(path=>allowed.has(path)),JSON.stringify(updated));
assert.deepEqual(await readFile(resolve(stage,directory+'service-receiving.mjs')),receiving);
const output=JSON.stringify(manifest,null,2)+'\n';
await writeFile(resolve(stage,'nonblock-stage-assets.json'),output,{flag:'wx'});
console.log(JSON.stringify({sourceHead,baseManifestSha256,version,release,manifestSha256:sha(output),assets:Object.keys(manifest.assets).length,
  changes:updated,priorProductionVersions:197,candidateVersions:1,unchangedReceivingSha256:sha(receiving),sourceVersion,
  decisionSha256:sha(decision),gitFallbacks,productionQualified:false}));
