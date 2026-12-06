import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';
import { AETHERWILDS_FLORA_RENEWALS, createAetherwildsFloraRenewalOwner } from '../src/world-ascension/aetherwilds-flora-renewal.mjs';
import { BLOCK } from '../src/voxel.mjs';

const old = JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/aetherwilds-rosebell-regrowth-browser.json', import.meta.url), 'utf8'));
const original = JSON.parse(old.canonical.state).rosebellHarvests;
const spec = AETHERWILDS_FLORA_RENEWALS.find(row => row.field === 'rosebellHarvests');
const legacy = createAetherwildsFloraRenewalOwner({ id: 'aw:gateway:v2:19:122:-27:146' }, 'ordinary-player',
  19, () => null, () => 0, spec);
assert.equal(legacy.validate(original), true);
assert.equal(legacy.validate([original, original]), false);

const seed = -743, terrain = createAetherwildsArrival(seed);
const records = [[205, 39, -1002], [201, 39, -1003]].map((cell, index) => ({
  ...original, cell, count: 1, readyAt: 100 + index * 30,
}));
const owner = createAetherwildsFloraRenewalOwner({ id: 'aw:gateway:v2:-743:143:-27:128' }, 'ordinary-player',
  seed, () => null, () => 0, spec);
assert.equal(owner.validate(records), true);
for (const record of records) {
  assert.equal(terrain.material(terrain.getVisual(...record.cell)).id, record.plant);
  assert.deepEqual(terrain.applyFloraRenewal(record, 90, null), [record.cell]);
  assert.equal(terrain.getVisual(...record.cell), BLOCK.AIR);
}
const [first, second] = records;
assert.deepEqual(terrain.refreshFlora(first.readyAt, null), [first.cell]);
assert.equal(terrain.material(terrain.getVisual(...first.cell)).id, first.plant);
assert.equal(terrain.getVisual(...second.cell), BLOCK.AIR);
assert.deepEqual(terrain.refreshFlora(second.readyAt, null), [second.cell]);
assert.equal(terrain.material(terrain.getVisual(...second.cell)).id, second.plant);

console.log(JSON.stringify({ seed, plants: records.map(row => row.cell), independentGrowth: true, legacyRecordReadable: true }, null, 2));
