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
  assert.equal(admissions.find(r => r.canonicalId === blueprint.id), undefined, 'not cataloged');
  assert.deepEqual(deriveFrostspireBathRoles(blueprint), { visitor: 'east-private-wash-suite', staff: 'insulated-snowlock-entry', occupation: 'bath-attendant' });
  assert.equal(deriveFrostspireBathRoles({ ...blueprint, id: 'r1:bathhouse:snow:large:003' }), undefined);
  assert.equal(deriveFrostspireBathRoles({ ...blueprint, placements: blueprint.placements.filter(c => c.purpose !== 'winter-towel-cabinet') }), undefined);
  assert.equal(deriveFrostspireBathRoles({ ...blueprint, portals: blueprint.portals.map(p => p.to === 'east-private-wash-suite' && p.from === 'insulated-snowlock-entry' ? { ...p, passable: false } : p) }), undefined);
});

test('the row is the stock native workday with the entry bench and towel cabinet as its fixtures', () => {
  assert.deepEqual([stock.workday.verifiedMovementTicks.length, stock.workday.derivedFromOriginalRooms, stock.turns], [2, true, 0]);
  const { biome, publicService, fixtures, ...binding } = row;
  assert.deepEqual([binding, biome, publicService], [stock.workday.nativeBinding, 'snow', 'bathhouse']);
  for (const [fixture, purpose] of [[fixtures[0], 'frost-lock-drying-bench'], [fixtures[1], 'winter-towel-cabinet']])
    assert.deepEqual([cells.get(fixture.at.join(',')).purpose, cells.get(fixture.at.join(',')).asset, fixture.block, inside(fixture.at, 'insulated-snowlock-entry')], [purpose, 'live:wood', 4, true]);
  assert.ok(inside(row.routeOffset[0].map(Math.floor), 'insulated-snowlock-entry') && inside(row.publicCell, 'east-private-wash-suite'));
});
