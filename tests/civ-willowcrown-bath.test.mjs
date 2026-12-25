import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { originalWillowcrownBath as row } from '../src/civilization/original-temperate-bathhouse.mjs';
import { deriveWillowcrownBathRoles } from '../tools/civilization/original-service-workday.mjs';

// Rebuilt from frozen Builder adcdef73 through its unified catalog; bytes equal the version.
const version = '893a80460b38404c5dd02bd7a0538a0ad4d9cfddd333aacc46dcac8ccde18da5';
const bytes = gunzipSync(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-25/willowcrown-bath-temperate-large-001/' + version + '.json.gz', import.meta.url)));
const blueprint = JSON.parse(bytes);
const admissions = JSON.parse(gunzipSync(readFileSync(new URL('../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url)))).admissions;
const inside = (at, id) => { const r = blueprint.rooms.find(c => c.id === id); return r && at.every((v, i) => v >= r.min[i] && v < r.max[i]); };

test('the exact Alpha Willowcrown bath derives its attendant from its own ticketing hall and private washing room', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), version);
  assert.deepEqual(alphaBuildingScope.originals.find(r => r[0] === blueprint.id).slice(0, 3), [blueprint.id, version, 'alpha']);
  assert.equal(admissions.find(r => r.canonicalId === blueprint.id)?.sourceVersion, version, 'cataloged exact original');
  assert.deepEqual(deriveWillowcrownBathRoles(blueprint), { visitor: 'eastern-private-washing', staff: 'front-ticketing-hall', occupation: 'bath-attendant' });
  assert.equal(deriveWillowcrownBathRoles({ ...blueprint, id: 'r1:bathhouse:temperate:large:002' }), undefined);
  assert.equal(deriveWillowcrownBathRoles({ ...blueprint, placements: blueprint.placements.filter(c => c.purpose !== 'towel-counter') }), undefined);
  assert.equal(deriveWillowcrownBathRoles({ ...blueprint, portals: blueprint.portals.map(p => p.to === 'eastern-private-washing' && p.from === 'front-ticketing-hall' ? { ...p, passable: false } : p) }), undefined);
});

test('the source row is the stock native workday: both counters, the visit cell and a one-cell-per-step route through the doorway', () => {
  assert.deepEqual([row.canonicalId, row.sourceVersion, row.turns, row.occupation, row.publicService, row.biome], [blueprint.id, version, 0, 'bath-attendant', 'bathhouse', 'temperate']);
  for (const [at, purpose] of [[[4, 1, 4], 'ticket-bench'], [[26, 1, 4], 'towel-counter']]) {
    assert.ok(row.fixtures.some(f => f.at.join() === at.join()));
    assert.equal(blueprint.placements.filter(c => c.role === 'furnishing' && c.purpose === purpose && c.at.join() === at.join()).length, 1);
  }
  assert.ok(inside(row.routeOffset[0].map(Math.floor), 'front-ticketing-hall'));
  assert.ok(inside(row.publicCell, 'eastern-private-washing'));
  assert.ok(row.routeOffset.slice(1).every((p, i) => Math.abs(p[0] - row.routeOffset[i][0]) + Math.abs(p[2] - row.routeOffset[i][2]) === 1));
  assert.ok(row.routeOffset.some(([x, , z]) => Math.floor(x) === 24 && Math.floor(z) === 9), 'crosses the authored doorway [24,1,9]');
});
