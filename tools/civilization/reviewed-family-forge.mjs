import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { villagePlacementStageScope,openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { familyForgeCandidates } from '../../src/civilization/original-blacksmith-family-candidates.mjs';
import { verifyRegisteredSmallForgeJob } from './reviewed-registered-small-forge-job.mjs';
const sha=b=>createHash('sha256').update(typeof b==='string'||Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex');
const receiverPaths=['src/civilization/original-blacksmith-workplace.mjs','src/civilization/original-blacksmith-family-candidates.mjs','src/civilization/original-material-workshops.mjs','src/civilization/original-blacksmith-hearth.mjs','src/civilization/ordinary-desert-village.mjs','src/civilization/hearth-materializer.mjs','src/age-of-discovery/commerce-settlement.mjs','src/civilization/placement-stage.mjs','src/civilization/workplace-citizen.mjs','src/persistence.mjs','src/civilization/settlement-materializer.mjs','src/main.mjs','src/physics.mjs','src/voxel.mjs'];
// Exact archived Forge05 receipt previously verified. Only two LF normalization changes and two exact unrelated pet-shop receiver revisions are legal here. All actual prior bytes are mandatory; ordinary fresh paths retain current byte equality.
const reviewedHistoricalForgeClosures=Object.freeze([Object.freeze({id:'r3:blacksmith:desert:small:5',version:'3263d40035ee91c8e215b5307fd0fe978c338680eaa7f7f092fe4dae7fb2cac8',site:'civ:surface-v1:1518278573:2:-1',manifest:'9380630791ec9fd95418637208cf9641db54763a939a7135345918824c49dad5',pair:'ae76641d2e95a18a5a94e4ad833fb7288882c5200e4927af7d79b804954f3ce2',report:'cc7698672f4c75dd7bf3ccf244a46bb0d84c4f013e4e57ebc8dd972201cdd705',lineEndingOnly:Object.freeze(['src/civilization/original-blacksmith-workplace.mjs','src/civilization/original-blacksmith-hearth.mjs']),unrelatedRevision:'pet-receiver-v1'})]);
const exactUnrelatedPetReceiverChanges=Object.freeze({'src/civilization/ordinary-desert-village.mjs':['86ccd678784df11014431f77fe749068ad859518df1d888be8a58c87e9c0ad07','66335547cc76bf8f0944dc505e049d518308cf74194eb1918fa797baaf3a41cf'],'src/civilization/settlement-materializer.mjs':['5d63f2250998be5faf1fe5724c10a27fa5c26ecceb29d7999fe410eaa7af073e','22cdaa85c36118f81fbd1d3cc8aa50a1f2a131e349f82f7f9e70273e2b0eab81']});
export async function verifyFamilyForgeReceiverClosure({row,scope,artifacts:a,manifest,readArtifact,currentFile=p=>readFileSync(new URL('../../'+p,import.meta.url))}){
 const historical=a.historicalReceiverFiles;if(!historical){for(const p of receiverPaths)assert.equal(manifest.assets['./'+p],sha(currentFile(p)),'Changed sealed family forge receiver '+p);return [];}
 const approved=reviewedHistoricalForgeClosures.find(h=>h.id===row.canonicalId&&h.version===row.sourceVersion&&h.site===scope.site&&h.manifest===a.manifest&&h.pair===a.pair&&h.report===a.report);assert(approved,'Unreviewed historical forge closure');
 assert.deepEqual(Object.keys(historical).sort(),[...receiverPaths].sort(),'Incomplete historical forge receiver closure');const pins=[];
 for(const p of receiverPaths){const pin=historical[p];assert.equal(pin,manifest.assets['./'+p]);const old=Buffer.from(await readArtifact(pin)),now=Buffer.from(currentFile(p));assert.equal(sha(old),pin,'Historic forge receiver bytes changed '+p);pins.push(pin);if(old.equals(now))continue;
  if(approved.lineEndingOnly.includes(p)){assert.equal(old.toString().replace(/\r\n/g,'\n'),now.toString().replace(/\r\n/g,'\n'),'Historic forge source behavior changed '+p);continue;}
  assert.deepEqual([pin,sha(now)],approved.unrelatedRevision==='pet-receiver-v1'?exactUnrelatedPetReceiverChanges[p]:undefined,'Unreviewed current forge receiver change '+p);
 }
 return pins;
}
export async function verifyReviewedFamilyForge({entry,prefab,sites,artifacts,readArtifact}) {
  const row=familyForgeCandidates.find(r=>r.canonicalId===entry.canonicalId&&r.sourceVersion===entry.sourceVersion);
  assert(row&&entry.role==='blacksmith'&&entry.biome===row.biome&&sha(entry.placement)===row.placementContractSha256);
  assert.deepEqual(entry.classes,[row.classification]); assert.equal(prefab.subject.role,'blacksmith'); assert.equal(prefab.evidence.authoredRole.artifactSha256,row.sourceVersion);
  assert.equal(sites.length,2);assert.equal(artifacts.length,2);assert.equal(new Set(sites.map(s=>s.scope.seed)).size,2);
  const read=async pin=>{assert.match(pin??'',/^[0-9a-f]{64}$/);const b=Buffer.from(await readArtifact(pin));assert.equal(sha(b),pin);return b},open=async pin=>JSON.parse(await read(pin));
  const pins=[];
  for(const site of sites){const s=site.scope,e=site.evidence,a=artifacts.find(a=>a.site===s.site);assert(a);
    assert.deepEqual([s.classification,s.biome,s.turns,s.placementAuthority,s.servicePath],[row.classification,row.biome,0,'ordinary','ordinary']);
    assert.equal(e.bearing.artifactSha256,a.native);assert.equal(e.road.artifactSha256,a.native);assert.equal(e.gameplay.artifactSha256,a.report);assert.equal(e.settingsSave.artifactSha256,a.report);assert.equal(e.offlineRecovery.artifactSha256,a.report);assert.equal(s.runtimeDependenciesSha256,a.manifest);
    const pair=await open(a.pair),scope=villagePlacementStageScope(pair.placement),stage=openVillagePlacementStage(pair.placement,scope).stage,manifest=await open(a.manifest);
    assert.deepEqual([scope.site,scope.seed,scope.generator,stage.plots[0].origin,sha(pair.placement),sha(pair.paving),sha(stage.before)],[s.site,s.seed,s.generator,s.origin,s.placementSha256,s.pavingSha256,s.baselineSha256]);
    const historicPins=await verifyFamilyForgeReceiverClosure({row,scope,artifacts:a,manifest,readArtifact:read});
    const v=await verifyRegisteredSmallForgeJob({canonicalId:row.canonicalId,sourceVersion:row.sourceVersion,artifacts:a,readArtifact:read});assert.deepEqual(v.scope,scope);assert.equal(v.plot.canonicalId,row.canonicalId);
    pins.push(a.report,a.pair,a.native,a.witness,a.ledger,a.workday,a.coldAudit,a.front,a.anvil,a.coldAnvil,...historicPins);
  }
  assert.equal(new Set(pins).size,pins.length);return pins;
}

