import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { BLOCK } from '../src/voxel.mjs';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { originalBriarloopBath as row, originalThimblebrookBath, originalWrenstepBath, originalWistermereBath, originalWillowcrownBath }
  from '../src/civilization/original-temperate-bathhouse.mjs';
import { admittedTemperateTownBaths, originalTemperateTownBaths } from '../src/civilization/temperate-town-baths.mjs';
import { deriveBriarloopBathRoles } from '../tools/civilization/original-service-workday.mjs';

// Rebuilt from frozen Builder adcdef73 through its unified catalog; bytes equal the version.
const version = '34dd6cba5fc9c2552abe19e0b7f576636fe6bd8f65183cbd7a1fd8149bda9390';
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-25/briarloop-bath-temperate-large-002/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = gunzipSync(readFileSync(new URL(version + '.json.gz', evidence)));
const blueprint = JSON.parse(bytes);
const [stock] = JSON.parse(readFileSync(new URL('stock-native-workday.json', evidence), 'utf8')).results;
const pairBytes = readFileSync(new URL('town-native-27051-4-m3.json', evidence));
const pair = JSON.parse(pairBytes), [{ accepted }] = pair.results, origin = accepted.origin;
const admissions = JSON.parse(gunzipSync(readFileSync(new URL('../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url)))).admissions;
const inside = (at, id) => { const r = blueprint.rooms.find(c => c.id === id); return r && at.every((v, i) => v >= r.min[i] && v < r.max[i]); };
const cells = new Map(blueprint.placements.map(cell => [cell.at.join(','), cell]));
const plot = Object.freeze({ canonicalId: row.canonicalId, sourceVersion: version, origin, turns: 0 });
const entry = { canonicalId: row.canonicalId, sourceVersion: version, category: 'bathhouse', biome: 'temperate', settlements: ['town'],
  placement: { canonicalId: row.canonicalId, sourceVersion: version, orientations: [0] } };
function mounted({ missing = null } = {}) {
  const local = (x, y, z) => [x - origin[0], y - origin[1], z - origin[2]].join(',');
  return { seed: pair.seed, base: { generationProfile: { generator: pair.generator } },
    get(x, y, z) { const key = local(x, y, z), cell = key === missing ? null : cells.get(key);
      return cell?.asset === 'live:stone' ? BLOCK.STONE : cell?.asset === 'live:wood' ? BLOCK.WOOD : 0; },
    getPack2State: () => null, manual14Layer: { size: () => 0, get: () => null } };
}

test('the exact Alpha Briarloop bath derives its attendant from its own arrival vault and raised bath', () => {
  assert.equal(sha(bytes), version);
  assert.deepEqual(alphaBuildingScope.originals.find(r => r[0] === blueprint.id).slice(0, 3), [blueprint.id, version, 'alpha']);
  assert.equal(admissions.find(r => r.canonicalId === blueprint.id)?.sourceVersion, version, 'exact original cataloged');
  assert.deepEqual(deriveBriarloopBathRoles(blueprint), { visitor: 'east-grand-raised-bath', staff: 'north-arrival-vault', occupation: 'bath-attendant' });
  assert.equal(deriveBriarloopBathRoles({ ...blueprint, id: 'r1:bathhouse:temperate:large:001' }), undefined);
  assert.equal(deriveBriarloopBathRoles({ ...blueprint, placements: blueprint.placements.filter(c => c.purpose !== 'terrace-bath-map') }), undefined);
  assert.equal(deriveBriarloopBathRoles({ ...blueprint, portals: blueprint.portals.map(p => p.to === 'east-grand-raised-bath' ? { ...p, passable: false } : p) }), undefined);
});

test('the row is the stock native workday with the arrival vault ledger and map as its fixtures', () => {
  const { nativeBinding, verifiedMovementTicks, derivedFromOriginalRooms } = stock.workday;
  assert.deepEqual([verifiedMovementTicks, derivedFromOriginalRooms, stock.turns], [[976, 976], true, 0]);
  const { biome, publicService, fixtures, ...binding } = row;
  assert.deepEqual([binding, biome, publicService], [nativeBinding, 'temperate', 'bathhouse']);
  for (const [fixture, purpose] of [[fixtures[0], 'reed-waterless-heat-ledger'], [fixtures[1], 'terrace-bath-map']]) {
    const cell = cells.get(fixture.at.join(','));
    assert.deepEqual([cell.role, cell.purpose, cell.asset, fixture.block, inside(fixture.at, 'north-arrival-vault')], ['furnishing', purpose, 'live:wood', BLOCK.WOOD, true]);
  }
  assert.ok(inside(row.routeOffset[0].map(Math.floor), 'north-arrival-vault') && inside(row.publicCell, 'east-grand-raised-bath'));
  for (const [a, b] of row.routeOffset.slice(1).map((p, i) => [row.routeOffset[i], p]))
    assert.equal(Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]), 1, 'One cell per step');
});

test('a distinct ordinary Temperate Town holds the exact bath natively, and the shared owner opens it there', () => {
  assert.equal(sha(pairBytes), 'f3b2c0321930cb72355fd7714f2e934443e17a8902ce937054b920141c25ca91');
  assert.deepEqual([pair.site.id, pair.site.classification, pair.site.biome, pair.saveUnchanged, pair.productionQualified, accepted.turns],
    ['civ:surface-v1:27051:4:-3', 'town', 'temperate', true, false, 0]);
  assert.deepEqual(accepted.interiors.route, row.routeOffset.map(p => p.map((v, i) => v + origin[i])));
  const [opened, extra] = inspectVillageWorkplaces(mounted(), [plot], originalTemperateTownBaths);
  assert.deepEqual([opened.contract, opened.route, opened.publicCell, extra], [row, accepted.interiors.route, accepted.interiors.publicCell, undefined]);
  const refused = [];
  assert.deepEqual(inspectVillageWorkplaces(mounted({ missing: '28,1,6' }), [plot], [row], { onRefusal: r => refused.push(r.reason) }), []);
  assert.deepEqual(refused, ['block-fixture']);
  assert.equal(inspectVillageWorkplaces(mounted(), [plot], [originalThimblebrookBath, originalWrenstepBath, originalWistermereBath, originalWillowcrownBath]).length, 0);
  assert.deepEqual(admittedTemperateTownBaths([plot], { get: id => id === row.canonicalId ? entry : null }), [row]);
  assert.deepEqual(admittedTemperateTownBaths([plot], { get: () => ({ ...entry, settlements: ['village'] }) }), []);
});
