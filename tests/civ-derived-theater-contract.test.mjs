// Source and Builder planner checks only. No settlement, role or installation credit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openPendingPrestigeSources } from '../tools/civilization/pending-prestige-source.mjs';
import { openPendingTheater, theaterInputs } from '../tools/civilization/paired-theater-frontage.mjs';

const builder = process.env.BUILDER && resolve(process.env.BUILDER);
const root = fileURLToPath(new URL('../', import.meta.url));
const assets = new URL('../assets/civilization/', import.meta.url);
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const id = 'r2:theater:enchanted-forest:small:02';
const version = 'c7ca3f6112f5b2f90caf18ad5d193e66c80917b721e94c1f0d44de4cb5a03875';
const smaller = 'r2:theater:enchanted-forest:medium:01';
const nativePin = '3a7c8e6af2c897b385bde333c0841a86b3dbe165aba122cc049e8381a91690b7';
const staleRoadPin = '3803192861ef8739261e217a8bac30ac263c6cd9bf80e1b35ee16cb166dc6f48';

test('Mothlight native, pending source and road receiver agree before any lot', { skip: !builder }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'theater-contract-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const output = join(dir, 'native.json');
  execFileSync(process.execPath, ['tools/civilization/qualify-trade-building-family.mjs', builder,
    output, '0', '2', '--workday=theater', '--derived', '--sources=' + [id, smaller].join(',')], { cwd: root });
  const { results } = JSON.parse(await readFile(output));
  assert.equal(results.length, 2);
  const row = results.find(r => r.canonicalId === id);
  assert.deepEqual([row.canonicalId, row.sourceVersion, row.state], [id, version, 'native-compatible'], row.reason);
  const native = row.structuralBasis.placement;
  assert.equal(hash(native), nativePin);
  assert.equal(native.foundations.length, 938);
  assert.equal(native.maxFoundationCells, 3000);

  const stock = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
    fetcher: async url => new Response(await readFile(new URL(new URL(url).pathname.slice(1), assets))) });
  const { report } = await (await openPendingPrestigeSources(builder, stock)).inspect(id);
  assert.equal(report.state, 'pending-source-derived', report.reason);
  const { source } = report.initialRequest;
  assert.equal(source.placementContractSha256, nativePin);
  const handle = await openPendingTheater(builder, source);
  const { placement, placements, planBuildingPlacement } = theaterInputs(handle, source,
    { classification: 'village', biome: 'enchanted-forest' });
  assert.deepEqual(placement, native);
  assert.deepEqual(placements.map(p => p.orientations[0]), [0, 1, 2, 3]);
  for (const p of placements) {
    assert.deepEqual(p, { ...native, orientations: p.orientations });
    assert.equal(hash(p), source.turnContracts[p.orientations[0]].placementContractSha256);
  }

  await t.test('the native recipe retains the smaller 725-contact road contract', () => {
    // Compare the structural basis only. A later renderer refusal is not a native pass.
    const control = results.find(r => r.canonicalId === smaller).structuralBasis.placement;
    assert.equal(control.foundations.length, 725);
    assert.equal(control.maxFoundationCells, 2900);
    assert.equal(hash(control), 'dffc30800730e6aa7634c58391b9bc299ad2fa51ce98f1a6bbee5a2478772fe1');
  });

  await t.test('the old larger digest and a mixed turn list cannot be reused', async () => {
    const fixed = { canonicalId: id, sourceVersion: version, placementContractSha256: nativePin };
    assert.equal((await openPendingTheater(builder, fixed)).turns, 0);
    assert.equal(hash({ ...native, maxFoundationCells: 3752 }), staleRoadPin);
    await assert.rejects(openPendingTheater(builder, { ...fixed, placementContractSha256: staleRoadPin }),
      error => error.code === 'ERR_ASSERTION' && error.actual === nativePin && error.expected === staleRoadPin);
    const changed = structuredClone(source);
    changed.turnContracts[1].placementContractSha256 = hash({ ...placements[1], maxFoundationCells: 3752 });
    await assert.rejects(openPendingTheater(builder, changed), /changed theater orientation basis/);
  });

  await t.test('stock planner accepts 3000 fills, refuses 3001 and retains the depth guard', () => {
    // A controlled footing only. 938 gaps of depth three plus 186 extra cells total 3000.
    function plan(extra, firstDepth = 4) {
      const depths = new Map(placement.foundations.map(([x, z], i) =>
        [[x, z].join(','), i === 0 ? firstDepth : i < extra ? 4 : 3]));
      return planBuildingPlacement(placement, { origin: [0, 10, 0], turns: 0 }, {
        surfaceAt: (x, z) => ({ kind: 'enchanted', bearing: true, topY: 9 - depths.get([x, z].join(',')) }),
        isClear: () => true, canUseEntrance: () => true, canConnectRoad: () => true,
      });
    }
    const atLimit = plan(186);
    assert.equal(atLimit.ok, true, atLimit.reason);
    assert.equal(atLimit.foundationCells, 3000);
    assert.deepEqual(plan(187), { ok: false, reason: 'foundation-budget' });
    assert.deepEqual(plan(184, 5), { ok: false, reason: 'foundation-depth' });
  });
});
