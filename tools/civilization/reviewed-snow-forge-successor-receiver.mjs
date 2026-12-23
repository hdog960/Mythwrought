import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { consecutiveVillageRoadStages,openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { isOriginalModuleBlueprint,originalModuleStaticPlacements } from '../../src/civilization/settlement-materializer.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=/^[0-9a-f]{64}$/;
export const reviewedSnowForgeSource=Object.freeze({
 canonicalId:'r3:blacksmith:snow:medium:1',
 predecessor:'220e3a9cf9aec90da9840f0988a83270b1823575fe96de3966ee9aa872d2c596',
 sourceVersion:'9daad8acf4a225bfece6e3c2156ca67f750f0b1cf8e6974fa649fa48f5c7329b',
 repairProof:'3e06c4beefb0383f9b85c0cfa663cfc5ff25a4e0e25556d957561a5a6a49013b',
 builderHead:'adcdef7351e4c18a0129c50624cad4f7889e828b',builderTree:'37724a4ae58188243c8482dc97f36ba1cdc39b37',
});
const nativePins=[
 'e2acac35334e706b454991b4feac83efddf7456e69f20fd282aa22100d585e38',
 '5a5ad26fcb30eb534cfa5afedf5c6e944d469bf15a2aaaf3dfdba2418f51ea27',
];
const read=(readArtifact,digest)=>{
 assert.match(digest,pin);const b=readArtifact(digest);assert(Buffer.isBuffer(b));assert.equal(sha(b),digest);return JSON.parse(b);
};

export async function bindReviewedSnowForgeSource({readArtifact,existing,builder}){
 const source=reviewedSnowForgeSource;
 assert.deepEqual([existing?.canonicalId,existing?.category,existing?.biome,existing?.size,existing?.settlements],
   [source.canonicalId,'blacksmith','snow','medium',[]]);
 assert.equal(existing.sourceVersion??null,null);assert.equal(existing.placement??null,null);
 const frozen=await openPinnedBuilderSources(builder);
 assert.deepEqual([frozen.builderHead,frozen.builderTree,frozen.sources.get(source.canonicalId)?.version],[source.builderHead,source.builderTree,source.predecessor]);
 const {createPlacementContract}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
 const original=read(readArtifact,source.sourceVersion),repair=read(readArtifact,source.repairProof);
 assert.deepEqual([original.id,original.biome,repair.id,repair.original,repair.version,repair.builderHead,repair.builderTree],
   [source.canonicalId,'snow',source.canonicalId,source.predecessor,source.sourceVersion,source.builderHead,source.builderTree]);
 assert(isOriginalModuleBlueprint(original));
 const contract=createPlacementContract(originalModulePlacement(original,source.sourceVersion,'snow'));
 const geometry=originalModuleStaticPlacements(original,source.sourceVersion);
 assert.equal(geometry.length,repair.nextCount);
 for(const np of nativePins){const r=read(readArtifact,np);assert.deepEqual(r.contract,contract);}
 return {source,original,placement:contract,geometry,classes:['city'],state:'source-bound-only',authority:false};
}

/** Review-only handback. Expected installed pins must come from the independent installed
 * witness. No native-only result, report path or undigested caller object qualifies. */
export function verifyReviewedSnowForgeWorker({ entry, sites, readArtifact, proofs }){
 assert.equal(proofs?.length,2,'both installed witness pins required');
 assert.equal(new Set(proofs.map(p=>p.installed)).size,2);
 const exact=reviewedSnowForgeSource;
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.classes,entry.role],[exact.canonicalId,exact.sourceVersion,'snow',['city'],'blacksmith']);
 assert.equal(sites.length,2);
 const checks=nativePins.map((np,i)=>{
   const n=read(readArtifact,np),r=read(readArtifact,proofs[i]?.installed),a=n.accepted;
   assert.deepEqual([r.scope,r.pin,r.plot?.sourceVersion,r.plot?.canonicalId,r.ok,r.errors,r.installedCandidateQA,r.naturallyDiscovered,r.approval],
     [n.scope,np,exact.sourceVersion,exact.canonicalId,true,[],true,false,false]);
   assert.deepEqual(r.plot,{canonicalId:exact.canonicalId,sourceVersion:exact.sourceVersion,origin:a.origin,turns:a.turns});
   assert.deepEqual([r.placementSha256,r.pavingSha256],[a.placementSha256,a.pavingSha256]);
   assert(consecutiveVillageRoadStages(a.placement,a.paving,n.scope));assert.deepEqual([sha(a.placement),sha(a.paving)],[a.placementSha256,a.pavingSha256]);
   const q=openVillagePlacementStage(a.paving,n.scope).stage;
   const owners=Object.fromEntries(Object.entries(q.staged).map(([k,v])=>[k,sha(JSON.stringify(v))]));
   assert.deepEqual(r.held.owners,owners);assert.deepEqual(r.saved,r.held);assert.deepEqual(r.cold,r.saved);
   assert.deepEqual(r.saved.receipts,{placementSha256:a.placementSha256,pavedStageSha256:a.pavingSha256,plots:[r.plot]});
   assert.equal(r.originClosed,'ECONNREFUSED');
   if(r.linkedWarmReportSha256){
     assert.equal(r.linkedWarmReportSha256,proofs[i].warm);
     const warm=read(readArtifact,proofs[i].warm);
     assert.deepEqual([warm.pin,warm.scope,warm.manifest,warm.version,warm.plot,warm.held,warm.walks,warm.errors],
       [r.pin,r.scope,r.manifest,r.version,r.plot,r.held,r.walks,[]]);
     assert(warm.workerAtAnvil.actor.grounded&&warm.workerAtAnvil.intent==='work-at-anvil'&&r.noWarmWalkReplay&&r.noNativeRestore);
     assert.deepEqual(r.custody.launches.map(q=>q.label),['warm','cold']);
     assert(r.custody.launches.every(q=>q.startedMs<q.closedMs&&q.documentResponses.some(d=>d.status===200&&d.fromServiceWorker===true&&d.url===r.custody.origin+'/?alpha-preview')));
   }
   assert.deepEqual(r.coldBytesVerified,{owners:true,commerce:true,workday:true});
   assert(r.steps.some(s=>s.phase==='Settings Save verified'));
   assert(r.workday.length>0);
   assert(r.walks.length>0&&r.walks.every(w=>w.completed.length>0&&w.completed.every(c=>c.reached.onGround&&c.reached.seed===n.scope.seed)));
   assert(r.workerAtAnvil.actor.grounded&&r.workerAtAnvil.completedCycles>=1&&r.workerAtAnvil.intent==='work-at-anvil');
   assert.deepEqual([r.workerAtAnvil.id,r.coldWorker.id,r.coldWorker.restored],[n.scope.site+':blacksmith',n.scope.site+':blacksmith',true]);
   assert(r.trade.craft.some(q=>q.merchantId===exact.canonicalId&&q.itemId==='artifice:material:flint-flake'&&q.recipeId==='artifice:recipe:flint-flake'));
   assert(r.trade.buy===120&&r.trade.sell>0&&r.trade.sell<r.trade.buy);assert.match(r.trade.ledgerSha,pin);
   assert.deepEqual(r.trade.rows.map(({merchantId,itemId,side,quantity,totalUnits})=>[merchantId,itemId,side,quantity,totalUnits]),
      ['buy','sell'].map(side=>[exact.canonicalId,'artifice:material:flint-flake',side,1,r.trade[side]]));
   const s=sites.find(q=>q.scope.site===n.scope.site);
   assert(s);
   assert.deepEqual([s.scope.seed,s.scope.generator,s.scope.classification,s.scope.biome,s.scope.origin,s.scope.turns,s.scope.placementAuthority,s.scope.servicePath,s.scope.placementSha256,s.scope.pavingSha256,s.scope.runtimeDependenciesSha256],
    [n.scope.seed,n.scope.generator,'city','snow',a.origin,0,'ordinary','ordinary',a.placementSha256,a.pavingSha256,r.manifest]);
   assert.deepEqual([s.evidence.bearing.artifactSha256,s.evidence.road.artifactSha256,s.evidence.gameplay.artifactSha256,s.evidence.settingsSave.artifactSha256,s.evidence.offlineRecovery.artifactSha256],
    [np,np,proofs[i].installed,proofs[i].installed,proofs[i].installed]);
   assert.deepEqual(entry.placement,n.contract);
   return {seed:n.scope.seed,manifest:r.manifest,version:r.version,installed:proofs[i].installed};
 });
 assert.notEqual(checks[0].seed,checks[1].seed);
 assert.deepEqual([checks[0].manifest,checks[0].version],[checks[1].manifest,checks[1].version]);
 return checks.map(q=>q.installed);
}
