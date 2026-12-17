import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { openOriginalServiceProduction, writeQualifiedOriginalServiceProduction } from '../tools/civilization/write-original-service-production.mjs';

const asset = fileURLToPath(new URL('../assets/civilization/ordinary-desert-production', import.meta.url));
const output = fileURLToPath(new URL('../forbidden-qualification-output', import.meta.url));
const expectedApprovalSha256 = 'c7ecb5d8e4c723b33180bfb8ee83923a84029672a46fbc6d29f61dda9322579e';
const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const builderTree = '37724a4ae58188243c8482dc97f36ba1cdc39b37';

test('qualified owner intake preserves the real 211 approvals on idempotence, missing proof and stale baseline', async () => {
  const { catalog, packet, geometry } = await openOriginalServiceProduction(asset, { builderHead, builderTree });
  const inputBytes = await readFile(asset + '/production-approvals.json.gz');
  const priorPacket = JSON.stringify(packet);
  const sunshale = packet.admissions.find(row => row.canonicalId === 'r2:temple:desert:small:03');
  assert.ok(sunshale);
  const ports = { output, builderHead, builderTree, catalog, packet, geometry, payloads: new Map(), expectedApprovalSha256 };
  const existing = { ...sunshale, biome: 'desert', classes: ['village'] };
  assert.deepEqual(await writeQualifiedOriginalServiceProduction({ ...ports, reviewedEntries: [{ entry: existing }] }),
    { newlyAdmitted: 0, qualifiedVersions: 211, geometryReads: 0 });
  const saffroncup = { canonicalId: 'r1:tavern:desert:medium:001',
    sourceVersion: '7759cee2c1d425e665f34aec72e27c5d4c3bc83a7d6bdab732d96e848b81d2d9', biome: 'desert', classes: ['town'] };
  await assert.rejects(writeQualifiedOriginalServiceProduction({ ...ports,
    reviewedEntries: [{ entry: existing }, { entry: saffroncup }] }), /needs-prefab-receipt/);
  await assert.rejects(writeQualifiedOriginalServiceProduction({ ...ports, expectedApprovalSha256: '1'.repeat(64),
    reviewedEntries: [{ entry: existing }] }), /baseline changed/);
  assert.equal(JSON.stringify(packet),priorPacket);
  assert.deepEqual(await readFile(asset + '/production-approvals.json.gz'), inputBytes);
});
