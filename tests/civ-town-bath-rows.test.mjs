import assert from 'node:assert/strict';
import test from 'node:test';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { admittedRegionalTownBaths, mayHoldRegionalTownBath, originalRegionalTownBaths } from '../src/civilization/ordinary-town-baths.mjs';
import { supportsOrdinaryInstitutionHillSite } from '../src/civilization/ordinary-theater-hill.mjs';
import { originalForestBathhouses, originalMossbasinBath } from '../src/civilization/original-forest-bathhouses.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { registeredBathFor } from '../tools/civilization/reviewed-registered-bath-job.mjs';

const rows = Object.entries(originalRegionalTownBaths).flatMap(([biome, list]) => list.map(row => [biome, row])).filter(([, row]) => !/^(?:Frostspire|Cliffstep)/.test(row.building));
const changed = 'f'.repeat(64), catalogOf = value => ({ get: id => id === value?.canonicalId ? value : null });

test('each new Town bath is one exact Alpha original with the approved attendant and its own two authored fixtures', () => {
  assert.ok(rows.length);
  for (const [biome, row] of rows) {
    assert.deepEqual(alphaBuildingScope.originals.find(([id]) => id === row.canonicalId).slice(0, 3), [row.canonicalId, row.sourceVersion, 'alpha']);
    assert.deepEqual([row.canonicalId.split(':').slice(0, 4), row.biome, row.settlement, row.occupation, row.appearance, row.publicService, row.fixtures.length],
      [['r1', 'bathhouse', biome, 'large'], biome, 'town', 'bath-attendant', 'aw:seed-trader', 'bathhouse', 2]);
    assert.ok(!('price' in row) && !('stock' in row) && Object.isFrozen(row) && registeredBathFor(row) === row);
    assert.ok(row.routeOffset.slice(1).every((p, i) => Math.abs(p[0] - row.routeOffset[i][0]) + Math.abs(p[2] - row.routeOffset[i][2]) === 1), 'one step at a time');
  }
  assert.ok(!originalForestBathhouses.includes(originalMossbasinBath), 'Villages never read the Town bath');
});

test('a Town opens each bath only at its own version, turn and class', () => {
  for (const [biome, row] of rows) {
    const plot = { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, origin: [0, 8, 0], turns: row.turns };
    const entry = { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, category: 'bathhouse', biome, settlements: ['town'],
      placement: { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, orientations: [row.turns] } };
    assert.ok(mayHoldRegionalTownBath([plot], biome));
    assert.deepEqual(admittedRegionalTownBaths([plot], catalogOf(entry), biome), [row]);
    for (const [plots, value, where] of [[[{ ...plot, turns: (row.turns + 1) % 4 }], entry, biome], [[{ ...plot, sourceVersion: changed }], entry, biome], [[plot], { ...entry, settlements: ['village'] }, biome],
      [[plot], { ...entry, sourceVersion: changed }, biome], [[plot], entry, 'temperate'], [[plot], null, biome], [[plot, { ...plot, origin: [200, 8, 0] }], entry, biome]])
      assert.deepEqual(admittedRegionalTownBaths(plots, catalogOf(value), where), []);
  }
});

test('the bounded natural hill preparation stays with each exact original in a Town of its own biome', () => {
  for (const [biome, row] of rows) {
    const contract = { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion };
    assert.equal(supportsOrdinaryInstitutionHillSite({ classification: 'town', biome }, contract), true);
    assert.equal(supportsOrdinaryInstitutionHillSite({ classification: 'city', biome }, contract), false);
    assert.equal(supportsOrdinaryInstitutionHillSite({ classification: 'town', biome: 'temperate' }, contract), false);
    assert.equal(supportsOrdinaryInstitutionHillSite({ classification: 'town', biome }, { ...contract, sourceVersion: changed }), false);
  }
});

test("Mossbasin's quarter turn carries its worker and visitor together", () => {
  const at = tradePlacementTransform(originalMossbasinBath, { origin: [0, 0, 0], turns: originalMossbasinBath.turns });
  const station = at(originalMossbasinBath.routeOffset.at(-1), 0), [x, y, z] = at(originalMossbasinBath.publicCell);
  assert.deepEqual([station, [x + .5, y, z + .5]], [[12.5, 1, 38.5], [12.5, 1, 37.5]]);
});
