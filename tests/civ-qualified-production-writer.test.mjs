import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { writeQualifiedOriginalServiceProduction } from '../tools/civilization/write-original-service-production.mjs';

// Exact production approval bytes from v1376, 86d12439f15dead4285843224d3f2cdda6e9aab2.
const fixture = new URL('./fixtures/civilization/production-approvals-v1376.json.gz', import.meta.url);
const expectedApprovalSha256 = '91538ba7b51be6ebdff77bb8524707cc3ce41ca63f621054e2e55e980663d1cd';
const staleApprovalSha256 = '50635137195a112cdc49d1d7c3d0c85dd4d5b05fcd0554c1627258285413c7d7';

test('qualified owner intake preserves the v1376 approvals on idempotence, missing proof and stale baseline', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'civ-qualified-writer-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const output = join(directory, 'qualification-output');
  const inputBytes = await readFile(fixture);
  const priorPacket = gunzipSync(inputBytes).toString('utf8');
  const packet = JSON.parse(priorPacket);
  assert.equal(packet.admissions.length, 213);
  assert.equal(JSON.stringify(packet), priorPacket);
  const sunshale = packet.admissions.find(row => row.canonicalId === 'r2:temple:desert:small:03');
  assert.ok(sunshale);

  const ports = { output, packet, expectedApprovalSha256 };
  const existing = { ...sunshale, biome: 'desert', classes: ['village'] };
  const idempotent = { ...ports, reviewedEntries: [{ entry: existing }] };
  async function assertPreserved() {
    assert.equal(JSON.stringify(packet), priorPacket);
    await assert.rejects(access(output), { code: 'ENOENT' });
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    assert.deepEqual(await writeQualifiedOriginalServiceProduction(idempotent),
      { newlyAdmitted: 0, qualifiedVersions: 213, geometryReads: 0 });
    await assertPreserved();
  }

  const timed=await writeQualifiedOriginalServiceProduction({...idempotent,reportVerification:true});
  assert.deepEqual(timed.verification.roleEvidence,[]);
  assert.deepEqual(timed.verification.counts,{writerSourceBinds:0,verifiedRoleEntries:0});
  assert(Number.isSafeInteger(timed.verification.timings.totalMs));
  await assertPreserved();
  await assert.rejects(writeQualifiedOriginalServiceProduction({...ports,reportVerification:true,
    expectedApprovalSha256:staleApprovalSha256,reviewedEntries:[{entry:existing,expectedRoleEvidencePins:['a'.repeat(64)]}]}),
    /Production baseline changed before owner intake/);
  await assertPreserved();

  const frostmug = { canonicalId: 'r1:tavern:snow:small:001',
    sourceVersion: 'b8c5ce3276c99413493356438de6e5253a12f94e4fec4a924802919c099f4224', biome: 'snow', classes: ['village'] };
  assert.ok(!packet.admissions.some(row => row.canonicalId === frostmug.canonicalId));
  await assert.rejects(writeQualifiedOriginalServiceProduction({ ...ports,
    reviewedEntries: [{ entry: existing }, { entry: frostmug }] }), /needs-prefab-receipt/);
  await assert.rejects(writeQualifiedOriginalServiceProduction({...ports,reportVerification:true,
    reviewedEntries:[{entry:{...frostmug,staffedJobEvidenceSha256:['a'.repeat(64)]},expectedRoleEvidencePins:['a'.repeat(64)]}]}),
    /needs-prefab-receipt/);
  await assertPreserved();

  await assert.rejects(writeQualifiedOriginalServiceProduction({ ...idempotent, expectedApprovalSha256: staleApprovalSha256 }),
    /Production baseline changed before owner intake/);
  await assertPreserved();
  await assert.rejects(writeQualifiedOriginalServiceProduction({ ...idempotent, expectedApprovalSha256: undefined }),
    /Production baseline changed before owner intake/);
  await assertPreserved();
  assert.deepEqual(await readFile(fixture), inputBytes);
});
