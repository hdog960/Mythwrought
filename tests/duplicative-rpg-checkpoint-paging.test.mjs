import assert from 'node:assert/strict';
import test from 'node:test';
import {openCheckpointStore} from '../src/duplicative-rpg/checkpoint-store.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

test('checkpoint pages preserve exact current and prior history in one readonly transaction', async t => {
  const priorRange = globalThis.IDBKeyRange;
  globalThis.IDBKeyRange = {bound: (lower, upper) => ({lower, upper})};
  t.after(() => {
    if (priorRange === undefined) delete globalThis.IDBKeyRange;
    else globalThis.IDBKeyRange = priorRange;
  });
  const pageReads = [];
  let corrupt = false;
  const fixture = nativeJournalDatabases({readPage(page) {
    pageReads.push(page);
    if (corrupt && page.lower[1] === 129) return [...page.rows].reverse();
    return page.rows;
  }});
  const store = await openCheckpointStore(fixture.indexedDB, 'paging-test');
  t.after(() => store.close());
  const recordings = Array.from({length: 270}, (_, i) => ({id:i+1,data:Uint8Array.of(i % 256)}));
  const getState = lives => ({lives,identity:{seed:1},clock:lives,active:{data:Uint8Array.of(9)}});
  const session = lives => ({checkpoint:({afterLifetime}) => ({
    state:getState(lives), recordings:recordings.slice(afterLifetime,lives)
  })});
  const runtime = {day:1};
  await store.commit('slot',session(129),0,{runtime});
  await store.commit('slot',session(270),1,{runtime});
  await store.commit('empty',session(0));
  assert.equal(await store.load('absent'),null);
  assert.deepEqual((await store.load('empty')).recordings,[]);
  assert.equal(pageReads.length,0);
  assert.deepEqual(await store.load('slot'),{revision:2,state:getState(270),runtime,recordings});
  assert.deepEqual(pageReads.map(p => [p.lower[1],p.upper[1],p.count,p.rows.length]),
    [[1,128,128,128],[129,256,128,128],[257,270,14,14]]);
  assert.ok(pageReads.every(p => p.tx === pageReads[0].tx && p.mode === 'readonly'));
  pageReads.length = 0;
  assert.deepEqual(await store.load('slot',{previous:true}),
    {revision:1,state:getState(129),runtime,recordings:recordings.slice(0,129)});
  assert.deepEqual(pageReads.map(p => [p.lower[1],p.upper[1]]),[[1,128],[129,129]]);
  corrupt = true;
  await assert.rejects(store.load('slot'), /archive is incomplete/);
  corrupt = false;
  fixture.databases.get('paging-test').get('lives').delete(JSON.stringify(['slot',140]));
  await assert.rejects(store.load('slot'), /archive is incomplete/);
  assert.equal((await store.load('slot',{previous:true})).recordings.length,129);
});
