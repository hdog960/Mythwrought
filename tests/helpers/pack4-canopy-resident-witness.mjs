import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createManual14SavedBridge, MANUAL14_STORAGE_PREFIX } from '../../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey, meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createManualFivePackLiveBuilder } from '../../src/builder-assets/manual-five-pack-live.mjs';
import { VEILREACH_GENERATOR } from '../../src/environment-ground.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { mountainV8Storage, setMountainV8Active } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../../src/seeds.mjs';
import { composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { BLOCK, collides, meshChunk, raycast } from '../../src/voxel.mjs';
import { runtimeMeshKey } from '../../src/world-height.mjs';
import { admitUpperGpuBatch } from '../../src/world-height-budget.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from '../../tools/civilization/pinned-builder-sources.mjs';

export const canopyResidentDigest = data => createHash('sha256').update(data).digest('hex');
const viewDigest = array => canopyResidentDigest(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
const evidencePath = '../../docs/developer-checkpoints/evidence/2026-12-14/switchback-small-v1244-pack4-opaque-native.json';

function groundedCanopyView(world, cells, [cx, cz]) {
  const original = new Set(cells.map(({ at }) => at.join(',')));
  const [minX, minZ] = [cx * 16, cz * 16];
  const top = cells[0].at[1];
  const options = [];
  for (let feet = top - 5; feet <= top + 4; feet++) {
    for (let x = minX; x < minX + 16; x++) for (let z = minZ; z < minZ + 16; z++) {
      if (original.has([x, feet, z].join(','))) continue;
      if (collides(world, x + .5, feet + .01, z + .5) || !collides(world, x + .5, feet - .02, z + .5)) continue;
      const eye = [x + .5, feet + 1.56, z + .5];
      const aimPoints = cells.flatMap(({ at: [qx, qy, qz] }) => [[qx + .5, qy + .84, qz + .46], [qx + .5, qy + .76, qz + .18]]);
      const rays = aimPoints.flatMap(aim => {
        const direction = aim.map((value, axis) => value - eye[axis]), reach = Math.hypot(...direction);
        if (reach < 3 || reach > 12) return [];
        const hit = raycast(world, eye, direction, reach + .2);
        return original.has(hit?.hit.join(',')) ? [{ hit: hit.hit, aim, distance: hit.distance }] : [];
      });
      const visibleCells = new Set(rays.map(({ hit }) => hit.join(','))).size;
      if (visibleCells > 0) options.push({ stance: [x, feet, z], angle: rays[Math.floor(rays.length / 2)].aim,
        rayHits: rays.length, visibleCells });
    }
  }
  options.sort((a, b) => b.visibleCells - a.visibleCells || b.rayHits - a.rayHits);
  assert.ok(options[0]?.visibleCells >= 4, 'The untouched owner has no grounded visible canopy view');
  return options[0];
}

export async function preparePack4CanopyResident(builder) {
  const bytes = await readFile(new URL(evidencePath, import.meta.url));
  const proof = JSON.parse(bytes);
  const { phase, sections: [originalSection] } = proof.verified[0];
  const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
  assert.deepEqual([builderHead, builderTree], [proof.builderHead, proof.builderTree]);
  const pin = sources.get(proof.id);
  assert.equal(pin.version, proof.version);
  const blueprint = await inherited.inspectBlueprint(proof.id, pin.version);
  assert.equal(authenticatePinnedBlueprint(blueprint, pin), proof.payload);
  const rows = blueprint.voxels.filter(({ x, y, z, material }) => /^pack[14]:/.test(material) &&
    manual14ChunkKey([x + phase[0], y + phase[1], z + phase[2]]) === originalSection.key)
    .map(({ x, y, z, material, orientation = 0 }) => {
      assert.equal(material, 'pack4:062');
      const shape = resolveManualFivePackAsset(material, { orientation });
      return { at: [x + phase[0], y + phase[1], z + phase[2]], asset: material,
        numericId: shape.numericId, sourcePack: shape.sourcePack, orientation: shape.orientation, variant: shape.variant, shape };
    });
  assert.equal(rows.length, originalSection.originalCells);
  const reference = meshManual14Chunk({ entries: () => rows }, ...originalSection.coords).packedOpaque;
  assert.equal(viewDigest(reference.vertices), originalSection.vertexSha256);
  assert.equal(viewDigest(reference.indices), originalSection.indexSha256);
  const owner = [3, -1, 6], offset = [46, 85, -20], seed = 180;
  const key = runtimeMeshKey(...owner);
  const geometry = rows.map(({ at, asset, numericId, orientation }) => ({
    at: at.map((value, axis) => value + offset[axis]), asset, numericId, orientation,
  }));
  assert.ok(geometry.every(row => manual14ChunkKey(row.at) === owner.join(',')));
  geometry.sort((a, b) => a.at[2] - b.at[2] || a.at[0] - b.at[0]);
  const removed = geometry[0];

  const values = new Map(), raw = {
    get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
  const storage = mountainV8Storage(raw);
  const { world } = await createMountainV8CandidateWorld(String(seed), { confirmed: true, generator: VEILREACH_GENERATOR, storage,
    factory: { databases: async () => [], open() { throw Error('Native witness does not open optional databases'); } },
    locks: { request: (name, { mode }, run) => run({ name, mode }) } });
  storage.setItem(SELECTED_SEED_KEY, String(seed));
  setMountainV8Active(raw, true);
  const legacyKey = worldSlotKey(179), legacy = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
  raw.setItem(legacyKey, legacy);
  const initialEntries = [...values];
  const base = JSON.stringify(world.save());
  assert.equal(world.save().schema, 1);
  assert.deepEqual(world.save().edits, []);
  assert.ok(geometry.every(({ at }) => world.get(...at) === BLOCK.AIR));
  const z = Math.max(...geometry.map(({ at }) => at[2])) + 1;
  const backing = geometry.filter(({ at }) => at[2] === z - 1).map(({ at: [x, y] }) => ({
    at: [x, y, z], block: world.get(x, y, z), root: world.get(x, y - 1, z),
  }));
  assert.equal(backing.length, 5);
  assert.deepEqual(backing.map(({ block, root }) => [block, root]), Array.from({ length: 5 }, () => [3, 3]));
  const terrain = meshChunk(world, ...owner), water = pack2WaterSectionVertices(world, ...owner);
  const terrainHash = viewDigest(terrain);
  assert.equal(terrain.byteLength, 311904);
  const draw = (active) => {
    const fittings = meshManual14Chunk(active.layer, ...owner);
    const packedOpaque = fittings.packedOpaque;
    assert.ok(packedOpaque && fittings.opaque.length === 0 && fittings.transparent.length === 0);
    const { vertices, indices } = composeTerrainMesh(terrain, null, fittings.opaque, null, ...owner, packedOpaque);
    assert.equal(vertices, terrain);
    const { bytes, owners } = admitUpperGpuBatch(new Map(), [{ key, section: owner[2], vertices, water, indices, packedOpaque }]);
    assert.equal(owners, 1);
    return { vertices: viewDigest(packedOpaque.vertices), indices: viewDigest(packedOpaque.indices),
      vertexBytes: packedOpaque.vertices.byteLength, indexBytes: packedOpaque.indices.byteLength,
      indexCount: packedOpaque.indices.length, ownerBytes: bytes, saveSha256: canopyResidentDigest(active.lastRaw) };
  };
  let bridge = createManual14SavedBridge(world, storage, { allowCompactPack1: true });
  world.manual14Layer = bridge.layer;
  world.manual14Collision = body => bridge.collision(body);
  const live = createManualFivePackLiveBuilder({ getWorld: () => world, getManual14: () => bridge,
    getPack3: () => null, getPlayer: () => ({ x: 0, feet: 101, z: 0 }), canEdit: () => true, storage });
  const result = live.placeManual14Batch(geometry);
  assert.deepEqual(result, { ok: true, kind: 'pack1-pack4-atomic-batch', count: 25,
    sourceExact: true, verifiedSave: true, worldSchema: 1 });
  const initial = draw(bridge), initialSave = bridge.lastRaw;
  assert.equal(initial.vertexBytes + initial.indexBytes, originalSection.bytes);
  assert.equal(initial.indexCount, originalSection.inputs);
  const view = groundedCanopyView(world, geometry, owner);
  const away = [95, 146, 64];
  assert.ok(!collides(world, away[0] + .5, away[1] + .01, away[2] + .5));
  assert.ok(collides(world, away[0] + .5, away[1] - .02, away[2] + .5));
  assert.equal(bridge.remove(removed.at).ok, true);
  const reduced = draw(bridge);
  assert.equal(reduced.indexCount, 16416);
  assert.equal(storage.getItem(bridge.key + ':previous-good'), initialSave);
  assert.equal(live.placeManual14Batch([removed]).ok, true);
  const replaced = draw(bridge);
  assert.equal(bridge.lastRaw, initialSave);
  assert.notEqual(replaced.vertices, initial.vertices);
  const cold = openM2World(storage, planM2WorldChoice(String(seed))).world;
  assert.equal(JSON.stringify(cold.save()), base);
  assert.equal(viewDigest(meshChunk(cold, ...owner)), terrainHash);
  bridge = createManual14SavedBridge(cold, storage, { allowCompactPack1: true });
  assert.equal(bridge.blocked, null);
  assert.equal(bridge.layer.size(), 25);
  assert.deepEqual(draw(bridge), initial);
  assert.equal(raw.getItem(legacyKey), legacy);
  assert.equal(JSON.stringify(world.save()), base);
  return { source: { id: proof.id, version: pin.version, payload: proof.payload, builderHead, builderTree,
    originalSection, phase, nativeProof: canopyResidentDigest(bytes) }, generator: VEILREACH_GENERATOR, seed,
    offset, owner, key, geometry, backing, ...view, away, removed: removed.at, initial, reduced, replaced,
    terrain: { vertices: terrainHash, bytes: terrain.byteLength, waterBytes: water.byteLength, unchanged: true },
    initialEntries, legacyKey, legacy, overlayKey: MANUAL14_STORAGE_PREFIX + seed };
}
