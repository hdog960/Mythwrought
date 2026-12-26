import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { readBankArcadePriority, selectWalls } from '../src/civilization/bank-arcade-priority.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

test('the arcade queue uses actual exposed cells, preserves the distance limit and caps its share', () => {
  assert.deepEqual(selectWalls([], [0,0,0]), new Set());
  const rows = [[0,0,0], [1,0,0], [90,0,0]];
  assert.deepEqual([...selectWalls(rows, [-1,.5,.5])], ['0,0,0']);
  assert.deepEqual([...selectWalls(rows, [4,.5,.5])], ['1,0,0']);
  const plane = Array.from({ length: 1600 }, (_, i) => [i%40, Math.floor(i/40), -50]);
  const visible = selectWalls(plane, [20,20,-59]);
  assert.equal(visible.size,920);
  assert.deepEqual(visible,selectWalls(plane, [20,20,-59]));
  assert.equal(plane.filter(p => visible.has(p.join(','))).length,920);
});

test('an unrelated world or missing owner cannot request an arcade render queue', async () => {
  assert.equal(await readBankArcadePriority({ seed: 1 },null),null);
  const world = { seed: 167826651, base: { generationProfile: { generator: 'mythwrought-world-ascension-v120' } } };
  assert.equal(await readBankArcadePriority(world,{ count: () => 3159 },null,()=>true),null);
  assert.equal(await readBankArcadePriority(world,{ count: () => 3160 },null,()=>false),null);
});

if (process.env.ARCADE_PROOF) test('only the intact mounted lot can prioritize existing wall pages', async t => {
  const { placement, paving } = JSON.parse(readFileSync(resolve(process.env.ARCADE_PROOF,'native-pair.json')));
  const scope = villagePlacementStageScope(placement), { seed, generator } = scope;
  const { stage } = openVillagePlacementStage(placement, scope);
  const locks = Object.getOwnPropertyDescriptor(navigator, 'locks');
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: (name, { mode }, run) => run({ name, mode }) } });
  t.after(() => locks ? Object.defineProperty(navigator, 'locks', locks) : delete navigator.locks);
  const values = new Map(), raw = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
  storageForVillageImage(seed, stage.before, mountainV8Storage(raw));
  const { indexedDB } = nativeJournalDatabases();
  const host = { storage: raw, indexedDB, verifyWriteAuthority: row => row.seed === seed && row.generator === generator && row.isolated === true };
  const rows = JSON.parse(openVillagePlacementStage(paving, scope).stage.staged.pack5[0]).entries.map(
    ([x,y,z,symbolicId,rotation,variant]) => ({ anchor: [x,y,z], symbolicId, rotation, variant }));
  const layer = { count: () => rows.length, list: () => rows };
  const world = { seed, base: { generationProfile: { generator } }, pack5Layer: layer, get() {} };
  let active=true;
  const bind = () => readBankArcadePriority(world,layer,indexedDB,()=>active);
  assert.equal(await bind(),null);
  assert.equal((await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner =>
    owner.prepare(placement, { pavingRecord: paving }))).state, 'prior');
  assert.ok((await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: row => row.record === placement })).ok);
  const priority = await bind();
  assert.equal(typeof priority, 'function');
  const views = [[1401.5,10.55,-1752.5],[1392.5,10.55,-1827.5],[1396.5,9.55,-1804.5],[1377.5,9.55,-1786.5]];
  for (const eye of views) {
    const selected = rows.filter(row => priority(row, eye));
    assert(selected.length > 200 && selected.length <= 924);
    assert.equal(selected.filter(r => r.symbolicId !== 'pack5:079').length,4);
  }
  const record = rows.find(r => r.symbolicId === 'pack5:086');
  assert(priority(record,views[0]));
  rows[0].rotation = (rows[0].rotation+1)%4;
  markMobSourceMutation(world);
  assert(!priority(record,views[0]));
  assert.equal(await bind(),null);
  active=false;
  assert(!priority(record,views[0]));
});
