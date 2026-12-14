import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createPack3LiveBridge } from '../../src/builder-assets/pack3-live.mjs';
import { VEILREACH_GENERATOR } from '../../src/environment-ground.mjs';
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

function groundedRoofView(world, geometry, [cx, cz], top) {
  const roofCells = new Set(geometry.map(({ at }) => at.join(',')));
  const targets = geometry.map(({ at: [x, y, z] }) => [x + .5, y + .18, z + .5]);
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
  const [cx, cz, section] = expected.owner, seed = proof.world.seed;
  assert.deepEqual(expected.owner, dense ? [5, 4, 8] : [2, 2, 6]);
  const source = await readOriginalRoof(indexedRoofFixtures['desert-contact-upper']);
  assert.equal(source.sourceVersion, expected.sourceVersion);
  const rise = expected.top - Math.max(...source.geometry.map(({ at }) => at[1]));
  const geometry = source.geometry.map(({ at: [x, y, z], ...row }) => ({ ...row, at: [cx * 16 + x, y + rise, cz * 16 + z] }));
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
  assert.deepEqual(roof.placeMany(geometry), { ok: true, added: 84 });
  const mesh = composeTerrainMesh(terrain, roof.runtime, new Float32Array(), null, ...expected.owner);
  const water = pack2WaterSectionVertices(world, ...expected.owner);
  const upload = { vertices: digestView(mesh.vertices), indices: digestView(mesh.indices),
    vertexBytes: mesh.vertices.byteLength, indexBytes: mesh.indices.byteLength, indexCount: mesh.indices.length };
  assert.equal(upload.vertices, expected.assembled.vertexSha256);
  assert.equal(upload.indices, expected.assembled.indexSha256);
  assert.equal(validateUpperSectionGeometry(mesh.vertices, water, mesh.indices), expected.uploadBytes);
  const view = groundedRoofView(world, geometry, expected.owner, expected.top);
  storage.setItem(SELECTED_SEED_KEY, String(seed));
  setMountainV8Active(raw, true);
  const legacyKey = worldSlotKey(179), legacy = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
  raw.setItem(legacyKey, legacy);
  const overlay = storage.getItem(roof.key);
  assert.ok(overlay && roof.runtime.serialize() === overlay);
  return { source: source.canonicalId, sourceVersion: source.sourceVersion, seed, generator: VEILREACH_GENERATOR, geometry,
    owner: expected.owner, key: runtimeMeshKey(cx, cz, section), ...view, upload, entries: [...values],
    overlayKey: roof.key, overlaySha256: upperWitnessDigest(overlay), legacyKey, legacy, requiredAssets: proof.candidateSourceSha256 };
}

// Observe the actual installed draw. The offscreen parity replay happens only after this receipt.
export function captureUpperCompactRoofDraw(expected) {
  const uploads = new WeakMap(), prototype = WebGL2RenderingContext.prototype;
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
    if (mode !== this.TRIANGLES || count !== expected.indexCount || type !== this.UNSIGNED_SHORT || offset || window.__upperCompactRoofDraw) return;
    const vertices = uploads.get(this.getParameter(this.ARRAY_BUFFER_BINDING));
    const indices = uploads.get(this.getParameter(this.ELEMENT_ARRAY_BUFFER_BINDING));
    if (!vertices || !indices) return;
    void Promise.all([vertices, indices]).then(([vertexSha256, indexSha256]) => {
      if (vertexSha256 === expected.vertices && indexSha256 === expected.indices)
        window.__upperCompactRoofDraw = { vertexSha256, indexSha256, indexCount: count };
    });
  };
}
