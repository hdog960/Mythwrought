import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {openProductionBoundedSettlementCatalog} from '../../src/civilization/bounded-building-source.mjs';
import {createBuildingCatalog} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {gunzipSync} from 'node:zlib';
import {bindReviewedSnowForgeSource,verifyReviewedSnowForgeWorker,reviewedSnowForgeSource as source} from './reviewed-snow-forge-successor-receiver.mjs';
import {buildUnsignedSourceBoundReview} from './unsigned-source-bound-review.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const hash=x=>sha(JSON.stringify(x));
export async function prepareSnowForgeReviewDirectory(directory,{read=readFile,builder}={}){
 assert.equal(typeof builder,'string','Explicit frozen Builder directory required');
 assert(builder.length>0,'Explicit frozen Builder directory required');
 const files=new Map();
 const fetch=async(path,expected)=>{const b=await read(resolve(directory,path));assert.equal(sha(b),expected,'Exact pinned evidence differs: '+path);files.set(expected,b);return b};
 const installed='../Mythwrought-Forge-Installed-1525099-DOT/';
 const native='../Mythwrought-SnowCity-Hill-Rebased39-DOT/';
 const h=JSON.parse(await fetch(installed+'forge-source-and-writer-handback.verified.json','f0c9bd1b4e88fc4430d3d3b88896a5e3417366f93c515bfb4a1a3ce06b56c5b2'));
 const prefabPin='aba93b53df8be7330acdf3221aa13f8d9111b06293d940e2bc0aa72c441494e1';
 const prefab=JSON.parse(await fetch('forge-owner-prefab-artifact.json',prefabPin));
 const compatibility=JSON.parse(await fetch('forge-owner-compatibility.json','ffce6145b957a67db86ac95fd3a9ff2d5bc6a5676aa6b6aff3bf3e9114f0995d'));
 const proof=h.snapshots.map(q=>q.proof);
 await Promise.all([
   fetch(native+'successor.json',source.sourceVersion),fetch('../Mythwrought-SnowForge-Successor-DOT/proof.json',source.repairProof),
   fetch(native+'forge-rebased39-actual.json','e2acac35334e706b454991b4feac83efddf7456e69f20fd282aa22100d585e38'),
   fetch(native+'forge-second-exact-302-rebased39.json','5a5ad26fcb30eb534cfa5afedf5c6e944d469bf15a2aaaf3dfdba2418f51ea27'),
   fetch(installed+h.visual.path,prefab.visual.sha256),
   ...proof.flatMap(p=>[fetch(installed+p.warmPath,p.warm),fetch(installed+p.installedPath,p.installed)])
 ]);
 const typedInputs=h.snapshots.map(q=>q.site),lookup=pin=>files.get(pin);
 const prefix='assets/civilization/ordinary-desert-production/';
 const literal=await fetch(prefix+'catalog-pins.mjs','03f9e1040eb118becbc5a59c671588dfc195de61c9fcd6fc93304d333afb2a01');
 const current=JSON.parse(/^export const pins = (\{[\s\S]*\});\s*$/.exec(literal.toString())[1]);
 assert.equal(current.expectedApprovalSha256,compatibility.currentApproval);
 const {catalog}=await openProductionBoundedSettlementCatalog('http://localhost/ordinary-desert-production/',{
  ...current,createBuildingCatalog,async fetchGeometry(url){
   const path=new URL(url).pathname.split('/').at(-1);
   return new Response(gunzipSync(await read(resolve(directory,prefix+path+'.gz'))));
 }});
 const bound=await bindReviewedSnowForgeSource({readArtifact:lookup,existing:catalog.get(source.canonicalId),builder});
 assert.deepEqual(h.entry.placement,bound.placement);
 const entry={...h.entry,prefabDependenciesSha256:hash(prefab.closure)};
 assert.deepEqual(prefab.subject,{canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,role:entry.role,
   placementContractSha256:hash(entry.placement),prefabDependenciesSha256:entry.prefabDependenciesSha256});
 assert.deepEqual(prefab.workerReports,verifyReviewedSnowForgeWorker({entry,sites:typedInputs,readArtifact:lookup,proofs:proof}));
 return buildUnsignedSourceBoundReview({readArtifact:lookup,profile:{id:'snow-forge-exact-successor-v1',siteArtifactFirst:true,verify(){
   return {entry,prefabArtifactSha256:prefabPin,scopeRows:typedInputs.map(q=>({scope:{...q.scope,baselineSha256:compatibility.historicalApproval},
    artifacts:Object.fromEntries(Object.entries(q.evidence).map(([gate,v])=>[gate,v.artifactSha256]))}))};
 }}});
}
