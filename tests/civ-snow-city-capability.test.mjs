import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { inspectCityCapability, inspectCityDraftServices, snowCityServices, staffsEveryCityRole } from '../src/civilization/city-capability.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { ordinaryDiscoveryBiomes } from '../src/civilization/ordinary-settlement-generation.mjs';
import { representedSettlementFunctions } from '../src/civilization/settlement-catalog-offer.mjs';
import { civilizationBiomes, mayHaveSettlementBiome, settlementClassAtRegion } from '../src/civilization/site-discovery.mjs';

const assets = new URL('../assets/civilization/', import.meta.url);
const production = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile(new URL('.' + new URL(url).pathname, assets))) });
const { catalog } = production;
const roles = ['market', 'industry', 'civic', 'education', 'religion'];
const roleOf = id => representedSettlementFunctions('city', [id.split(':')[1]])[0];
const working = { inspect: () => true, open: () => null };

// The approved Desert City already operates every role, so its real rows show the rule opening and closing.
const desert = catalog.query({ biome: 'desert', settlement: 'city' }).filter(entry => entry.category !== 'house')
  .map(({ canonicalId, sourceVersion, placement }) => ({ canonicalId, sourceVersion, turns: placement.orientations[0], ...working }));
const missing = services => inspectCityCapability(production, 'desert', services).missingRoles;

// Exact authored Snow originals, one for each role that the Snow City lacks.
const snow = [
  ['r2:market-square:snow:medium:01', '25d9fea5d2a6aebfe58ed136b7aa324b28fcb8df4d55bc05d6dafdc137be5aaa', 0],
  ['r3:blacksmith:snow:medium:1', '220e3a9cf9aec90da9840f0988a83270b1823575fe96de3966ee9aa872d2c596', 0],
  ['r4:civic-hall:snow:medium:01', 'e104fbaae7a122bb862c2a42a37701403c107106982b13a8616c7455cc1f6efc', 2],
  ['r4:library:snow:medium:01', '2c80c30e7d6e27954e9006f9e27cdf6309f7443339302a063f5cdc23758ea611', 0],
  ['r2:temple:snow:large:02', 'd8f3792484f1e0c122eac0b486e4c1c257e9499180e712c41630da49cde6217e', 1],
].map(([canonicalId, sourceVersion, turns]) => ({ canonicalId, sourceVersion, turns, ...working }));

test('a City opens only when approved originals and working services cover every role', () => {
  assert.equal(inspectCityCapability(production, 'desert', desert).ready, true);
  assert.deepEqual(missing([]), roles, 'approval alone is not service');
  for (const role of roles) {
    const others = desert.filter(({ canonicalId }) => roleOf(canonicalId) !== role);
    const changed = change => [...others, ...desert.filter(row => !others.includes(row)).map(row => ({ ...row, ...change(row) }))];
    assert.deepEqual(missing(others), [role]);
    assert.deepEqual(missing(changed(() => ({ sourceVersion: '0'.repeat(64) }))), [role], 'another source version');
    assert.deepEqual(missing(changed(row => ({ turns: [0, 1, 2, 3, 4].find(turn =>
      !catalog.get(row.canonicalId).placement.orientations.includes(turn)) }))), [role], 'an unapproved turn');
    assert.deepEqual(missing(changed(() => ({ open: undefined }))), [role], 'no opener');
  }
});

test('Snow services never stand in for catalog approval', () => {
  const unapproved = snow.filter(row => catalog.get(row.canonicalId).sourceVersion !== row.sourceVersion);
  const capability = inspectCityCapability(production, 'snow', snow);
  assert.deepEqual(capability.missingRoles, unapproved.map(({ canonicalId }) => roleOf(canonicalId)));
  assert.equal(capability.ready, unapproved.length === 0);
  const hall = snow.find(({ canonicalId }) => canonicalId === 'r4:civic-hall:snow:medium:01');
  assert.deepEqual(catalog.get(hall.canonicalId).placement.orientations, [2]);
  assert.ok(!capability.missingRoles.includes('civic'));
  assert.ok(inspectCityCapability(production, 'snow', snow.map(row => row === hall ? { ...row, turns: 0 } : row)).missingRoles.includes('civic'));
  assert.ok(capability.byCount[0].possibleBeds >= capability.minimumResidents, 'approved Snow homes already hold a City');
  assert.equal(production.acceptsSite({ biome: 'snow', classification: 'city' }),
    inspectCityCapability(production, 'snow', snowCityServices).ready);
});

test('discovery surveys a Snow City region only once every role has a service', () => {
  assert.deepEqual([settlementClassAtRegion(-743, 3, 4), mayHaveSettlementBiome(-743, 3, 4, 'snow', false)], ['city', true]);
  assert.equal(ordinaryDiscoveryBiomes('city').includes('snow'), staffsEveryCityRole(snowCityServices));
  assert.deepEqual(ordinaryDiscoveryBiomes('city', snow), ['desert', 'snow']);
  for (const row of snow) assert.deepEqual(ordinaryDiscoveryBiomes('city', snow.filter(other => other !== row)), ['desert']);
  assert.deepEqual(ordinaryDiscoveryBiomes('town', snow), ['desert']);
  assert.equal(ordinaryDiscoveryBiomes('village', []), civilizationBiomes);
});

test('a Snow City draft is judged by its own services', async () => {
  // The Desert inspector cannot answer without a world, so this result comes from the Snow path.
  const site = { id: 'civ:surface-v1:-743:3:4', biome: 'snow', classification: 'city' };
  assert.deepEqual(await production.verifyServices(null, site, []),
    { ok: false, beds: 0, minimumResidents: 32, missing: ['housing', ...roles] });

  const forge = desert.find(({ canonicalId }) => canonicalId === 'r3:blacksmith:desert:medium:1');
  const inspect = (plot, service) => inspectCityDraftServices(null, [plot], { catalog, beds: 32, minimumResidents: 32, services: [service] });
  const operated = await inspect(forge, { ...forge, inspect: (world, blueprint, plot) => blueprint.id === plot.canonicalId });
  assert.deepEqual(operated.missing, ['housing', ...roles.filter(role => role !== 'industry')]);
  for (const [plot, service] of [[forge, { ...forge, inspect: () => null }], [{ ...forge, turns: forge.turns + 1 }, forge]])
    assert.deepEqual((await inspect(plot, service)).missing, [forge.canonicalId, 'housing', ...roles]);
});
