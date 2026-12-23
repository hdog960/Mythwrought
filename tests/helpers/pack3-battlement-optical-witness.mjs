import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createPack3LiveBridge } from '../../src/builder-assets/pack3-live.mjs';
import { createPack3RuntimeStage, Pack3ChunkBudgetExceeded } from '../../src/builder-assets/pack3-runtime.mjs';
import { VEILREACH_GENERATOR } from '../../src/environment-ground.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { mountainV8Storage, setMountainV8Active } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../../src/seeds.mjs';
import { composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { collides, meshChunk, raycast } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from '../../tools/civilization/pinned-builder-sources.mjs';
import { upperWitnessDigest } from './upper-compact-roof-witness.mjs';

const proofPath = '../../docs/developer-checkpoints/evidence/2026-12-14/pack3-original-battlement-gates-v1245-native/exact-native.json';
const bytes = values => Buffer.from(values.buffer, values.byteOffset, values.byteLength);
const digestView = data => upperWitnessDigest(bytes(data));
const seed = 180;
const existingSection = [0, 1, 0];
const owner = [4, 4, 8];
const offset = [64, 131, 48];
const stance = [69, 140, 71], aim = [73.48, 146.7, 79.48];
const battlement = 'pack3:070';
const atOwner = ([x, y, z], [cx, cz, section]) => Math.floor(x / 16) === cx && Math.floor(z / 16) === cz &&
  runtimeSectionForY(y) === section;

export async function preparePack3BattlementWitness(builder) {
  const proofBytes = await readFile(new URL(proofPath, import.meta.url));
  const proof = JSON.parse(proofBytes);
  const caseRow = proof.verified.find(({ id }) => id === 'r3:gatehouse:desert:small:1');
  const nativeSection = caseRow.sections.find(({ key }) => key === existingSection.join(','));
  const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
  assert.deepEqual([builderHead, builderTree], [proof.builderHead, proof.builderTree]);
  const pin = sources.get(caseRow.id);
  assert.equal(pin.version, caseRow.version);
  const blueprint = await inherited.inspectBlueprint(caseRow.id, pin.version);
  assert.equal(authenticatePinnedBlueprint(blueprint, pin), caseRow.payload);
  const original = blueprint.modules.flatMap(({ cells }) => cells).filter(([, , , asset]) => asset.startsWith('pack3:'))
    .map(([x, y, z, asset, authored]) => ({ at: [x, y, z].map((value, i) => value + caseRow.phase[i]),
      asset, orientation: authored?.orientation ?? 0 }))
    .filter(({ at }) => atOwner(at, existingSection));
  assert.equal(original.length, 50);
  assert.ok(original.every(({ asset, orientation }) => asset === battlement && orientation === 0));
  const isolated = () => createPack3RuntimeStage({ seed, edits: new Map(), get: () => 0 }, { allowIndexed: true });
  const originalStage = isolated();
  assert.equal(originalStage.placeMany(original), original.length);
  const originalMesh = originalStage.compactChunkMesh(...existingSection);
  assert.deepEqual([digestView(originalMesh.vertices), digestView(originalMesh.indices)],
    [nativeSection.vertexSha256, nativeSection.indexSha256]);

  const geometry = original.map(row => ({ ...row, at: row.at.map((value, axis) => value + offset[axis]) }));
  assert.ok(geometry.every(({ at }) => atOwner(at, owner)));
  const values = new Map(), raw = {
    get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
  const storage = mountainV8Storage(raw);
  const { world } = await createMountainV8CandidateWorld(String(seed), { confirmed: true, generator: VEILREACH_GENERATOR, storage,
    factory: { databases: async () => [], open() { throw Error('Native witness does not open optional databases'); } },
    locks: { request: (name, { mode }, run) => run({ name, mode }) } });
  const originalTerrain = JSON.stringify(world.save());
  assert.deepEqual(world.save().edits, []);
  assert.ok(geometry.every(({ at }) => world.get(...at) === 0));
  const terrain = meshChunk(world, ...owner), water = pack2WaterSectionVertices(world, ...owner);
  assert.equal(terrain.byteLength, 291384);
  const bridge = createPack3LiveBridge(world, storage);
  assert.deepEqual(bridge.placeMany(geometry), { ok: true, added: geometry.length });
  const compact = bridge.runtime.compactChunkMesh(...owner);
  assert.deepEqual([compact.indices.length, compact.vertices.length / 9, compact.vertices.byteLength + compact.indices.byteLength],
    [nativeSection.raw, nativeSection.vertices, nativeSection.bytes]);
  const composed = composeTerrainMesh(terrain, bridge.runtime, new Float32Array(), null, ...owner);
  const upload = { vertices: digestView(composed.vertices), indices: digestView(composed.indices),
    vertexBytes: composed.vertices.byteLength, indexBytes: composed.indices.byteLength, indexCount: composed.indices.length,
    ownerBytes: validateUpperSectionGeometry(composed.vertices, water, composed.indices) };
  assert.equal(upload.ownerBytes, 546444);
  assert.equal(JSON.stringify(world.save()), originalTerrain);
  assert.ok(!collides(world, stance[0] + .5, stance[1] + .01, stance[2] + .5));
  assert.ok(collides(world, stance[0] + .5, stance[1] - .02, stance[2] + .5));
  const eye = [stance[0] + .5, stance[1] + 1.56, stance[2] + .5];
  const direction = aim.map((value, axis) => value - eye[axis]);
  const hit = raycast(world, eye, direction, Math.hypot(...direction) + .2);
  assert.ok(geometry.some(({ at }) => at.join(',') === hit?.hit.join(',')));

  const save = storage.getItem(bridge.key);
  assert.equal(save, bridge.runtime.serialize());
  const blocked = isolated(), beforeRefusal = blocked.serialize();
  const used = new Set(geometry.map(({ at }) => at.join(',')));
  const overBudget = [...geometry];
  for (let x = owner[0] * 16; x < (owner[0] + 1) * 16 && overBudget.length < 57; x++) {
    for (let z = owner[1] * 16; z < (owner[1] + 1) * 16 && overBudget.length < 57; z++) {
      const at = [x, 146, z];
      if (!used.has(at.join(','))) overBudget.push({ at, asset: battlement, orientation: 0 });
    }
  }
  assert.equal(overBudget.length, 57);
  assert.throws(() => blocked.placeMany(overBudget), Pack3ChunkBudgetExceeded);
  assert.equal(blocked.serialize(), beforeRefusal);
  const control = { inputs: 57 * 426, count: overBudget.length, section: owner.join(','), unchanged: true };
  storage.setItem(SELECTED_SEED_KEY, String(seed));
  setMountainV8Active(raw, true);
  const legacyKey = worldSlotKey(179), legacy = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
  raw.setItem(legacyKey, legacy);
  return { source: { id: caseRow.id, version: pin.version, payload: caseRow.payload, builderHead, builderTree,
    nativeProofSha256: upperWitnessDigest(proofBytes), phase: caseRow.phase, originalSection: existingSection },
    phaseOffset: offset, worldSeed: seed, generator: VEILREACH_GENERATOR, owner, key: runtimeMeshKey(...owner), stance, aim,
    geometry, overBudget, control, upload, nativeSection, baseTerrainSha256: digestView(terrain), entries: [...values],
    legacyKey, legacy, overlayKey: bridge.key, overlaySha256: upperWitnessDigest(save), runtimeSha256: proof.candidateRuntimeSha256 };
}
