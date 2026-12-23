import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { tavernWorkday as reviewed } from '../assets/civilization/seed32231-v55-desert-city/tavern-workday.mjs';
import { dunefluteCandidates, dunefluteInterior, planDunefluteResident } from '../src/civilization/ordinary-duneflute-resident.mjs';
import { inspectResidentStreet } from '../src/civilization/ordinary-saffroncup-publican.mjs';

const asset = async name => gunzipSync(await readFile(new URL('../assets/civilization/' + name, import.meta.url)));
test('reviewed City fixture pins only the original north threshold through ledger', async () => {
  const plot = reviewed.tavern;
  const bytes = await asset('seed32231-v55-desert-city/' + plot.sourceVersion + '.json.gz');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), plot.sourceVersion);
  const original = JSON.parse(bytes);
  assert.equal(original.id, plot.canonicalId);
  assert.deepEqual(original.portals.find(p => p.from === 'outside' && p.to === 'arrival').at, [10,1,1]);
  const room = dunefluteInterior(plot);
  assert.deepEqual(room, reviewed.route.slice(-7));
  assert.deepEqual(room.at(-1), reviewed.counter);
  assert.equal(dunefluteInterior({ ...plot, turns: 2 }), null);
  assert.equal(dunefluteInterior({ ...plot, sourceVersion: 'wrong' }), null);
});

test('1490 approvals cannot activate the reviewed original as ordinary City', async () => {
  const { admissions } = JSON.parse(await asset('ordinary-desert-production/production-approvals.json.gz'));
  const catalog = new Map(admissions.map(row => [row.canonicalId, row]));
  assert.equal(catalog.has(reviewed.tavern.canonicalId), false);
  const world = { seed: reviewed.scope.seed, base: { generationProfile: reviewed.scope } };
  const ports = { getWorld: () => world, isCurrent: () => true };
  assert.equal(await planDunefluteResident(ports, reviewed, catalog, []), null);
});

test('no indexed roads or absent mounted pavers cannot produce a commute', () => {
  for (const roads of [[], ['2789,10,3426']]) {
    assert.equal(inspectResidentStreet({ get: () => 0 }, reviewed.scope, [], roads,
      { north: true, refuse: reason => reason }), 'no-native-road-cells');
  }
});

test('resident selection control only: saved ID survives reorder and cannot transfer to a different room', async () => {
  const { desertCityHomes } = await import('../assets/civilization/seed32231-v55-desert-city/residents.mjs');
  const { saveFingerprint } = await import('../src/persistence.mjs');
  const { scope, placementSha256, residentId } = reviewed;
  const saved = desertCityHomes.find(home => home.id === residentId);
  assert.ok(saved);
  // In-memory selector fixture only. No activation, movement or restore claim.
  const payload = JSON.stringify({ version: 1, placement: placementSha256, id: residentId, movement: {} });
  const storage = { getItem: () => JSON.stringify({ payload, checksum: saveFingerprint(payload) }) };
  const select = homes => dunefluteCandidates(storage, scope, placementSha256, homes);
  assert.deepEqual(select(desertCityHomes.toReversed()), [saved]);
  assert.deepEqual(select(desertCityHomes.filter(home => home !== saved)), []);
  assert.deepEqual(select([saved, saved]), []);
  assert.deepEqual(dunefluteCandidates(storage, scope, reviewed.pavedStageSha256, desertCityHomes), []);
  assert.deepEqual(dunefluteCandidates({ getItem: () => '{' }, scope, placementSha256, desertCityHomes), []);
});
