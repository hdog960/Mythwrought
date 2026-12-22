import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {reviewedBarracksQaPins,verifyReviewedBarracksQa} from './reviewed-barracks-candidate-qa.mjs';
import {buildUnsignedSourceBoundReview} from './unsigned-source-bound-review.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o));
const contractPin='54e99adabcb0f21a03eafae92ac048aac70f9db8c9ad2f566889957eeb68ee3b';
const pins={
 'barracks-structural-successor.original.json':'678c25a5478f09d3cc9aca928446dd7abfc16c994febaf94dcf2f0b17c031813',
 'barracks-structural-successor.report.json':'86a7f02d4814ab347ce807cf00ca9a5875ac4ed63b4a135b2250735ab6ea6e42',
 'barracks-successor-owner-evidence.unsigned.json':'19ebd14c7e6da94280756c075c5548278e20b61820c868a88acf3019e6dca769',
 'barracks-successor-prefab-artifact.unsigned.json':'6a9cc720bfc38b6e9c92049e0fcac2dc8ef5d59ba2ff32bc0da28aa22a8dbd4d',
 'visual-evidence.json':'79b25ea735349d14973902bc851dfdb6c0c333914ac70f54a48cb2d2ebb53604',
 'barracks-actual-full-silhouette.png':'bb3aaefe0503acfd9afea7f6c2e4aa5f0d8eaf3f65a08eba198dc7caaddb424b',
};
for(const a of reviewedBarracksQaPins){
 const prefix='barracks-'+a.label+'-successor-native';
 Object.assign(pins,{[prefix+'.json']:a.native,[prefix+'.json.r3-barracks-temperate-small-1.module.json']:a.pair,
 [prefix+'-guard.json']:a.work,[a.label+'-installed.json']:a.installed});
}
export async function prepareBarracksReviewDirectory(directory,{read=readFile}={}){
 const byPin=new Map();
 for(const [path,pin] of Object.entries(pins)){
  const b=await read(resolve(directory,path));assert.equal(sha(b),pin,'Exact pinned evidence differs: '+path);
  byPin.set(pin,b);
 }
 const json=path=>JSON.parse(byPin.get(pins[path]));
 const artifact=json('barracks-successor-prefab-artifact.unsigned.json');
 const photo=json('visual-evidence.json');
 const doorway=await read(resolve(directory,'oakwick-doorway-context.png'));
 const {entry:raw}=json('barracks-successor-owner-evidence.unsigned.json');
 const gatesEntry={...raw,prefabDependenciesSha256:hash(artifact.closure)};
 const {gates,subject}=artifact;
 assert.equal(hash(gatesEntry.placement),contractPin);
 assert.deepEqual([subject.canonicalId,subject.sourceVersion,subject.role,subject.placementContractSha256,subject.prefabDependenciesSha256],
 [gatesEntry.canonicalId,gatesEntry.sourceVersion,gatesEntry.role,contractPin,gatesEntry.prefabDependenciesSha256]);
 assert.deepEqual([photo.pngSha256,gates.visual.facadeSha256,photo.rawCaptureReadyForVisualReview,gates.visual.ownerIndependentlyReviewed],
  [pins['barracks-actual-full-silhouette.png'],pins['barracks-actual-full-silhouette.png'],true,false]);
 assert.equal(photo.priorProofSha256,reviewedBarracksQaPins[0].installed);
 assert.equal(photo.frame.keys.length,14);
 assert(photo.frame.keys.every(k=>photo.actualDrawByOwner[k]?.keys.includes(k)));
 assert.equal(sha(doorway),json('oakwick-installed.json').frontSha256);
 assert.equal(sha(doorway),gates.entrance.frontContextSha256);
 const profile={id:'temperate-barracks-corrected-exact-v1',barracksNativeEntry:true,verify(readArtifact){
  const exact=verifyReviewedBarracksQa({entry:gatesEntry,readArtifact});
  assert.deepEqual(gates.authoredRole.actualInstalledDuty,exact.sites.map(s=>s.artifactPins.installed));
  return {entry:gatesEntry,prefabArtifactSha256:pins['barracks-successor-prefab-artifact.unsigned.json'],
   scopeRows:exact.sites.map(a=>({scope:{...a.scope,biome:'temperate',classification:'village',origin:a.plot.origin,
     turns:a.plot.turns,baselineSha256:a.baselineSha256,runtimeDependenciesSha256:a.runtimeDependenciesSha256,
     placementSha256:a.placementSha256,pavingSha256:a.pavingSha256,placementAuthority:'source-bound-native',servicePath:'ordinary'},
    artifacts:{bearing:a.artifactPins.native,road:a.artifactPins.native,gameplay:a.artifactPins.installed,
      settingsSave:a.artifactPins.installed,offlineRecovery:a.artifactPins.installed}}))};
 }};
 return buildUnsignedSourceBoundReview({profile,readArtifact:pin=>byPin.get(pin)});
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [profile,directory,builder,...extra]=process.argv.slice(2);
 assert(['temperate-barracks-corrected-exact-v1','snow-forge-exact-successor-v1','avalanche-snow-city-exact-v1'].includes(profile)&&directory&&!extra.length&&(profile==='temperate-barracks-corrected-exact-v1'||builder),
   'Usage: node tools/civilization/prepare-source-bound-owner-review.mjs PROFILE EVIDENCE_DIR [FROZEN_BUILDER_DIR]');
 const prepare=profile==='temperate-barracks-corrected-exact-v1'?prepareBarracksReviewDirectory:profile==='avalanche-snow-city-exact-v1'?(await import('./prepare-source-bound-avalanche-profile.mjs')).prepareAvalancheReviewDirectory:(await import('./prepare-source-bound-snow-forge-profile.mjs')).prepareSnowForgeReviewDirectory;
 console.log(JSON.stringify(await prepare(directory,{builder}),null,2));
}
