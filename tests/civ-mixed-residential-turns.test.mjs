import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewedResidentialCapacity} from '../tools/civilization/reviewed-residential-capacity.mjs';
import {prepareResidentialReceiving} from '../tools/civilization/residential-receiving-input.mjs';
import {createHash} from 'node:crypto';
const root=new URL('../docs/developer-checkpoints/evidence/2026-12-23/ironfern-catalog-287/review/',import.meta.url);
const read=h=>readFileSync(new URL('artifacts/'+h,root)),json=p=>JSON.parse(readFileSync(new URL(p,root))),entry=json('entry.unsigned.json'),prefab=json('prefab.unsigned.json'),sites=[json('site1.unsigned.json'),json('site2.unsigned.json')],sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const authored=JSON.parse(read(prefab.evidence.structure.artifactSha256)),native=JSON.parse(read(authored.archivedPhysicalSha256)),row=native.results[0],blueprint=JSON.parse(read(entry.sourceVersion));
test('two actually installed different orientations retain exact two-bed capacity and refuse extra untested orientations',async()=>{
  assert.deepEqual(entry.placement.orientations,[0,3]);
  assert.deepEqual(sites.map(s=>s.scope.turns),[0,3]);
  assert.equal(await reviewedResidentialCapacity({entry,prefab,sites,readArtifact:read}),2);
  const extra=structuredClone(entry);extra.placement.orientations=[0,1,3];
  await assert.rejects(()=>reviewedResidentialCapacity({entry:extra,prefab,sites,readArtifact:read}));
});
test('receiving refuses a missing or source-mismatched native turn certificate',async()=>{
  const prepare=result=>prepareResidentialReceiving({blueprint,result,fixtureSha256:sha(row.fixtureOverrides),contractSha256:sha(row.placement),orientations:[0,3]});
  const missing=structuredClone(row);missing.residentialTurns=missing.residentialTurns.filter(r=>r.turns!==3);
  await assert.rejects(()=>prepare(missing),/uncertified residential turn/);
  const wrong=structuredClone(row);wrong.residentialTurns.find(r=>r.turns===3).sourceVersion='0'.repeat(64);
  await assert.rejects(()=>prepare(wrong),/uncertified residential turn/);
});
