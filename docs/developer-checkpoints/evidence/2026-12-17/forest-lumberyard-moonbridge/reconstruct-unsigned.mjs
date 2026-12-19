import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const root = resolve(process.argv[2] ?? '.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { openVillagePlacementStage: open, encodeVillagePlacementStage: encode,
  consecutiveVillageRoadStages: consecutive } =
  await import(pathToFileURL(resolve(root, 'src/civilization/placement-stage.mjs')));
const evidence = 'docs/developer-checkpoints/evidence/';
const paths = [
  '2026-12-13/v932-business-original-forest-lumberyard-27206_-2_9-stage.json.gz',
  '2026-12-15/business-forest-lumberyard-paving.stage.json.gz',
];
const [p, r] = await Promise.all(paths.map(async path =>
  gunzipSync(await readFile(resolve(root, evidence, path))).toString()));
assert.deepEqual([sha(p), sha(r)], [
  'cae67995b60b55704f86aa63d12b3e066825ab947405df5b7454177219f34760',
  '1e3bbac68cae0dd753587c999bed9395a0d15570ca85b40e88eb8d52e396642d',
]);
const legacy = { seed: 27206, site: 'civ:surface-v1:27206:-2:9',
  generator: 'mythwrought-world-ascension-v55' };
assert.ok(consecutive(p, r, legacy));
const { stage: placed } = open(p, legacy);
const { stage: paved } = open(r, legacy);
const scope = { ...legacy, generator: 'mythwrought-world-ascension-v120' };
const raw = JSON.stringify({ kind: 'mythwrought-generation-profile', version: 1,
  generator: scope.generator, seed: scope.seed });
const profileRecord = JSON.stringify({ version: 1, checksum: '1a616633', raw });
const profile = [profileRecord, profileRecord];
const before = { ...placed.before, profile };
const staged = { ...placed.staged, profile };
assert.equal(sha(JSON.stringify(before)), '2b5c783bfd8fd2c58ac2b93d9dc64b1a7d4944bd34b20db749649f4055c40b84');
const placement = encode({ ...scope, plans: placed.plots, before, staged });
const paving = encode({ ...scope, plans: paved.plots, before: staged,
  staged: { ...paved.staged, profile }, road: paved.road });
assert.ok(consecutive(placement, paving, scope));
assert.deepEqual([sha(placement), sha(paving)], [
  '3138110baaeb219acf0b2976a66af76ff6e0b3e2f8ee09c1cddef01e0265056c',
  'b73aea6c367a371e08d5fe7c0206ed833b0277465226e72205b80aa54a406026',
]);
const packet = JSON.stringify({ placement, paving }) + '\n';
assert.equal(sha(packet), '9866178a1fe7bbc1c75e96ce71c1f8f1e040a4e5159dbdcb6dca889c0ee903f1');
process.stdout.write(packet);
