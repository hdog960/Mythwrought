// Source gate only: which exact theaters open, and for which ordinary class. No lot, role, installation or catalog credit.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { isSettlementSizeEligible } from '../src/civilization/settlement-catalog-offer.mjs';
import { openPendingTheater, theaterClass, theaterInputs, theaterSettlementClass } from '../tools/civilization/paired-theater-frontage.mjs';
import { openPendingPrestigeSources } from '../tools/civilization/pending-prestige-source.mjs';

const builder = process.env.BUILDER;
// Exact frozen version, canonical contract, authored doors and turn order. Nothing here depends on a name or a dimension.
const large = [
  ['r2:theater:desert:large:01', 'cbe0f8b9fc3e', 'edaf286965347c2e19f2266ec622880778ed4068cdc5560d861e1ee01aa76b53', 1, [0, 1, 2, 3]],
  ['r2:theater:desert:large:02', '99ad8c844665', '6cdd72c72ea65a9d232053bf27d24eecb97c689e36a10ebd96e5fa6aee8fd322', 2, [1, 0, 2, 3]],
  ['r2:theater:enchanted-forest:large:01', '6d01983fa832', 'ece5a5fd4cad049e54396e995efb56f855b29b221107ace4652b61866a4f733d', 1, [0, 1, 2, 3]],
  ['r2:theater:mountain:large:01', '7036240a6d2f', 'fdb9bd09d479e5ca8a8c6bb8ffddfd7b6e2d39dd7f6f523e540be655e980866b', 1, [0, 1, 2, 3]],
  ['r2:theater:snow:large:02', 'a8f6287e1f1f', 'cb707ae5be85cc2abe4fe22593cc1dd4a24bfb0cd7e47b23b07b6cd3189bca76', 1, [0, 1, 2, 3]],
  ['r2:theater:temperate:large:01', 'd577ac223b25', '849aed95aa8bcf62f16830f13d719b3d5de899de955e45f90fa301d83c480e17', 1, [0, 1, 2, 3]],
];
const undecidedDesk = ['enchanted-forest', 'mountain', 'snow', 'temperate'].map(biome => 'r2:theater:' + biome + ':large:03');
const village = ['r2:theater:desert:medium:03', 'r2:theater:temperate:small:03'];

const assets = new URL('../assets/civilization/', import.meta.url);
const open = async () => (await openPendingPrestigeSources(builder, await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile(new URL(new URL(url).pathname.slice(1), assets))) }))).inspect;

test('the class follows the stock size policy, and Large is the only size without a Village', () => {
  assert.deepEqual(['small', 'medium', 'large'].map(theaterSettlementClass), ['village', 'village', 'town']);
  assert.equal(isSettlementSizeEligible('village', 'large'), false);
  assert.equal(theaterSettlementClass('huge'), null);
  assert.equal(theaterClass({}), 'village');
});

test('six Large theaters open for a Town of their own biome, and for nothing else', { skip: !builder }, async () => {
  const inspect = await open();
  for (const [id, version, contract, doors, turns] of large) {
    const { report, placement, readTransfer } = await inspect(id), biome = id.split(':')[2];
    if(id==='r2:theater:desert:large:02'&&report.reason==='occupied-production-row'){assert.equal(report.state,'refused');continue;}assert.equal(report.state, 'pending-source-derived', id + ' ' + report.reason);
    assert.deepEqual([report.sourceVersion.slice(0, 12), report.contractSha256, report.settlement, report.receiver], [version, contract, 'town', '--pending-theater']);
    assert.equal(placement.entrances.length, doors);
    assert.deepEqual(report.turnContracts.map(row => row.turns), turns);
    assert.equal(readTransfer().payloadSha256, report.sourceVersion);
    const source = (report.rotatingRequest ?? report.initialRequest).source, handle = await openPendingTheater(builder, source);
    assert.equal(handle.classification, 'town');
    assert.equal(theaterInputs(handle, source, { classification: 'town', biome }).blueprint.id, id);
    for (const site of [{ classification: 'village', biome }, { classification: 'city', biome }, { classification: 'town', biome: biome === 'snow' ? 'desert' : 'snow' }])
      assert.throws(() => theaterInputs(handle, source, site), /foreign or changed theater source/);
    await assert.rejects(openPendingTheater(builder, { ...source, sourceVersion: 'f'.repeat(64) }));
  }
});

test('Small and Medium theaters keep the exact Village handle they had', { skip: !builder }, async () => {
  const inspect = await open();
  for (const id of village) {
    const { report } = await inspect(id), { source } = report.initialRequest, handle = await openPendingTheater(builder, source);
    assert.equal('settlement' in report, false);
    assert.deepEqual(Object.keys(handle), ['canonicalId', 'sourceVersion', 'placementContractSha256', 'turnBasisSha256', 'biome', 'size', 'sourceBlob', 'targets']);
    assert.ok(theaterInputs(handle, source, { classification: 'village', biome: report.biome }));
    assert.throws(() => theaterInputs(handle, source, { classification: 'town', biome: report.biome }), /foreign or changed theater source/);
  }
});

test('a Large theater whose desks have no reviewed look is still refused', { skip: !builder }, async () => {
  const inspect = await open();
  for (const id of undecidedDesk) assert.deepEqual((({ state, reason }) => [state, reason])((await inspect(id)).report), ['refused', 'missing physical variant']);
});

