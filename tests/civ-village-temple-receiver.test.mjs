// Self-service Village temples. Source and gate checks only: no site, installed play or approval.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { divinity } from '../src/age-of-divinity/covenants.mjs';
import { stockTempleDiscoveryKeys } from '../src/age-of-integration/private-temple-discovery.mjs';
import { requireNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { desertTempleServices, openVillageTemple, villageTempleForPlot, villageTempleServices } from '../src/civilization/settlement-temple.mjs';
import { stockTempleAltarVariant } from '../src/civilization/trade-materializer.mjs';
import { hasSinglePublicEntrance, hasSingleTheaterEntrance } from '../tools/civilization/derived-trade-contract.mjs';
import { openPendingTheater, theaterInputs } from '../tools/civilization/paired-theater-frontage.mjs';
import { openPendingPrestigeSources } from '../tools/civilization/pending-prestige-source.mjs';
import { openPinnedBuilderSources } from '../tools/civilization/pinned-builder-sources.mjs';
import { verifyVillageTempleSource, villageTempleRole } from '../tools/civilization/reviewed-village-temple.mjs';
import { writeOriginalServiceProduction } from '../tools/civilization/write-original-service-production.mjs';

const builder = process.env.BUILDER, hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const openProduction = () => openOrdinaryDesertProduction({ assets: new URL('http://localhost/'), fetcher: async url =>
  new Response(await readFile(new URL('../assets/civilization/' + new URL(url).pathname.slice(1), import.meta.url))) });

test('every registered altar has its own exact source, saved key and stock covenant', () => {
  const all = [...desertTempleServices, ...villageTempleServices]; assert.equal(villageTempleServices.length,3); assert(!villageTempleServices.some(r=>r.canonicalId==="r2:temple:mountain:medium:02"));
  for (const read of [row => row.canonicalId, row => row.landmark.id, row => row.temple.claim, row => row.temple.discoveryKey])
    assert.equal(new Set(all.map(read)).size, all.length);
  assert.equal(new Set(stockTempleDiscoveryKeys).size, stockTempleDiscoveryKeys.length);
  for (const row of villageTempleServices) {
    requireNewAlphaBuilding(row);
    assert(stockTempleDiscoveryKeys.includes(row.temple.discoveryKey) && divinity.religions.some(({ id }) => id === row.temple.covenant));
    assert.match(villageTempleRole(row), /^self-service (?!The )[A-Z][A-Za-z ]+ sanctuary$/);
    assert.equal(villageTempleForPlot({ ...row, turns: 3 }), row);
    assert.equal(villageTempleForPlot({ ...row, sourceVersion: 'f'.repeat(64) }), undefined);
  }
});

test('an altar look comes only from the stock list and never from a theater', () => {
  const altar = { material: 'pack5:093', kind: 'fixture', role: 'ceremonial-stone-altar' };
  assert.equal(stockTempleAltarVariant({ category: 'temple' }, altar), 'runesworn-stone-altar');
  assert.equal(stockTempleAltarVariant({ category: 'temple' }, { ...altar, role: 'winter-sanctuary-altar' }), undefined);
  assert.equal(stockTempleAltarVariant({ category: 'theater' }, altar), undefined);
  const door = { category: 'temple', openings: [{ type: 'entrance', doorSymbol: 'pack2:020', x: 1, y: 2, z: 0, clearHeightCells: 3 }] };
  assert.deepEqual([hasSinglePublicEntrance(door), hasSingleTheaterEntrance(door), hasSinglePublicEntrance({ ...door, category: 'bakery' })], [true, false, false]);
});

test('the owner writer refuses a registered temple without its typed two-world visits', async () => {
  for (const row of villageTempleServices)
    await assert.rejects(writeOriginalServiceProduction({ entries: [{ canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, role: villageTempleRole(row), classes: ['village'] }] }),
      /typed two-world self-service altar/);
});

test('the altar never opens without a current world', async () => {
  const world = {}, closed = { getWorld: () => world, isCurrent: () => false };
  assert.equal(await openVillageTemple(closed, {}, { get: () => assert.fail('A closed world must not read the catalog') }), null);
});

test('the shared entrance receiver binds the three owner-approved exact temples and retains specific closed-source gaps', { skip: !builder }, async () => {
  const frozen = await openPinnedBuilderSources(builder), production=await openProduction(), sources = await openPendingPrestigeSources(builder, production);
  for (const row of villageTempleServices) {
    const { canonicalId, sourceVersion, placementContractSha256 } = row, biome = canonicalId.split(':')[2];
    const { report, placement } = await sources.inspect(canonicalId);
    if(report.reason==='occupied-production-row'){assert.equal(report.state,'refused');const installed=production.catalog.get(canonicalId);assert.equal(installed.sourceVersion,sourceVersion);assert.equal(hash(installed.placement),placementContractSha256);const {blueprint}=await frozen.inherited.inspectPlacementSource(canonicalId,sourceVersion);verifyVillageTempleSource(blueprint,row);continue;}
    assert.deepEqual([report.state, report.contractSha256, hash(placement), report.requires[1], report.admitted],
      ['pending-source-derived', placementContractSha256, placementContractSha256, 'two-installed-self-service-altars', false]);
    const { source } = report.rotatingRequest ?? report.initialRequest, handle = await openPendingTheater(builder, source);
    assert.deepEqual([handle.category, handle.classification], ['temple', undefined]);
    assert.throws(() => theaterInputs(handle, source, { classification: 'town', biome }), /foreign or changed/);
    await assert.rejects(openPendingTheater(builder, { ...source, placementContractSha256: 'f'.repeat(64) }));
    const { blueprint } = await frozen.inherited.inspectPlacementSource(canonicalId, sourceVersion);
    verifyVillageTempleSource(blueprint, row);
    const staffed = structuredClone(blueprint);
    staffed.voxels[0].job = 'priest';
    assert.throws(() => verifyVillageTempleSource(staffed, { ...row, sourceVersion: hash(staffed) }), /needs its own worker/);
  }
  for (const [id, reason] of [['r2:temple:snow:medium:02', 'missing physical variant'], ['r2:temple:mountain:large:01', 'missing original route targets'],
    ['r2:temple:temperate:large:01', 'missing original route targets']]) {
    const { report } = await sources.inspect(id);
    assert.deepEqual([report.state, report.reason, report.detail], ['refused', 'requires-different-entrance-receiver', reason]);
  }
});

