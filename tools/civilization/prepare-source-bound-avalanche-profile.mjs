import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyAvalancheInstalledEvidence} from './verify-avalanche-installed-evidence.mjs';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {prepareOriginalInstitution} from './original-institution-placement.mjs';
import {buildUnsignedSourceBoundReview} from './unsigned-source-bound-review.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'), hash=x=>sha(JSON.stringify(x));
const expectedHand='71aa0036d1850fc6edf3297f7969f8fef7f6cc366390d7721c968488e21013bd';
const expectedArtifact='c5d989d7eb01077ff414563b4c1825b706a98193f9cce1f1613d1fdca56f1805';
const expectedBoundary='59c7e3a3545a12889f19c40654857e3f173f96bdfa1126960ef77d8be8f6345a';
export async function prepareAvalancheReviewDirectory(directory,{read=readFileSync,builder}={}){
 assert.equal(typeof builder,'string','Explicit frozen Builder directory required');
 assert(builder.length>0,'Explicit frozen Builder directory required');
 const files=new Map();
 const raw=path=>read(resolve(directory,path));
 const capture=(path,pin)=>{const b=raw(path);assert.equal(sha(b),pin,'Exact pinned evidence differs: '+path);files.set(pin,b);return b};
 const actual=verifyAvalancheInstalledEvidence(raw);
 assert.equal(sha(actual),expectedHand);
 assert.deepEqual(actual,capture('avalanche-two-city-installed.unsigned.json',expectedHand));
 const hand=JSON.parse(actual);
 const approvalsFile='assets/civilization/ordinary-desert-production/production-approvals.json.gz';
 const approvals=gunzipSync(raw(approvalsFile));
 assert.deepEqual(approvals,gunzipSync(raw('../Mythwrought-Avalanche-1527-Hill2-DOT/'+approvalsFile)));
 const baseline=JSON.parse(approvals);
 assert.equal(sha(approvals),expectedBoundary);
 assert.equal(baseline.admissions.length,247);
 assert(!baseline.admissions.some(r=>r.canonicalId===hand.canonicalId));
 const frozen=await openPinnedBuilderSources(builder), original=frozen.sources.get(hand.canonicalId);
 const {blueprint}=await readPinnedBlueprint(frozen.inherited,original);
 assert.deepEqual([hash(blueprint),original.version],[hand.sourceVersion,hand.sourceVersion]);
 assert.deepEqual(blueprint,JSON.parse(gunzipSync(raw(hand.sourcePath))));
 const {createPlacementContract}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
 const {contract}=prepareOriginalInstitution(blueprint,original.version,createPlacementContract);
 assert.deepEqual(contract.dimensions,[24,10,27]);
 assert(hand.sites.every(s=>contract.orientations.includes(s.plot.turns)));
 const entry={canonicalId:hand.canonicalId,sourceVersion:hand.sourceVersion,role:'healer',classes:['city'],biome:'snow',
  placement:contract,prefabDependenciesSha256:hash(hand.officialClosureFiles)};
 const proof=JSON.parse(capture('avalanche-prefab-actual-basis.json',expectedArtifact));
 assert.deepEqual([proof.source.head,proof.source.tree,proof.source.producer,proof.source.blob,proof.source.sha256,proof.visual],
 [frozen.builderHead,frozen.builderTree,original.sourcePath,original.sourceBlob,entry.sourceVersion,hand.visual.sha256]);
 assert.deepEqual(proof.contract,contract);
 assert.deepEqual(proof.closure,hand.officialClosureFiles);
 assert.equal(proof.verifiedTypedInstalledEvidence,expectedHand);
 capture(hand.visual.path,hand.visual.sha256);
 for(const site of hand.sites){
  capture(site.native.file,site.native.sha256);
  capture(site.installed.file,site.installed.sha256);
 }
 return buildUnsignedSourceBoundReview({readArtifact:pin=>files.get(pin),profile:{id:'avalanche-snow-city-exact-v1',verify(){
  return {entry,prefabArtifactSha256:expectedArtifact,prefabVisualArtifactSha256:hand.visual.sha256,
   scopeRows:hand.sites.map(s=>({scope:{...s.scope,classification:'city',biome:'snow',origin:s.plot.origin,turns:s.plot.turns,
    baselineSha256:expectedBoundary,runtimeDependenciesSha256:entry.prefabDependenciesSha256,placementSha256:s.placementSha256,
    pavingSha256:s.pavingSha256,placementAuthority:'ordinary',servicePath:'ordinary'},
    artifacts:{bearing:s.native.sha256,road:s.native.sha256,gameplay:s.installed.sha256,
     settingsSave:s.installed.sha256,offlineRecovery:s.installed.sha256}}))};
 }}});
}
