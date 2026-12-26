import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { barracksBrickPacket } from '../src/civilization/barracks-brick-packet.mjs';
import { createPack5ConstructionLayer, PACK5_BUILDER_SIDECAR } from '../src/pack5-integration/construction-layer.mjs';
import { PACK5_GPU_PAGE_BYTES, pack5TerrainVertices } from '../src/pack5-integration/terrain-buffer.mjs';
import { WORLD_MIN_Y, WORLD_MAX_Y } from '../src/depth.mjs';

const brick = anchor => ({ anchor, symbolicId: 'pack5:080', rotation: 0, variant: 'hearth-running-bond' });

// Compare all nine Float32 words in authored triangle order, after the stock
// instanced shader's integer translation and per-position UV reconstruction.
function compareStock(layer, records, packet) {
  assert.equal(packet.groups.length, 1);
  const [{ vertices, indices, anchors, rotation }] = packet.groups;
  assert.equal(rotation, 0);
  assert(vertices instanceof Float32Array && indices instanceof Uint16Array && anchors instanceof Int32Array);
  assert.equal(packet.vertexCount, records.length * 1512);
  assert.equal(packet.geometryBytes, vertices.byteLength + indices.byteLength + anchors.byteLength);
  assert(packet.geometryBytes <= PACK5_GPU_PAGE_BYTES);
  const got = new Float32Array(indices.length * 9);
  const view = Buffer.from(got.buffer);
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  assert.equal(anchors.length, records.length * 3);
  for (const [n, record] of records.entries()) {
    const anchor = anchors.subarray(3*n, 3*n+3);
    assert.deepEqual([...anchor], record.anchor);
    const expected = pack5TerrainVertices(layer.meshAt(record.anchor));
    for (let i = 0; i < indices.length; i++) {
      const base = indices[i] * 8, at = i * 9;
      for (let axis = 0; axis < 3; axis++) {
        got[at+axis] = vertices[base+axis] + anchor[axis];
        got[at+3+axis] = vertices[base+3+axis];
        bounds[axis] = Math.min(bounds[axis], expected[at+axis]);
        bounds[axis+3] = Math.max(bounds[axis+3], expected[at+axis]);
      }
      got[at+6] = got[at] - Math.floor(got[at]);
      got[at+7] = got[at+2] - Math.floor(got[at+2]);
      got[at+8] = 0;
    }
    assert(view.equals(Buffer.from(expected.buffer, expected.byteOffset, expected.byteLength)),
      'Non-identical stock vertex at '+record.anchor);
  }
  assert.deepEqual(packet.bounds, bounds);
}

for (const [slug, origin, count, hash] of [
  ['desert-small-1', [437,11,298], 1582, '9a76bb72030012fba63166d1f085cec3c69510596168e912c263830924721da1'],
  ['desert-small-2', [418,10,280], 2110, 'd515a3b8ec4b493cfca6a988516b2877a8de1ed319fae6c73f26b7854ccc6e68'],
]) test(slug+' reproduces every stock fired-brick vertex at the verified village origin', () => {
  const bytes = gunzipSync(readFileSync(new URL('./fixtures/barracks/'+slug+'.json.gz', import.meta.url)));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  const placements = originalModuleStaticPlacements(JSON.parse(bytes), hash);
  const entries = placements.filter(p=>p.asset.startsWith('pack5:')).map(p=>{
    assert.equal(p.orientation, 'north');
    return [...p.at.map((v,i)=>v+origin[i]), p.asset, 0, p.variant];
  });
  const layer = createPack5ConstructionLayer({seed:27193, get:()=>0});
  layer.restore({format:PACK5_BUILDER_SIDECAR, seed:27193, entries});
  const records = layer.list();
  assert.equal(records.length, count);
  const packet = barracksBrickPacket(records);
  assert(packet);
  assert.equal(packet.geometryBytes, 13776 + count * 12);
  compareStock(layer, records, packet);
  assert.equal(barracksBrickPacket(records, packet.geometryBytes - 1), null);
  assert.equal(barracksBrickPacket(records, packet.geometryBytes).geometryBytes, packet.geometryBytes);
});

test('signed lower anchors preserve translated UVs, order and template isolation', () => {
  const layer = createPack5ConstructionLayer({seed:27193, get:()=>0});
  for (const at of [[-2627, WORLD_MIN_Y, -139], [-8, WORLD_MAX_Y, 0], [0,-1,-1]]) {
    const r = brick(at);
    assert(layer.place(r.symbolicId, r.anchor, 0, r.variant).ok);
  }
  const records = layer.list().reverse();
  const first = barracksBrickPacket(records);
  first.groups[0].vertices.fill(NaN);
  first.groups[0].indices.fill(65535);
  first.groups[0].anchors.fill(0);
  compareStock(layer, records, barracksBrickPacket(records));
});

test('invalid, duplicate, mixed, upper or excessive records never produce partial packets', () => {
  const a = brick([1,2,3]), b = brick([2,2,3]);
  for (const bad of [null, undefined, [], {}, [a,a], [a,{...a}], [a,null], [a,{}], Array(2),
    [a,{...b,rotation:1}], [a,{...b,rotation:'north'}], [a,{...b,symbolicId:'pack5:079'}],
    [a,{...b,variant:'kiln-soldier-course'}], [a,{...b,variant:null}],
    Array.from({length:2111},(_,i)=>brick([i,0,0]))]) assert.equal(barracksBrickPacket(bad), null);
  for (const bad of [null, [], [0,1], [0,1,2,3], Array(3), [1,2.5,0], [1,2,'3'],
    [NaN,0,0], [1,0,Infinity], [0,WORLD_MIN_Y-1,0], [1,20,0], [2**31,0,0],
    [0,0,-(2**31)-1], [0,2,2**24+1]]) assert.equal(barracksBrickPacket([a,brick(bad)]), null);
  for (const cap of [NaN, Infinity, 0, -1, 1.5, '40000']) assert.equal(barracksBrickPacket([a],cap), null);
});
