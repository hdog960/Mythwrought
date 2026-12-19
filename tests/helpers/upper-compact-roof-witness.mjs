import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createPack3LiveBridge } from '../../src/builder-assets/pack3-live.mjs';
import { inspectBlockTarget } from '../../src/blocks.mjs';
import { PACK3_RUNTIME_EXPANDED_INPUT_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { VEILREACH_GENERATOR } from '../../src/environment-ground.mjs';
import { indexTerrainTriangles } from '../../src/indexed-terrain-geometry.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { mountainV8Storage, setMountainV8Active } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../../src/seeds.mjs';
import { composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { collides, meshChunk, raycast } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../../tools/civilization/pinned-builder-sources.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { veilreachProductionVP } from '../../src/veilreach/native-volume-appearance.mjs';
import { veilreachOutsideSideFrustum, veilreachSideFrustum, veilreachUploadedBounds } from '../../src/veilreach/native-volume-frustum.mjs';
import { indexedRoofFixtures, readOriginalRoof } from './pack3-indexed-roof-fixtures.mjs';

export const upperWitnessDigest = bytes => createHash('sha256').update(bytes).digest('hex');
const digestView = values => upperWitnessDigest(Buffer.from(values.buffer, values.byteOffset, values.byteLength));

function groundedRoofView(world, geometry, [cx, cz], top, aimHeight = .18, drawBounds) {
  const suffix = drawBounds?.[1];
  const visibleScope = suffix ? geometry.filter(({ at }) => at.every((value, axis) => value + 1 > suffix[axis] && value < suffix[axis + 3])) : geometry;
  const roofCells = new Set(visibleScope.map(({ at }) => at.join(',')));
  const targets = visibleScope.map(({ at: [x, y, z] }) => [x + .5, y + aimHeight, z + .5]);
  for (let y = top + 1; y >= top - 9; y--) for (let x = cx * 16; x < (cx + 1) * 16; x++)
    for (let z = cz * 16; z < (cz + 1) * 16; z++) {
    if (collides(world, x + .5, y + .01, z + .5) || !collides(world, x + .5, y - .02, z + .5)) continue;
    const eye = [x + .5, y + 1.55, z + .5];
    for (const point of targets) {
      const direction = point.map((value, axis) => value - eye[axis]);
      const length = Math.hypot(...direction);
      if (length < 4 || length > 12) continue;
      const hit = raycast(world, eye, direction.map(value => value / length), length + .5);
      if (!roofCells.has(hit?.hit?.join(','))) continue;
      if (drawBounds) {
        const target = hit.hit.map(value => value + .5);
        const [dx, dy, dz] = target.map((coord, axis) => coord - eye[axis]);
        const yaw = Math.atan2(dx, dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
        const plane = veilreachSideFrustum(veilreachProductionVP({ eye,
          forward: [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)],
          right: [-Math.cos(yaw), 0, Math.sin(yaw)],
          up: [-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw)],
          aspect: 668 / 375, tan: Math.tan(72 * Math.PI / 360) }));
        if (drawBounds.some(bounds => veilreachOutsideSideFrustum(plane, bounds))) continue;
      }
      return { stance: [x, y, z], aim: hit.hit };
    }
  }
  throw Error('No original body-clear grounded view of the upper roof');
}

function roofInstanceBounds(instances) {
  const corners = [];
  for (let offset = 0; offset < instances.length; offset += 9) {
    const [x, y, z, uEnd, vEnd, , , , mode] = instances.subarray(offset, offset + 9);
    const p0 = [x, y, z], p2 = [...p0];
    p2[mode % 9 % 3] = uEnd;
    p2[Math.floor(mode % 9 / 3)] = vEnd;
    corners.push(...p0, 0, 0, 0, 0, 0, 0, ...p2, 0, 0, 0, 0, 0, 0);
  }
  return veilreachUploadedBounds(corners);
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

export async function prepareUpperPack3InstanceWitness(builder, { planMine = false, certified = false } = {}) {
  const path = '../../docs/developer-checkpoints/evidence/2026-12-14/pack3-order-exact-instance-native.json';
  const proof = JSON.parse(await readFile(new URL(path, import.meta.url)));
  const expected = proof.cases.find(({ id }) => id === 'r1:house:enchanted-forest:small:006');
  const pinned = await openPinnedBuilderSources(builder);
  assert.deepEqual([pinned.builderHead, pinned.builderTree], [proof.builderHead, proof.builderTree]);
  const source = pinned.sources.get(expected.id);
  assert.equal(source.version, expected.version);
  const { blueprint } = await readPinnedBlueprint(pinned.inherited, source);
  const record = expected.results[0], priorOwner = record.section.split(',').map(Number);
  const rows = (blueprint.placements ?? blueprint.voxels).flatMap(row => {
    const asset = row.asset ?? row.material;
    if (!asset.startsWith('pack3:')) return [];
    const at = (row.at ?? [row.x, row.y, row.z]).map((value, axis) => value + expected.alignment[axis]);
    if (Math.floor(at[0] / 16) !== priorOwner[0] || Math.floor(at[2] / 16) !== priorOwner[1] ||
        runtimeSectionForY(at[1]) !== priorOwner[2]) return [];
    return [{ at, asset, orientation: row.orientation ?? 'north', ...(!certified && { authoredRoof: true }) }];
  });
  const natural = proof.natural, [x, z] = natural.owner;
  const rise = natural.top - Math.max(...rows.map(({ at }) => at[1]));
  const geometry = rows.map(({ at, ...row }) => ({ ...row, at: [at[0] + 16 * (x - priorOwner[0]), at[1] + rise, at[2] + 16 * (z - priorOwner[1])] }));
  assert.equal(geometry.length, record.tiles);
  return prepareUpperRoofWitness({ owner: natural.owner, top: natural.top, stockSha256: natural.terrainSha256, planMine, certified,
    sourceVersion: source.version, uploadBytes: natural.committedAndMetalBytes, instanced: natural.attributes,
    original: { canonicalId: source.canonicalId, sourceVersion: source.version, geometry } }, natural.seed);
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
  const roof = createPack3LiveBridge(world, storage, { allowRoofInstancing: Boolean(expected.instanced) });
  assert.deepEqual(roof.placeMany(geometry, { allowAuthoredRoofs: Boolean(expected.instanced) }), { ok: true, added: geometry.length });
  let opticalReference;
  if (expected.ordinaryInputs) {
    assert.equal(roof.runtime.chunkNeedsIndex(...expected.owner), true);
    assert.equal(roof.runtime.compactChunkMesh(...expected.owner), null);
    const original = roof.runtime.chunkMesh(...expected.owner, { maxVertices: PACK3_RUNTIME_EXPANDED_INPUT_LIMIT });
    assert.equal(original.length / 9, expected.ordinaryInputs);
    const packed = indexTerrainTriangles([original]);
    opticalReference = { sourceSha256: digestView(original), packedSha256: digestView(packed.vertices),
      indicesSha256: digestView(packed.indices), inputs: expected.ordinaryInputs };
  }
  const mesh = composeTerrainMesh(terrain, roof.runtime, new Float32Array(), null, ...expected.owner);
  const water = pack2WaterSectionVertices(world, ...expected.owner);
  const upload = { vertices: digestView(mesh.vertices), indices: digestView(mesh.indices),
    vertexBytes: mesh.vertices.byteLength, indexBytes: mesh.indices.byteLength, indexCount: mesh.indices.length };
  if (expected.instanced) {
    assert.equal(digestView(mesh.roofInstances), expected.instanced.instancesSha256);
    upload.roofInstances = digestView(mesh.roofInstances);
    upload.instanceBytes = mesh.roofInstances.byteLength;
    upload.instanceCount = expected.instanced.instances;
    upload.selector = digestView(new Float32Array([0, 1, 0, 2, 3]));
  } else {
    assert.equal(upload.vertices, expected.assembled.vertexSha256);
    assert.equal(upload.indices, expected.assembled.indexSha256);
  }
  assert.equal(validateUpperSectionGeometry(mesh.vertices, water, mesh.indices, undefined, mesh.roofInstances), expected.uploadBytes);
  const drawBounds = expected.instanced ? [veilreachUploadedBounds(mesh.vertices), roofInstanceBounds(mesh.roofInstances)] : null;
  const view = groundedRoofView(world, geometry, expected.owner, expected.top, expected.ordinaryInputs ? .5 : .18, drawBounds);
  storage.setItem(SELECTED_SEED_KEY, String(seed));
  setMountainV8Active(raw, true);
  const legacyKey = worldSlotKey(179), legacy = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
  raw.setItem(legacyKey, legacy);
  const overlay = storage.getItem(roof.key);
  assert.ok(overlay && roof.runtime.serialize() === overlay);
  const witness = { source: source.canonicalId, sourceVersion: source.sourceVersion, seed, generator: VEILREACH_GENERATOR, geometry,
    owner: expected.owner, key: runtimeMeshKey(cx, cz, section), ...view, upload, entries: [...values],
    overlayKey: roof.key, overlaySha256: upperWitnessDigest(overlay), legacyKey, legacy, requiredAssets, opticalReference,
    instanced: expected.instanced, drawBounds, certified: Boolean(expected.certified) };
  if (expected.planMine) witness.edit = prepareMineWitness(world, roof, storage, terrain, expected, geometry, overlay);
  return witness;
}

function prepareMineWitness(world, roof, storage, terrain, expected, rows, originalOverlay) {
  const [cx, cz] = expected.owner;
  const geometry = new Set(rows.map(({ at }) => at.join(',')));
  let chosen;
  for (let y = expected.top; !chosen && y >= expected.top - 6; y--) {
    for (let x = cx * 16; !chosen && x < (cx + 1) * 16; x++) for (let z = cz * 16; !chosen && z < (cz + 1) * 16; z++) {
      const player = { x: x + .5, feet: y, z: z + .5 };
      if (collides(world, player.x, y + .01, player.z) || !collides(world, player.x, y - .02, player.z)) continue;
      const eye = [player.x, y + 1.55, player.z];
      for (const { at } of rows) {
        const direction = [at[0] + .5 - eye[0], at[1] + .16 - eye[1], at[2] + .5 - eye[2]];
        const distance = Math.hypot(...direction);
        if (distance < 2 || distance > 5) continue;
        const hit = inspectBlockTarget(world, eye, direction.map(value => value / distance), 1, player);
        if (!hit.canMine || !geometry.has(hit.hit?.join(',')) || !roof.getAt(...hit.hit)) continue;
        const [dx, dy, dz] = direction;
        chosen = { stance: [x, y, z], cell: hit.hit, distance: hit.distance,
          yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), previous: hit.block };
        break;
      }
    }
  }
  assert.ok(chosen, 'No original roof cell visible within the stock mine reach');
  let mesh;
  const before = world.save();
  const result = roof.mutate({ mode: 'mine', cell: chosen.cell, rebuild() {
    mesh = composeTerrainMesh(terrain, roof.runtime, new Float32Array(), null, ...expected.owner);
  } });
  assert.deepEqual([result.ok, result.previous], [true, chosen.previous]);
  const changedOverlay = storage.getItem(roof.key);
  assert.equal(storage.getItem(roof.backupKey), originalOverlay);
  assert.deepEqual(JSON.parse(changedOverlay).entries, JSON.parse(originalOverlay).entries.filter(row => row.at.join(',') !== chosen.cell.join(',')));
  assert.deepEqual(world.save(), before);
  assert.ok(mesh.indices?.length, 'Stock edit must retain an independently attested owner draw');
  const upload = { vertices: digestView(mesh.vertices), indices: digestView(mesh.indices), vertexBytes: mesh.vertices.byteLength,
    indexBytes: mesh.indices.byteLength, indexCount: mesh.indices.length, receiptKey: '__pack3RoofEditedDraw' };
  if (mesh.roofInstances) {
    upload.roofInstances = digestView(mesh.roofInstances);
    upload.instanceBytes = mesh.roofInstances.byteLength;
    upload.instanceCount = mesh.roofInstances.length / 9;
    upload.selector = digestView(new Float32Array([0, 1, 0, 2, 3]));
  }
  const coldWorld = new Pack2LiveWorld(world.base);
  const cold = createPack3LiveBridge(coldWorld, storage, { allowRoofInstancing: true });
  assert.equal(cold.verifiedSnapshot(), changedOverlay);
  assert.equal(cold.getAt(...chosen.cell), null);
  assert.deepEqual(composeTerrainMesh(terrain, cold.runtime, new Float32Array(), null, ...expected.owner), mesh);
  return { ...chosen, upload, overlaySha256: upperWitnessDigest(changedOverlay),
    backupKey: roof.backupKey, backup: storage.getItem(roof.backupKey) };
}

// Observe the actual installed draw. The offscreen parity replay happens only after this receipt.
export function captureUpperCompactRoofDraw(expected) {
  const uploads = new WeakMap(), prefixes = new WeakMap(), prototype = WebGL2RenderingContext.prototype;
  const put = prototype.bufferData, draw = prototype.drawElements, drawInstanced = prototype.drawArraysInstanced;
  const receipt = expected.receiptKey ?? '__upperCompactRoofDraw';
  let verifiedInstanceBuffer, verifiedInstanceVao;
  if (expected.trackRetirement) {
    const deleteBuffer = prototype.deleteBuffer, deleteVao = prototype.deleteVertexArray;
    const retired = window.__pack3RoofRetired = { buffer: false, vao: false };
    prototype.deleteBuffer = function (buffer) {
      if (verifiedInstanceBuffer && buffer === verifiedInstanceBuffer) retired.buffer = true;
      return deleteBuffer.call(this, buffer);
    };
    prototype.deleteVertexArray = function (vao) {
      if (verifiedInstanceVao && vao === verifiedInstanceVao) retired.vao = true;
      return deleteVao.call(this, vao);
    };
  }
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  prototype.bufferData = function (target, value, ...options) {
    put.call(this, target, value, ...options);
    const position = target === this.ARRAY_BUFFER && value instanceof Float32Array &&
      (value.byteLength === expected.vertexBytes || expected.roofInstances && [20, expected.instanceBytes].includes(value.byteLength));
    const index = target === this.ELEMENT_ARRAY_BUFFER && value instanceof Uint16Array && value.byteLength === expected.indexBytes;
    if (position || index) {
      const buffer = this.getParameter(position ? this.ARRAY_BUFFER_BINDING : this.ELEMENT_ARRAY_BUFFER_BINDING);
      if (buffer) uploads.set(buffer, digest(value));
    }
  };
  prototype.drawElements = function (mode, count, type, offset) {
    draw.call(this, mode, count, type, offset);
    prefixes.delete(this);
    if (mode !== this.TRIANGLES || count !== expected.indexCount || type !== this.UNSIGNED_SHORT || offset || window[receipt]) return;
    const vertices = uploads.get(this.getParameter(this.ARRAY_BUFFER_BINDING));
    const indices = uploads.get(this.getParameter(this.ELEMENT_ARRAY_BUFFER_BINDING));
    if (!vertices || !indices) return;
    if (expected.roofInstances) {
      prefixes.set(this, { vertices, indices, count });
      return;
    }
    void Promise.all([vertices, indices]).then(([vertexSha256, indexSha256]) => {
      if (vertexSha256 === expected.vertices && indexSha256 === expected.indices)
        window[receipt] = { vertexSha256, indexSha256, indexCount: count };
    });
  };
  if (!expected.roofInstances) return;
  prototype.drawArraysInstanced = function (mode, start, count, instances) {
    drawInstanced.call(this, mode, start, count, instances);
    const prefix = prefixes.get(this);
    prefixes.delete(this);
    if (!prefix || window[receipt] || mode !== this.TRIANGLE_STRIP || start !== 0 ||
        count !== 5 || instances !== expected.instanceCount) return;
    const program = this.getParameter(this.CURRENT_PROGRAM);
    const atFirst = this.getAttribLocation(program, 'aFirst'), atCorner = this.getAttribLocation(program, 'aCorner');
    if (atFirst < 0 || atCorner < 0 || this.getVertexAttrib(atFirst, this.VERTEX_ATTRIB_ARRAY_DIVISOR) !== 1 ||
        this.getVertexAttrib(atCorner, this.VERTEX_ATTRIB_ARRAY_DIVISOR) !== 0) return;
    const buffer = this.getVertexAttrib(atFirst, this.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
    const vao = expected.trackRetirement ? this.getParameter(this.VERTEX_ARRAY_BINDING) : null;
    const roof = uploads.get(buffer);
    const selector = uploads.get(this.getVertexAttrib(atCorner, this.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING));
    if (!roof || !selector) return;
    void Promise.all([prefix.vertices, prefix.indices, roof, selector]).then(([vertexSha256, indexSha256, roofSha256, selectorSha256]) => {
      if (vertexSha256 === expected.vertices && indexSha256 === expected.indices &&
          roofSha256 === expected.roofInstances && selectorSha256 === expected.selector) {
        verifiedInstanceBuffer = buffer;
        verifiedInstanceVao = vao;
        window[receipt] = { vertexSha256, indexSha256, indexCount: prefix.count,
          roofSha256, selectorSha256, instanceCount: instances, inputsPerInstance: count };
      }
    });
  };
}
