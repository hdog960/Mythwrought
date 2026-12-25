import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { originalFrostspireBath as row } from '../src/civilization/original-frostspire-bath.mjs';
import { deriveFrostspireBathRoles } from '../tools/civilization/original-service-workday.mjs';

const version = 'b0370576dc6b0f9c61b91bcb2ca49217d4e59165576e434404e171b2815110d1';
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-25/frostspire-bath-snow-large-001/', import.meta.url);
const bytes = gunzipSync(readFileSync(new URL(version + '.json.gz', evidence)));
const blueprint = JSON.parse(bytes);
const [stock] = JSON.parse(readFileSync(new URL('stock-native-workday.json', evidence), 'utf8')).results;
const admissions = JSON.parse(gunzipSync(readFileSync(new URL('../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url)))).admissions;
const cells = new Map(blueprint.placements.map(c => [c.at.join(','), c]));
const inside = (at, id) => { const r = blueprint.rooms.find(c => c.id === id); return r && at.every((v, i) => v >= r.min[i] && v < r.max[i]); };

test('the exact Alpha Frostspire bath derives its attendant from its own snowlock entry and private wash suite', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), version);
  assert.deepEqual(alphaBuildingScope.originals.find(r => r[0] === blueprint.id).slice(0, 3), [blueprint.id, version, 'alpha']);
  assert.equal(admissions.find(r => r.canonicalId === blueprint.id)?.sourceVersion, version, 'exact original cataloged');
  assert.deepEqual(deriveFrostspireBathRoles(blueprint), { visitor: 'east-private-wash-suite', staff: 'insulated-snowlock-entry', occupation: 'bath-attendant' });
  assert.equal(deriveFrostspireBathRoles({ ...blueprint, id: 'r1:bathhouse:snow:large:003' }), undefined);
  assert.equal(deriveFrostspireBathRoles({ ...blueprint, placements: blueprint.placements.filter(c => c.purpose !== 'winter-towel-cabinet') }), undefined);
  assert.equal(deriveFrostspireBathRoles({ ...blueprint, portals: blueprint.portals.map(p => p.to === 'east-private-wash-suite' && p.from === 'insulated-snowlock-entry' ? { ...p, passable: false } : p) }), undefined);
});

test('the row is the stock native workday with the entry bench and towel cabinet as its fixtures', () => {
  assert.deepEqual([stock.workday.verifiedMovementTicks.length, stock.workday.derivedFromOriginalRooms, stock.turns], [2, true, 0]);
  const { biome, publicService, fixtures, settlement, placementContractSha256, ...binding } = row;
  assert.deepEqual([binding, biome, publicService], [stock.workday.nativeBinding, 'snow', 'bathhouse']);
  for (const [fixture, purpose] of [[fixtures[0], 'frost-lock-drying-bench'], [fixtures[1], 'winter-towel-cabinet']])
    assert.deepEqual([cells.get(fixture.at.join(',')).purpose, cells.get(fixture.at.join(',')).asset, fixture.block, inside(fixture.at, 'insulated-snowlock-entry')], [purpose, 'live:wood', 4, true]);
  assert.ok(inside(row.routeOffset[0].map(Math.floor), 'insulated-snowlock-entry') && inside(row.publicCell, 'east-private-wash-suite'));
});

test('the existing hill issuer authorizes only this exact source and authored contract in a Snow Town, and the pair holds the stock route', async () => {
  const { supportsOrdinaryInstitutionHillSite } = await import('../src/civilization/ordinary-theater-hill.mjs');
  const { createHash: hash } = await import('node:crypto');
  const exact = { canonicalId: row.canonicalId, sourceVersion: version };
  assert.deepEqual([row.settlement, row.placementContractSha256], ['town', 'a5769f424c38e3f09198970aa9043a6b0bdf05de63d758bc54640f372e6ad7da']);
  assert.equal(supportsOrdinaryInstitutionHillSite({ classification: 'town', biome: 'snow' }, exact), true);
  assert.equal(supportsOrdinaryInstitutionHillSite({ classification: 'town', biome: 'mountain' }, exact), false);
  assert.equal(supportsOrdinaryInstitutionHillSite({ classification: 'town', biome: 'snow' }, { ...exact, sourceVersion: 'f'.repeat(64) }), false);
  assert.equal(supportsOrdinaryInstitutionHillSite({ classification: 'city', biome: 'snow' }, exact), false);
  const raw = readFileSync(new URL('town-hill-native-2131249359-9-m4.json', evidence));
  assert.equal(hash('sha256').update(raw).digest('hex'), '9b618b59a2d9a86b47c30e5e52e7816bf3114aa8310be7bbc4b8d8cf5e2959f2');
  const pair = JSON.parse(raw), [{ accepted }] = pair.results;
  assert.deepEqual([pair.site.id, pair.site.classification, pair.site.biome, pair.saveUnchanged, pair.productionQualified, accepted.origin, accepted.turns],
    ['civ:surface-v1:2131249359:9:-4', 'town', 'snow', true, false, [7408, 10, -2703], 0]);
  assert.deepEqual(accepted.interiors.route, row.routeOffset.map(p => p.map((v, i) => v + accepted.origin[i])));
  assert.equal(accepted.institutionRoad.course.length, 5);
});
