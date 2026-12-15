import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildStageCacheManifest } from '../../scripts/ci/build-stage-cache-manifest.mjs';

const [checkout, packet, stage, preset = 'sunspire-v1261', ...extra] = process.argv.slice(2);
assert.ok(checkout && packet && stage && !extra.length, 'Pass BASE_GIT_CHECKOUT PRIVATE_PACKET NEW_PRIVATE_STAGE [EXACT_PRESET]');
const profiles = {
  'sunspire-v1261': {
    sourceHead: 'a74f31893a13cfdc9805acfc2a71a8083e41bd75',
    baseManifestSha256: '18faee31ab9852b5c8281f8516d1d0a138241fca92516ccba001c6e293db3854',
    baseWorkerSha256: 'b18144cb925d275fa7dec788cb27da4d97ef7ec39ad1d11b3b4c1bc59856a452',
    baseVersion: '20261214-v1261', baseRelease: '20261214-sirocco-receiving-rc1',
    version: '20261214-v126101', release: '20261214-sunspire-production-candidate-rc1', previous: 197,
    canonicalId: 'r4:schoolhouse:desert:large:01',
    sourceVersion: '7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d', turns: [0, 2],
    packetIncludesReceiving: true,
  },
  'sirocco-v1263': {
    sourceHead: '0ba300f4ca7d558eb5356af1bec2fdf3da97d377',
    baseManifestSha256: '81636582705b351d65f955f3885ea5e2b7d6fc71a3b1b9fd0d098e60255406ca',
    baseWorkerSha256: 'c4828f2f8d383624ad9b9d0adfacad3500ee73c7aa39be6ed6be9979132192a5',
    baseVersion: '20261214-v1263', baseRelease: '20261214-sunspire-and-section-view-rc1',
    version: '20261214-v126301', release: '20261214-sirocco-production-candidate-rc1', previous: 198,
    canonicalId: 'r1:bathhouse:desert:large:002',
    sourceVersion: '603cce996b46dd0a7726872d5c9140f0d9c625e87fe61c29a573e3e0e0088fce', turns: [0],
    packetIncludesReceiving: false,
  },
  'brassfan-v1267': {
    sourceHead: 'b7d13e4164b35bb43731db393b64c3cd0c7c614f',
    baseManifestSha256: 'b4366f10b0cfa16f74d012d86929fc34c19967118655627c02926e91d1d85d04',
    baseWorkerSha256: 'c028c5fffa483254b9ce06c33bca726026a8b9b6a461be10e70014ec4297a642',
    baseVersion: '20261214-v1267', baseRelease: '20261214-surface-forge-and-expanded-receipts-rc1',
    version: '20261214-v126701', release: '20261214-brassfan-production-candidate-rc1', previous: 199,
    canonicalId: 'r1:inn:desert:small:004', classes: ['village'],
    sourceVersion: '862051aa1c7d94e58916dc48caedacea4254907f02fcb3da9010d9e6c13d162d', turns: [3],
    reusedGeometryDirectory: 'seed30231-v55-brassfan', packetIncludesReceiving: false,
  },
  'watchtower-v1269': {
    sourceHead: '55410450e67e91c97a46765ea8909504ff6bdd04',
    baseManifestSha256: '67d38cd4d7606ec947c26ffb0e2f899b3ad18b4ffb5a815b05ebb0ab850fc144',
    baseWorkerSha256: 'a46fac9a563187957f02e3d2b8eccc74463e2d671c21be7228152a6511220c1a',
    baseVersion: '20261214-v1269', baseRelease: '20261214-ordinary-expanded-placement-and-windcut-clock-rc1',
    version: '20261214-v126902', release: '20261214-watchtower-production-candidate-rc1', previous: 200,
    canonicalId: 'r3:watchtower:temperate:large:1', classes: ['town'],
    sourceVersion: '4eacfe7051512366eb44bd8cb1b0ded4b6c3b8337cfd89a66e3000a1fb26a17b', turns: [0],
    packetIncludesReceiving: false,
  },
  'medium-watchtower-v1274': {
    sourceHead: '5ad1a5a4fadb37d2bb6dd9218a52c8d0e000a3ad',
    baseManifestSha256: '36e41a45e0c7b75f8a1185abd7bdacf48f1ded0516bb2ea1baf7be468c4983dd',
    baseWorkerSha256: 'f0e2b89c974ee384ed977ce92b8e1d6d9a48c7735bca59e994169db7bf8e2d2a',
    baseVersion: '20261214-v1274', baseRelease: '20261214-mountain-vegetation-and-wallrunner-rc1',
    version: '20261214-v127401', release: '20261214-medium-watchtower-production-candidate-rc1', previous: 201,
    canonicalId: 'r3:watchtower:temperate:medium:1', classes: ['city'],
    sourceVersion: 'ff2e4c1324692fcd19937fad8ca6874febf00f2e08c32957e08e984e97e2547d', turns: [0],
    packetIncludesReceiving: false,
  },
  'small-watchtower-v1277': {
    sourceHead: '06402783fe0bfd2670e21c5d3a6bb4d1b962e77d',
    baseManifestSha256: '97529e27f03d3002ac4ccbb5934fc1e7930e330e673b3a39d732d836843645a4',
    baseWorkerSha256: 'd9e1c2518681bc21991e6e9b403e7363393c4c04f96464b7f27d92251f8bbf8f',
    baseVersion: '20261214-v1277', baseRelease: '20261214-bounded-pack3-and-wall-preflight-rc1',
    version: '20261214-v127701', release: '20261214-small-watchtower-production-candidate-rc1', previous: 202,
    canonicalId: 'r3:watchtower:temperate:small:1', classes: ['town'],
    sourceVersion: '5130693fa9a4cea4a61056aaaf17b9b6e4dcb34e87a7191641de91ce5bc04a10', turns: [0],
    packetIncludesReceiving: false,
  },
};
assert.ok(Object.hasOwn(profiles, preset), 'Unknown exact private stage preset');
const { sourceHead, baseManifestSha256, baseWorkerSha256, baseVersion, baseRelease, version, release, previous,
  canonicalId, sourceVersion, turns, classes = ['city'], reusedGeometryDirectory, packetIncludesReceiving } = profiles[preset];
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
  review.status,[review.entries[0].turns].flat(),exactEntry.canonicalId,exactEntry.sourceVersion,exactEntry.settlements,exactEntry.placement.orientations,exactEntry.receipts.approval],
[previous,previous+1,previous,1,'pending-canonical-review',turns,canonicalId,sourceVersion,classes,turns,'sha256:'+sha(decision)+'#'+canonicalId]);
assert.deepEqual(afterApprovals.admissions.slice(0,-1),beforeApprovals.admissions);
assert.deepEqual(afterCatalog.sources.slice(0,-1),beforeCatalog.sources);
assert.deepEqual(afterCatalog.geometry.records.slice(0,-1),beforeCatalog.geometry.records);
assert.deepEqual(Object.fromEntries(Object.entries(afterPins.geometry).filter(([key])=>key!==sourceVersion)),beforePins.geometry);
assert.deepEqual([afterCatalog.sources.at(-1).canonicalId,afterCatalog.geometry.records.at(-1).version,afterPins.geometry[sourceVersion]],
  [canonicalId,sourceVersion,reusedGeometryDirectory??'ordinary-desert-production/services']);
const receiving = gitFile(directory+'service-receiving.mjs');
if(packetIncludesReceiving)assert.deepEqual(await get('service-receiving.mjs'),receiving);
assert.equal(sha(receiving),'90fa5e86d13e58b93913accfeda1876fa088b25eb3f8d9d332cf6dd1d19871bf');
const payloadName='services/'+sourceVersion+'.json.gz';
const reusedPath=reusedGeometryDirectory&&'assets/civilization/'+reusedGeometryDirectory+'/'+sourceVersion+'.json.gz';
const payload=reusedPath?gitFile(reusedPath):await get(payloadName);
assert.equal(sha(gunzipSync(payload)),sourceVersion);
if(reusedPath)assert.equal(sha(payload),assets['./'+reusedPath]);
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
  .replace("const STAGE_VERSION='"+baseVersion+"'", "const STAGE_VERSION='"+version+"'"));
for(const [name,raw] of proposed)await writeFile(resolve(stage,directory+name),raw);
if(!reusedPath)await copyFile(resolve(packet,payloadName),resolve(stage,directory+payloadName));
const manifest=await buildStageCacheManifest(stage,{updatePins:true});
assert.equal(manifest.version,version);
assert.deepEqual(Object.keys(manifest.assets).filter(path=>!Object.hasOwn(assets,path)),reusedPath?[]:['./'+directory+payloadName]);
const allowed=new Set(['./','./index.html','./src/app-update.mjs','./recover.html','./sw-m5.js','./sw-nonblock-stage.js',...names.map(name=>'./'+directory+name)]);
const updated=Object.entries(assets).filter(([path,hash])=>manifest.assets[path]!==hash).map(([path])=>path);
assert.ok(updated.every(path=>allowed.has(path)),JSON.stringify(updated));
assert.deepEqual(await readFile(resolve(stage,directory+'service-receiving.mjs')),receiving);
const output=JSON.stringify(manifest,null,2)+'\n';
await writeFile(resolve(stage,'nonblock-stage-assets.json'),output,{flag:'wx'});
console.log(JSON.stringify({sourceHead,baseManifestSha256,version,release,manifestSha256:sha(output),assets:Object.keys(manifest.assets).length,
  changes:updated,priorProductionVersions:previous,candidateVersions:1,unchangedReceivingSha256:sha(receiving),sourceVersion,
  decisionSha256:sha(decision),gitFallbacks,productionQualified:false}));
