import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createManual14Layer, MANUAL14_FORMAT, MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey, meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { saveConstructionPair } from '../../src/persistence.mjs';
import { combineTerrainVertices, composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { meshChunk } from '../../src/voxel.mjs';
import { admitUpperGpuBatch, createUpperBatchBuilder } from '../../src/world-height-budget.mjs';
import { runtimeMeshKey } from '../../src/world-height.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const sourceVersion = '59c215db9107fc762b410508a2b8c32cee8ef1d05a5dfe42c167f520edf8921c';
const canonicalId = 'r3a:carpenter:mountain:large:2';
const expectedSourceBlob = '1843380e6599b4c635d027f088f6726f0cdbe657';
const origin = [-48, 20, -64];
const crate = [-5, 22, -20];
const count = 2055;
const maxEdits = 32;
const format = 'mythwrought.prototype.manual14.carpenter.v1';
const recipeUrl = new URL('../../tests/fixtures/manual14-carpenter-pilot-source.json', import.meta.url);
const recipeSha256 = 'e750c56b0e9c5c52f2e88904f62af884d0140470eff410dbd714e5492eade639';
const sha = raw => createHash('sha256').update(raw).digest('hex');
export const manual14PilotKey = seed => format + ':' + seed;
const assetRow = (at, asset, numericId, variant) => ({ at, asset, numericId, orientation: 0, ...(variant && { variant }) });
const foundationRow = at => assetRow(at, 'pack1:002', 10, 'lower');
const crateRow = () => assetRow([...crate], 'pack4:057', 170, null);
const coordinate = at => Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger);
const sameCell = (a, b) => a.every((value, axis) => value === b[axis]);
const orderCell = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** Build the offline recipe from the exact authenticated Builder version. */
export async function compileCarpenterPilotRecipe(builder) {
  const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
  const source = sources.get(canonicalId);
  assert.equal(source.version, sourceVersion);
  assert.equal(source.sourceBlob, expectedSourceBlob);
  const { blueprint } = await readPinnedBlueprint(inherited, source);
  const cells = blueprint.modules.flatMap(module => module.cells);
  assert.equal(cells.length, 8649);
  assert.ok(cells.some(([x, y, z, asset]) => x === 43 && y === 1 && z === 44 && asset === 'pack2:013'));
  const sections = new Map(), occupied = new Set(), exactRows = [];
  for (const [x, y, z, asset, options] of cells) {
    if (!/^pack[14]:/.test(asset)) continue;
    const at = [x + origin[0], y + origin[1], z + origin[2]];
    assert.ok(!occupied.has(at.join(',')));
    occupied.add(at.join(','));
    const shape = resolveManualFivePackAsset(asset, { orientation: options?.orientation ?? 0,
      variant: options?.variant ?? null, state: options?.state ?? {} });
    exactRows.push([at, shape.numericId, shape.orientation, shape.variant]);
    const section = manual14ChunkKey(at);
    if (!sections.has(section)) sections.set(section, { foundation: [], crate: false });
    const page = sections.get(section);
    if (asset === 'pack1:002') {
      assert.deepEqual([at[1], shape.numericId, shape.orientation, shape.variant, shape.supportPolicy],
        [origin[1], 10, 0, 'lower', 'none']);
      page.foundation.push(at);
    } else {
      assert.equal(asset, 'pack4:057');
      assert.deepEqual(at, crate);
      assert.deepEqual([shape.numericId, shape.orientation, shape.variant, shape.supportOffsets], [170, 0, null, [[0, -1, 0]]]);
      page.crate = true;
    }
  }
  assert.equal(occupied.size, count);
  const pages = [...sections].sort(([a], [b]) => a.localeCompare(b)).map(([key, page]) => {
    const runs = [];
    for (const [x, , z] of page.foundation.sort(orderCell)) {
      const last = runs.at(-1);
      if (last && last[0] === x && last[1] + last[2] === z) last[2]++;
      else runs.push([x, z, 1]);
    }
    return { key, runs, crate: page.crate };
  });
  const authoredRowsSha256 = sha(JSON.stringify(exactRows.sort(([a], [b]) => orderCell(a, b))));
  return { canonicalId, sourceVersion, builderHead, builderTree, sourceBlob: expectedSourceBlob, origin, count, authoredRowsSha256, pages };
}

function recipeCell(pages, at) {
  const page = pages.get(manual14ChunkKey(at));
  if (!page) return null;
  if (page.crate && sameCell(at, crate)) return crateRow();
  const [x, y, z] = at;
  return y === origin[1] && page.runs.some(([rx, start, length]) => rx === x && z >= start && z < start + length)
    ? foundationRow([...at]) : null;
}

function sourceRows(page, changes) {
  const rows = [];
  const add = row => {
    const edit = changes.get(row.at.join(','));
    if (edit === 'rotate-east') rows.push({ ...row, orientation: 1 });
    else if (edit !== 'remove') rows.push(row);
  };
  for (const [x, start, length] of page.runs) {
    for (let dz = 0; dz < length; dz++) add(foundationRow([x, origin[1], start + dz]));
  }
  if (page.crate) add(crateRow());
  return rows;
}

function stageSection(world, residentChunks, page, edits, previousEdits = null) {
  const [cx, cz, section] = page.key.split(',').map(Number);
  const legacy = world.manual14Layer?.entriesInSection(cx, cz, section) ?? [];
  const rows = edits => [...legacy, ...sourceRows(page, new Map(edits.map(({ at, op }) => [at.join(','), op])))];
  const entries = rows(edits), previous = previousEdits && rows(previousEdits);
  if (entries.length + (previous?.length ?? 0) > MANUAL14_MAX_CELLS)
    throw new RangeError('Prototype staging exceeds the existing Manual 1/4 cell budget');
  const projection = {
    seed: world.seed, get: world.get.bind(world), pack3Runtime: world.pack3Runtime, pack5Layer: world.pack5Layer,
    getPack2State: world.getPack2State?.bind(world), rotationAt: world.rotationAt?.bind(world),
    ownsForgottenDepthsConstructionCell: world.ownsForgottenDepthsConstructionCell?.bind(world),
  };
  const layer = createManual14Layer(projection, { allowCompactPack1: true,
    externalBacking: at => manual14ChunkKey(at) !== page.key &&
      Boolean(world.manual14Layer?.get(at)?.shape.collisionBoxes.length) });
  if (previous) layer.restore({ format: MANUAL14_FORMAT, seed: world.seed, entries: previous });
  layer.restore({ format: MANUAL14_FORMAT, seed: world.seed, entries });

  const key = runtimeMeshKey(cx, cz, section);
  const fittings = meshManual14Chunk(layer, cx, cz, section);
  const terrain = meshChunk(world, cx, cz, section);
  const { vertices, indices } = composeTerrainMesh(terrain, world.pack3Runtime, fittings.opaque,
    world.pack5Layer?.upperMesh(key), cx, cz, section);
  const water = combineTerrainVertices(pack2WaterSectionVertices(world, cx, cz, section), fittings.transparent);
  const staged = createUpperBatchBuilder(() => true);
  staged.add({ key, cx, cz, section, vertices, indices, water });
  return { layer, gpu: admitUpperGpuBatch(residentChunks, staged.finish()) };
}

const seal = state => JSON.stringify({ state, checksum: sha(JSON.stringify(state)) });
const generatorFor = world => (world.base?.generationProfile ?? world.generationProfile)?.generator ?? 'legacy-schema-1';

/** Explicit offline-only owner. Nothing in the game imports this experiment. */
export async function openManual14CarpenterPilot(world, storage, { residentChunks = new Map() } = {}) {
  assert.ok(Number.isSafeInteger(world?.seed) && typeof world.get === 'function');
  assert.ok(['getItem', 'setItem', 'removeItem'].every(method => typeof storage?.[method] === 'function'));
  assert.ok(residentChunks instanceof Map);
  const rawRecipe = await readFile(recipeUrl);
  assert.equal(sha(rawRecipe), recipeSha256, 'Original carpenter prototype recipe changed');
  const recipe = JSON.parse(rawRecipe);
  const pages = new Map(recipe.pages.map(page => [page.key, page]));
  const { seed } = world, generator = generatorFor(world);
  assert.ok(typeof generator === 'string' && generator.length > 0 && generator.length <= 128);
  const stateFor = (generation, edits) => ({ format, seed, generator, canonicalId, sourceVersion,
    recipeSha256, origin, generation, edits });
  const key = manual14PilotKey(seed), backupKey = key + ':previous-good';
  const read = () => [storage.getItem(key), storage.getItem(backupKey)];
  const normalEdits = edits => {
    assert.ok(Array.isArray(edits) && edits.length <= maxEdits, 'Prototype edit budget exceeded');
    const normalized = edits.map(({ at, op }) => {
      assert.ok(coordinate(at), 'Invalid prototype edit coordinate');
      const row = recipeCell(pages, at);
      assert.ok(row && (op === 'remove' || op === 'rotate-east' && row.numericId === 170), 'Edit is outside the exact source policy');
      return { at: [...at], op };
    }).sort((a, b) => orderCell(a.at, b.at));
    assert.equal(new Set(normalized.map(({ at }) => at.join(','))).size, normalized.length);
    return normalized;
  };
  function decode(raw) {
    if (raw === null) return null;
    try {
      if (typeof raw !== 'string' || raw.length > 4096) return null;
      const { state } = JSON.parse(raw);
      if (!Number.isSafeInteger(state?.generation) || state.generation < 0) return null;
      const expected = stateFor(state.generation, normalEdits(state.edits));
      return seal(expected) === raw ? expected : null;
    } catch { return null; }
  }
  let slots = read(), state = decode(slots[0]), writeBlocked = false;

  const previousGood = decode(slots[1]);
  if (state && slots[1] !== null && (!previousGood || previousGood.generation > state.generation ||
      previousGood.generation === state.generation && slots[1] !== slots[0]))
    throw Error('Prototype previous-good generation is invalid or ambiguous');
  const source = state ? 'primary' : slots.every(raw => raw === null) ? 'new' : 'previous-good';
  if (source === 'previous-good') {
    state = previousGood;
    if (!state) throw Error('No verified prototype save generation');
  } else state ??= stateFor(0, []);
  const verifyWorld = () => {
    if (world.seed !== seed || generatorFor(world) !== generator) throw Error('Prototype world identity changed');
  };
  const current = () => {
    verifyWorld();
    if (writeBlocked) throw Error('Reopen the prototype after an unverified rollback');
    if (source === 'previous-good') throw Error('Recovered prototype is read-only until its primary is restored');
    assert.deepEqual(read(), slots, 'Prototype save generation changed');
  };
  function commit(next) {
    current();
    const raw = seal(next);
    if (raw.length > 4096) throw RangeError('Prototype serialized edit budget exceeded');
    try {
      saveConstructionPair(storage, { key, backupKey, previous: slots[0], next: raw, allowWritePrefix: true,
        staleSave: 'Prototype save generation changed', backupMismatch: 'Prototype previous-good readback failed',
        primaryMismatch: 'Prototype primary readback failed', rollbackUnverified: 'Prototype rollback could not be verified' });
    } catch (error) {
      // Equal slots can reappear after another writer recovers. Only a new
      // open can authorize writes after this handle lost rollback authority.
      if (error.rollbackVerified === false) writeBlocked = true;
      throw error;
    }
    slots = [raw, slots[0] ?? slots[1]];
    state = next;
  }

  return Object.freeze({
    source,
    sectionKeys: Object.freeze([...pages.keys()]),
    snapshot: () => structuredClone(state),
    initialize() {
      current();
      assert.equal(slots[0], null, 'Prototype is already initialized');
      for (const page of pages.values()) stageSection(world, residentChunks, page, state.edits);
      commit(state);
    },
    readSection(cx, cz, section) {
      verifyWorld();
      assert.ok([cx, cz, section].every(Number.isSafeInteger), 'Invalid prototype section coordinates');
      const page = pages.get([cx, cz, section].join(','));
      if (!page) return null;
      const { layer, gpu } = stageSection(world, residentChunks, page, state.edits);
      return { entries: layer.snapshot().entries, gpu };
    },
    readCell(at) {
      verifyWorld();
      assert.ok(coordinate(at), 'Invalid prototype cell coordinates');
      const page = pages.get(manual14ChunkKey(at));
      if (!page) return null;
      const { layer } = stageSection(world, residentChunks, page, state.edits);
      const entry = layer.get(at);
      return entry && { asset: entry.asset, numericId: entry.numericId, orientation: entry.orientation, variant: entry.variant,
        at: [...entry.at], selection: entry.shape.selectionBoxes, collision: entry.shape.collisionBoxes };
    },
    edit(at, op, { playerBody = null } = {}) {
      current();
      assert.notEqual(slots[0], null, 'Initialize the original prototype before editing');
      assert.ok(coordinate(at) && recipeCell(pages, at), 'Edit must address an original cell');
      const previous = state.edits.filter(edit => !sameCell(edit.at, at));
      const edits = normalEdits(op === 'restore' ? previous : [...previous, { at, op }]);
      if (JSON.stringify(edits) === JSON.stringify(state.edits)) return false;
      const { layer } = stageSection(world, residentChunks, pages.get(manual14ChunkKey(at)), edits, state.edits);
      if (playerBody && layer.collision(playerBody)) throw Error('Prototype edit intersects the player');
      assert.ok(state.generation < Number.MAX_SAFE_INTEGER, 'Prototype generation exhausted');
      commit(stateFor(state.generation + 1, edits));
      return true;
    },
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [builder, ...extra] = process.argv.slice(2);
  assert.ok(builder && extra.length === 0, 'Supply the exact read-only Builder checkout');
  console.log(JSON.stringify(await compileCarpenterPilotRecipe(builder)));
}
