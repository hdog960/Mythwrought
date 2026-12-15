import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createPack3LiveBridge } from '../../src/builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { VEILREACH_GENERATOR } from '../../src/environment-ground.mjs';
import { indexTerrainTriangles } from '../../src/indexed-terrain-geometry.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { mountainV8Storage, setMountainV8Active } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../../src/seeds.mjs';
import { composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { collides, meshChunk, raycast } from '../../src/voxel.mjs';
import { runtimeMeshKey } from '../../src/world-height.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { indexedRoofFixtures, readOriginalRoof } from './pack3-indexed-roof-fixtures.mjs';

export const upperWitnessDigest = bytes => createHash('sha256').update(bytes).digest('hex');
const digestView = values => upperWitnessDigest(Buffer.from(values.buffer, values.byteOffset, values.byteLength));

function groundedRoofView(world, geometry, [cx, cz], top, aimHeight = .18) {
  const roofCells = new Set(geometry.map(({ at }) => at.join(',')));
  const targets = geometry.map(({ at: [x, y, z] }) => [x + .5, y + aimHeight, z + .5]);
  for (let y = top + 1; y >= top - 9; y--) for (let x = cx * 16; x < (cx + 1) * 16; x++)
    for (let z = cz * 16; z < (cz + 1) * 16; z++) {
    if (collides(world, x + .5, y + .01, z + .5) || !collides(world, x + .5, y - .02, z + .5)) continue;
    const eye = [x + .5, y + 1.55, z + .5];
    for (const point of targets) {
      const direction = point.map((value, axis) => value - eye[axis]);
      const length = Math.hypot(...direction);
      if (length < 4 || length > 12) continue;
      const hit = raycast(world, eye, direction.map(value => value / length), length + .5);
      if (roofCells.has(hit?.hit?.join(','))) return { stance: [x, y, z], aim: hit.hit };
    }
  }
  throw Error('No original body-clear grounded view of the upper roof');
}

export async function prepareUpperCompactRoofWitness({ dense = false } = {}) {
  const name = dense ? 'pack3-v1239-upper-direct-composition-native.json' : 'pack3-v1238-upper-composition-staging-native.json';
  const proof = JSON.parse(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/' + name, import.meta.url)));
  const expected = dense ? {
    owner: proof.world.owner, top: proof.world.top, stockSha256: proof.witnesses[0].terrain,
    sourceVersion: proof.witnesses[0].version, assembled: proof.witnesses[0], uploadBytes: proof.witnesses[0].drawBytes,
  } : {
    ...proof.results[0], sourceVersion: proof.source.version, assembled: proof.results[0].candidate.assembled,
    uploadBytes: proof.results[0].candidate.finalUploadBytes,
  };
  assert.deepEqual(expected.owner, dense ? [5, 4, 8] : [2, 2, 6]);
  return prepareUpperRoofWitness(expected, proof.world.seed, 'desert-contact-upper', proof.candidateSourceSha256);
}

export async function prepareUpperOrdinaryIndexedRoofWitness() {
  const name = 'pack3-upper-ordinary-indexed-exact-composition-native.json';
  const proof = JSON.parse(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/' + name, import.meta.url)));
  const row = proof.rows.find(({ fixture }) => fixture === 'snow-medium');
  assert.equal(row.path, 'ordinary-indexed');
  assert.equal(row.status, 'new-composition-compatible');
  assert.deepEqual(proof.owner, [5, 4, 8]);
  assert.equal(proof.generator, VEILREACH_GENERATOR);
  const expected = { owner: proof.owner, top: row.top, stockSha256: proof.terrainSha256, uploadBytes: row.gpuBytes,
    sourceVersion: row.sourceVersion, assembled: row, ordinaryInputs: row.originalRoofInputs };
  return prepareUpperRoofWitness(expected, proof.seed, row.fixture, proof.candidateDigests);
}

export async function prepareUpperPack3FanRoofWitness() {
  const path = '../../docs/developer-checkpoints/evidence/2026-12-14/pack3-literal-fan-native/forest-stock-fixture.json';
  const proof = JSON.parse(await readFile(new URL(path, import.meta.url)));
  assert.equal(proof.id,'r1:house:enchanted-forest:small:006');
  assert.deepEqual(proof.owner,[2,1,6]);
  assert.equal(proof.geometry.length,72);
  const { version:sourceVersion, owner, top, terrainSha256:stockSha256, uploadBytes } = proof;
  return prepareUpperRoofWitness({ owner, top, stockSha256, sourceVersion, assembled:{ vertexSha256:proof.vboSha256,
    indexSha256:proof.eboSha256 }, uploadBytes, originalInputs:proof.referenceInputs, fanIndexOffset:proof.fanIndexOffset,
    fanIndices:proof.roofIndices, original:{ canonicalId:proof.id, sourceVersion, geometry:proof.geometry } }, proof.seed);
}

async function prepareUpperRoofWitness(expected, seed, fixtureName, requiredAssets) {
  const [cx, cz, section] = expected.owner;
  const source = expected.original ?? await readOriginalRoof(indexedRoofFixtures[fixtureName]);
  assert.equal(source.sourceVersion, expected.sourceVersion);
  const rise = expected.top - Math.max(...source.geometry.map(({ at }) => at[1]));
  const geometry = expected.original ? source.geometry : source.geometry.map(({ at: [x, y, z], ...row }) =>
    ({ ...row, at: [cx * 16 + x, y + rise, cz * 16 + z] }));
  const values = new Map(), raw = {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
  const storage = mountainV8Storage(raw);
  const { world } = await createMountainV8CandidateWorld(String(seed), { confirmed: true, generator: VEILREACH_GENERATOR, storage,
    factory: { databases: async () => [], open() { throw Error('Native witness does not open optional databases'); } },
    locks: { request: (name, { mode }, run) => run({ name, mode }) } });
  const terrain = meshChunk(world, ...expected.owner);
  assert.equal(digestView(terrain), expected.stockSha256);
  const roof = createPack3LiveBridge(world, storage);
  assert.deepEqual(roof.placeMany(geometry,{ allowAuthoredRoofs:Boolean(expected.original) }), { ok: true, added: geometry.length });
  let opticalReference;
  if (expected.ordinaryInputs) {
    assert.equal(roof.runtime.chunkNeedsIndex(...expected.owner), true);
    assert.equal(roof.runtime.compactChunkMesh(...expected.owner), null);
    const original = roof.runtime.chunkMesh(...expected.owner, { maxVertices: PACK3_RUNTIME_INDEX_INPUT_LIMIT });
    assert.equal(original.length / 9, expected.ordinaryInputs);
    const packed = indexTerrainTriangles([original]);
    opticalReference = { sourceSha256: digestView(original), packedSha256: digestView(packed.vertices),
      indicesSha256: digestView(packed.indices), inputs: expected.ordinaryInputs };
  }
  const mesh = composeTerrainMesh(terrain, roof.runtime, new Float32Array(), null, ...expected.owner);
  const water = pack2WaterSectionVertices(world, ...expected.owner);
  const upload = { vertices: digestView(mesh.vertices), indices: digestView(mesh.indices),
    vertexBytes: mesh.vertices.byteLength, indexBytes: mesh.indices.byteLength, indexCount: mesh.indices.length,
    ...(mesh.fanIndexOffset!==undefined&&{fanIndexOffset:mesh.fanIndexOffset}) };
  assert.equal(mesh.fanIndexOffset,expected.fanIndexOffset);
  if(expected.fanIndices)assert.equal(mesh.indices.length-mesh.fanIndexOffset,expected.fanIndices);
  assert.equal(upload.vertices, expected.assembled.vertexSha256);
  assert.equal(upload.indices, expected.assembled.indexSha256);
  assert.equal(validateUpperSectionGeometry(mesh.vertices, water, mesh.indices, null, mesh.fanIndexOffset), expected.uploadBytes);
  const view = groundedRoofView(world, geometry, expected.owner, expected.top, expected.ordinaryInputs || expected.original ? .5 : .18);
  storage.setItem(SELECTED_SEED_KEY, String(seed));
  setMountainV8Active(raw, true);
  const legacyKey = worldSlotKey(179), legacy = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
  raw.setItem(legacyKey, legacy);
  const overlay = storage.getItem(roof.key);
  assert.ok(overlay && roof.runtime.serialize() === overlay);
  return { source: source.canonicalId, sourceVersion: source.sourceVersion, seed, generator: VEILREACH_GENERATOR, geometry,
    owner: expected.owner, key: runtimeMeshKey(cx, cz, section), ...view, upload, entries: [...values],
    overlayKey: roof.key, overlaySha256: upperWitnessDigest(overlay), legacyKey, legacy, requiredAssets, opticalReference,
    ...(expected.original&&{originalInputs:expected.originalInputs,fanIndices:expected.fanIndices}) };
}

// Observe the actual installed draw. The offscreen parity replay happens only after this receipt.
export function captureUpperCompactRoofDraw(expected) {
  const uploads = new WeakMap(), prefixes = new WeakMap(), prototype = WebGL2RenderingContext.prototype;
  const put = prototype.bufferData, draw = prototype.drawElements;
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  prototype.bufferData = function (target, value, ...options) {
    put.call(this, target, value, ...options);
    const position = target === this.ARRAY_BUFFER && value instanceof Float32Array && value.byteLength === expected.vertexBytes;
    const index = target === this.ELEMENT_ARRAY_BUFFER && value instanceof Uint16Array && value.byteLength === expected.indexBytes;
    if (position || index) {
      const buffer = this.getParameter(position ? this.ARRAY_BUFFER_BINDING : this.ELEMENT_ARRAY_BUFFER_BINDING);
      if (buffer) uploads.set(buffer, digest(value));
    }
  };
  prototype.drawElements = function (mode, count, type, offset) {
    draw.call(this, mode, count, type, offset);
    if (type !== this.UNSIGNED_SHORT || window.__upperCompactRoofDraw) return;
    const fan=expected.fanIndexOffset;
    const triangleDraw=mode===this.TRIANGLES&&count===(fan??expected.indexCount)&&offset===0;
    const fanDraw=fan!==undefined&&mode===this.TRIANGLE_FAN&&count===expected.indexCount-fan&&offset===fan*2;
    if(!triangleDraw&&!fanDraw)return;
    const vertexBuffer=this.getParameter(this.ARRAY_BUFFER_BINDING);
    const indexBuffer=this.getParameter(this.ELEMENT_ARRAY_BUFFER_BINDING);
    if(fan!==undefined){
      if(triangleDraw){
        if(uploads.has(vertexBuffer)&&uploads.has(indexBuffer))prefixes.set(this,{vertexBuffer,indexBuffer});
        return;
      }
      const prefix=prefixes.get(this);
      if(fan&&(!prefix||prefix.vertexBuffer!==vertexBuffer||prefix.indexBuffer!==indexBuffer))return;
      prefixes.delete(this);
    }
    const vertices = uploads.get(vertexBuffer);
    const indices = uploads.get(indexBuffer);
    if (!vertices || !indices) return;
    void Promise.all([vertices, indices]).then(([vertexSha256, indexSha256]) => {
      if (vertexSha256 === expected.vertices && indexSha256 === expected.indices)
        window.__upperCompactRoofDraw = { vertexSha256, indexSha256, indexCount: expected.indexCount,
          ...(fan!==undefined&&{ triangleIndices:fan, fanIndices:count, fanOffsetBytes:offset }) };
    });
  };
}
