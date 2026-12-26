import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { villagePlacementStageScope,openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { familyForgeCandidates } from '../../src/civilization/original-blacksmith-family-candidates.mjs';
import { verifyRegisteredSmallForgeJob } from './reviewed-registered-small-forge-job.mjs';
const sha=b=>createHash('sha256').update(typeof b==='string'||Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex');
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
    for(const p of ['src/civilization/original-blacksmith-workplace.mjs','src/civilization/original-blacksmith-family-candidates.mjs','src/civilization/original-material-workshops.mjs','src/civilization/original-blacksmith-hearth.mjs','src/civilization/ordinary-desert-village.mjs','src/civilization/hearth-materializer.mjs','src/age-of-discovery/commerce-settlement.mjs','src/civilization/placement-stage.mjs','src/civilization/workplace-citizen.mjs','src/persistence.mjs','src/civilization/settlement-materializer.mjs','src/main.mjs','src/physics.mjs','src/voxel.mjs'])assert.equal(manifest.assets['./'+p],sha(readFileSync(new URL('../../'+p,import.meta.url))),'Changed sealed family forge receiver '+p);
    const v=await verifyRegisteredSmallForgeJob({canonicalId:row.canonicalId,sourceVersion:row.sourceVersion,artifacts:a,readArtifact:read});assert.deepEqual(v.scope,scope);assert.equal(v.plot.canonicalId,row.canonicalId);
    pins.push(a.report,a.pair,a.native,a.witness,a.ledger,a.workday,a.coldAudit,a.front,a.anvil,a.coldAnvil);
  }
  assert.equal(new Set(pins).size,pins.length);return pins;
}

