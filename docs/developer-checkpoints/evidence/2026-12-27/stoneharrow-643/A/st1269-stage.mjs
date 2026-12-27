// Private cache stage for the two authorized native pairs. Run only via st1269-stage.sh.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { bindPendingWriterSources } from './tools/civilization/prestige-qualification-flow.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './tools/civilization/write-original-service-production.mjs';
import {inventoryInspectionFor} from "./src/civilization/original-inventory-inspection.mjs";
import {seedSortingFor} from './src/civilization/original-seed-sorting.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages } from './src/civilization/placement-stage.mjs';
const [builder,output]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),eq=assert.deepEqual;
const area='assets/civilization/ordinary-desert-production';
assert.equal(process.cwd(),'/workspace/st1269-shell');
const priorBytes=await readFile('nonblock-stage-assets.json'),prior=JSON.parse(priorBytes);
eq(sha(priorBytes),'f710dc63041f4847f508860311f45298ceefd017755bbe14b6e7ed34415ed8f4');
for(const [f,h] of Object.entries(prior.assets))eq(sha(await readFile(f==='./'?'index.html':f)),h,f);
import {originalTownGrainBarns} from './src/civilization/original-grain-barns.mjs';
const id='r1:farm-barn:mountain:large:002',role=originalTownGrainBarns.find(r=>r.canonicalId===id),roles=[role],version=role.sourceVersion;
const A='../st1269-a-input/',B='../fb1262-stoneharrow-3/',read=async f=>JSON.parse(await readFile(f+'.json')),pin=async f=>sha(await readFile(f+'.json'));
eq([role.occupation,role.settlement,role.turns,version,role.placementContractSha256],['barn-worker','town',0,'1fe5cd1093f5429a9c6569efc7e87517a38190fe494de2319306892fafb43ee8','da6361dcc3bc0d9acc806c82f237811a9a05604d028596ce904567f11f233339']);
eq(await read(B+'role'),role);eq((await read(A+'report')).role,role);
eq(await pin(B+'original-source'),version);eq((await read(B+'original-source')).placements.length,14508);
const contract=await read(B+'contract');eq(contract,await read(A+'contract'));eq(hash(contract),role.placementContractSha256);
const aa=await read(A+'job-ready-receipt');eq(aa.reportSha256,await pin(A+'report'));eq(aa.nativePairSha256,await pin(A+'pair'));
const nativeSha=await pin(B+'native');eq(nativeSha,'bab6c3dcb16e01d2b7dffdbbfa34ac64594f164d677862835f7e43dea2daa4d4');
for(const [dir,pose] of [[A,[198384,13,-121731]],[B,[-239309,13,352958]]]){
 const pair=await read(dir+'pair'),n=await read(dir+(dir===A?'native-report':'native')),e=n.results[0].accepted;
 assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));
 const stage=openVillagePlacementStage(pair.paving,pair.scope).stage;
 eq(stage.plots,[{canonicalId:id,sourceVersion:version,origin:pose,turns:0}]);
 eq([sha(pair.placement),sha(pair.paving),e.publicApproachCourse.contractSha256],[e.stageSha256,e.pavedStageSha256,hash(contract)]);
}
const proof=[{contract,nativeSha}];
const pending=await bindPendingWriterSources({root:process.cwd(),builder:resolve(builder),entries:roles});
const {builderHead,builderTree}=pending;
const stock=await openOriginalServiceProduction(area,{builderHead,builderTree});
eq([builderHead,stock.packet.admissions.length],['adcdef7351e4c18a0129c50624cad4f7889e828b',642]);
for(const role of roles)assert(!stock.packet.admissions.some(r=>r.canonicalId===role.canonicalId||r.sourceVersion===role.sourceVersion));
const {catalog,geometry,payloads}=pending.prepareTransfer(stock);
const camera=await pin('../st1269-root/A-camera-1268');
const entries=pending.bound.map((entry,i)=>{
 const role=roles[i];eq(entry.placement,proof[i].contract);
 return {...entry,role:role.occupation,classes:[role.settlement],turns:role.turns,native:'sha256:'+proof[i].nativeSha+'#'+role.canonicalId,functional:'sha256:'+aa.reportSha256+'#historical-a',originalVisual:'sha256:'+camera+'#a-camera-preflight-only'};
});
await writeOriginalServiceProduction({output:resolve(output),builderHead,builderTree,catalog,packet:stock.packet,geometry,payloads,candidateOnly:true,entries});
const decision=JSON.parse(await readFile(resolve(output,'decision.json')));
eq([decision.status,decision.priorProductionVersions,decision.candidateVersions],['pending-canonical-review',642,1]);
await cp(resolve(output),area,{recursive:true});
for(const args of [[],['--check']])execFileSync(process.execPath,['scripts/ci/build-stage-cache-manifest.mjs',...args],{stdio:'inherit'});
const manifestBytes=await readFile('nonblock-stage-assets.json'),m=JSON.parse(manifestBytes),fo='./'+area+'/';
const changed=Object.keys(m.assets).filter(p=>m.assets[p]!==prior.assets[p]).sort();
const paths=roles.map(r=>fo+'services/'+r.sourceVersion+'.json.gz');
eq(changed,['./sw-m5.js',fo+'catalog-pins.mjs',fo+'catalog.json.gz',fo+'production-approvals.json.gz',...paths].sort());
eq(Object.keys(prior.assets).filter(k=>!m.assets[k]),[]);
for(const [i,f] of paths.entries()){const b=await readFile(f);eq(sha(b),m.assets[f]);eq(sha(gunzipSync(b)),roles[i].sourceVersion);}
console.log(JSON.stringify({head:'5069d41257cd6225f89fba2c5820bc7ac64776c8',builderHead,builderTree,baseManifestSha256:sha(priorBytes),privateManifestSha256:sha(manifestBytes),cacheVersion:m.version,release:(await readFile('src/app-update.mjs','utf8')).match(/GAME_RELEASE='([^']+)'/)[1],decisionSha256:sha(await readFile(resolve(output,'decision.json'))),assetCount:Object.keys(m.assets).length,changed:Object.fromEntries(changed.map(k=>[k,m.assets[k]])),candidateOnly:true,admitted:false},null,2));
