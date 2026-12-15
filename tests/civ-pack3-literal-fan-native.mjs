import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { createPack3RuntimeStage, meshPack3PhysicalAsset, pack3HasFullRoofUnderlay, Pack3ChunkBudgetExceeded, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  PACK3_RUNTIME_INDEX_INPUT_LIMIT, validatePack3ChunkVertexBudget } from '../src/builder-assets/pack3-runtime.mjs';
import { compactPack3LiteralSurface, COMPACT_PACK3_ROOF_MATERIAL, PACK3_LITERAL_ROOF_CODE_SCALE,
  PACK3_LITERAL_ROOF_TAG } from '../src/builder-assets/pack3-roof-compaction.mjs';
import { removeHiddenRoofUnderlayFaces, touchingRoofUnderlays } from '../src/builder-assets/pack3-roof-contact.mjs';
import { runtimeMeshKey, runtimeSectionBounds, runtimeSectionForY } from '../src/world-height.mjs';
import { VEILREACH_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { meshChunk } from '../src/voxel.mjs';
import { admitUpperGpuBatch, UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from '../src/world-height-budget.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';

const [builder, archivedScreen, output, ...rest] = process.argv.slice(2);
assert.ok(builder && archivedScreen && output && !rest.length,
  'Pass the pinned Builder checkout, the published six-source neighbor-screen gzip and a fresh output.');
const limits = { indices: PACK3_RUNTIME_INDEX_INPUT_LIMIT, vertices: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  bytes: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 36 };
const restart = 0xffff;
const fields = 9;
const facesToCheck = new Map([
  ['r1:house:enchanted-forest:small:006', true],
  ['r1:house:snow:small:006', true],
  ['r1:house:temperate:small:006', true],
  ['r1:house:temperate:small:005', true],
  ['r1:house:temperate:small:007', false],
]);
const hash = () => createHash('sha256');
const bytes = data => Buffer.from(data.buffer, data.byteOffset, data.byteLength);

function encodeFan(triangles) {
  const fans = new Uint16Array(triangles.length / 6 * 5);
  assert.equal(triangles.length % 6, 0);
  for (let i = 0, out = 0; i < triangles.length; i += 6) {
    assert.equal(triangles[i], triangles[i + 3]);
    fans[out++] = triangles[i];
    fans[out++] = triangles[i + 1];
    fans[out++] = triangles[i + 2];
    fans[out++] = triangles[i + 5];
    fans[out++] = restart;
  }
  return fans;
}

function expandFan(fans, triangleInputs) {
  const triangles = new Uint16Array(triangleInputs);
  let origin, previous, output = 0, vertices = 0, restarts = 0;
  for (const index of fans) {
    if (index === restart) {
      assert.equal(vertices, 4);
      vertices = 0;
      restarts++;
      continue;
    }
    if (vertices === 0) origin = index;
    if (vertices >= 2) {
      triangles[output++] = origin;
      triangles[output++] = previous;
      triangles[output++] = index;
    }
    previous = index;
    vertices++;
  }
  assert.equal(vertices, 0);
  assert.equal(output, triangleInputs);
  assert.equal(restarts, triangleInputs / 6);
  return { triangles, restarts };
}

// Decode the currently shipped literal material's observable per-triangle inputs.
function expandLiteral(vertices, indices) {
  const original = new Float32Array(indices.length * fields);
  for (const [i, index] of indices.entries()) {
    const point = index * fields, start = i * fields;
    const last = indices[i + 2 - i % 3] * fields;
    const mat = vertices[point + 8];
    assert.equal(Math.floor(mat), COMPACT_PACK3_ROOF_MATERIAL);
    const tag = (mat - COMPACT_PACK3_ROOF_MATERIAL - PACK3_LITERAL_ROOF_TAG) * PACK3_LITERAL_ROOF_CODE_SCALE;
    assert.ok(Number.isInteger(tag) && tag >= 0 && tag < 64);
    original.set(vertices.subarray(point, point + 3), start);
    original.set(vertices.subarray(last + 3, last + 6), start + 3);
    for (let axis = 0; axis < 2; axis++) {
      const channel = vertices[last + 6 + axis];
      assert.ok(Number.isInteger(channel) && channel >= 0 && channel < 12);
      original[start + 6 + axis] = ((tag >> (channel >> 1)) & 1) ^ (channel & 1);
    }
    original[start + 8] = 3;
  }
  return original;
}

const t0 = performance.now();
const screenBytes = await readFile(archivedScreen);
const screen = JSON.parse(gunzipSync(screenBytes));
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
assert.deepEqual([builderHead, builderTree], [screen.builderHead, screen.builderTree]);
const results = [];
const empty = new Float32Array();
const makeOwner = () => createPack3RuntimeStage({ seed: 180, edits: new Map(), get: () => 0 }, { allowIndexed: true });
const tilePlans = new Map();
let natural;
for (const [id, expectedFit] of facesToCheck) {
  const source = sources.get(id);
  const previous = screen.results.find(row => row.id === id);
  assert.equal(previous.version, source.version);
  assert.equal(previous.metrics.current.alignmentsWithinRawLimit, 0);
  const origin = previous.metrics.current.alignment;
  const { blueprint } = await readPinnedBlueprint(inherited, source);
  const roof = (blueprint.placements ?? blueprint.voxels).flatMap(row => {
    const asset = row.asset ?? row.material;
    if (!asset.startsWith('pack3:')) return [];
    const at = row.at ?? [row.x, row.y, row.z];
    return [{ asset, at: at.map((coord, axis) => coord + origin[axis]), yaw: row.orientation ?? 'north', authoredRoof: true }];
  });
  assert.equal(roof.length, previous.originalRoofCells);
  const records=roof.map(({ yaw, ...row }) => ({ ...row, orientation: yaw }));
  const owner=makeOwner(), cold=makeOwner();
  let ownerRefusal, snapshotSha256;
  if (expectedFit) {
    validatePack3ChunkVertexBudget(records, { allowIndexed: true });
    assert.equal(owner.placeMany(records,{allowAuthoredRoofs:true}),roof.length);
    const saved=owner.serialize();
    snapshotSha256=hash().update(saved).digest('hex');
    assert.equal(cold.restore(saved),roof.length);
    assert.equal(cold.serialize(),saved);
    for(const {at} of records) {
      assert.ok(owner.readShape(...at));
      assert.deepEqual(cold.readShape(...at),owner.readShape(...at));
    }
  } else {
    assert.throws(() => validatePack3ChunkVertexBudget(records,{allowIndexed:true}),
      error=>error instanceof Pack3ChunkBudgetExceeded);
    const saved=owner.serialize();
    assert.throws(() => owner.placeMany(records,{allowAuthoredRoofs:true}), error=>{
      if(!(error instanceof Pack3ChunkBudgetExceeded))return false;
      ownerRefusal=error.sectionKey;
      return true;
    });
    assert.equal(owner.serialize(),saved);
  }
  const groups = new Map();
  for (const row of roof) {
    const [x, y, z] = row.at;
    const section = [Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y)].join(',');
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(row);
  }
  const aggregate = { indices: 0, vertices: 0, bytes: 0 };
  const sections = [];
  for (const [section, entries] of [...groups].sort()) {
    entries.sort(({ at: a }, { at: b }) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const contacts = touchingRoofUnderlays(entries, pack3HasFullRoofUnderlay);
    const packedParts = [];
    let literalInputs = 0, indexCount = 0, vertexCount = 0;
    for (const row of entries) {
      const contact = contacts.get(row) ?? 0;
      const key = [row.asset, row.yaw, contact].join(':');
      if (!tilePlans.has(key)) {
        const raw = meshPack3PhysicalAsset(row.asset, row.yaw, true).vertices;
        const visible = contact ? removeHiddenRoofUnderlayFaces(raw, contact) : raw;
        const packed = compactPack3LiteralSurface(visible);
        const fans = encodeFan(packed.indices);
        tilePlans.set(key, { raw: visible, packed, fans });
      }
      const tile = tilePlans.get(key);
      packedParts.push({ at: row.at, ...tile });
      literalInputs += tile.packed.indices.length;
      indexCount += tile.fans.length;
      vertexCount += tile.packed.vertices.length / fields;
    }
    assert.ok(vertexCount < restart);
    const vbo = new Float32Array(vertexCount * fields), ebo = new Uint16Array(indexCount);
    const original = hash();
    let vertexOffset = 0, indexOffset = 0;
    for (const { at, raw, packed, fans } of packedParts) {
      const start = vertexOffset * fields;
      vbo.set(packed.vertices, start);
      const reference = raw.slice();
      for (let i = 0; i < reference.length; i += fields)
        for (let axis = 0; axis < 3; axis++) reference[i + axis] += at[axis];
      for (let i = start; i < start + packed.vertices.length; i += fields)
        for (let axis = 0; axis < 3; axis++) vbo[i + axis] += at[axis];
      for (const index of fans) ebo[indexOffset++] = index === restart ? restart : index + vertexOffset;
      vertexOffset += packed.vertices.length / fields;
      original.update(bytes(reference));
    }
    assert.equal(vertexOffset, vertexCount);
    assert.equal(indexOffset, indexCount);
    const { triangles, restarts } = expandFan(ebo, literalInputs);
    const originalSha256 = original.digest('hex');
    const expandedSha256 = hash().update(bytes(expandLiteral(vbo, triangles))).digest('hex');
    assert.equal(expandedSha256, originalSha256);
    const sectionSize = { indices: ebo.length, vertices: vertexCount, bytes: vbo.byteLength + ebo.byteLength };
    for (const field of Object.keys(limits)) aggregate[field] = Math.max(aggregate[field], sectionSize[field]);
    let actualFan = false;
    if(expectedFit){
      const coordinates=section.split(',').map(Number);
      const warm=composeTerrainMesh(empty,owner,empty,null,...coordinates);
      const reopened=composeTerrainMesh(empty,cold,empty,null,...coordinates);
      assert.deepEqual(reopened,warm);
      actualFan=warm.fanIndexOffset===0;
      assert.equal(actualFan,literalInputs>limits.indices);
      if(actualFan){
        assert.deepEqual(warm.vertices,vbo);
        assert.deepEqual(warm.indices,ebo);
        const saved=owner.serialize(),at=entries[0].at;
        const record=records.find(row=>row.at===at), shape=owner.readShape(...at);
        assert.ok(owner.remove(at));
        assert.equal(owner.readShape(...at),null);
        assert.doesNotThrow(()=>composeTerrainMesh(empty,owner,empty,null,...coordinates));
        assert.equal(owner.placeMany([record],{allowAuthoredRoofs:true}),1);
        assert.deepEqual(owner.readShape(...at),shape);
        assert.equal(owner.serialize(),saved);
        assert.deepEqual(composeTerrainMesh(empty,owner,empty,null,...coordinates),warm);
        if(id==='r1:house:enchanted-forest:small:006'){
          assert.equal(natural,undefined);
          natural=verifyNaturalFan(entries,coordinates);
        }
      }
    }
    sections.push({ section, cells: entries.length, literalInputs, restarts, actualFan, ...sectionSize, originalSha256,
      expandedSha256, vboSha256: hash().update(bytes(vbo)).digest('hex'), eboSha256: hash().update(bytes(ebo)).digest('hex') });
  }
  assert.equal(Math.max(...sections.map(({ literalInputs }) => literalInputs)), previous.metrics.current.minimum);
  const fitsAllSections = Object.keys(limits).every(field => aggregate[field] <= limits[field]);
  assert.equal(fitsAllSections, expectedFit, id);
  if(expectedFit)assert.ok(sections.some(({actualFan})=>actualFan));
  results.push({ id, version: source.version, origin, ownerRefusal, snapshotSha256, roofCells: roof.length, fitsAllSections,
    sectionMaxima: aggregate, sections });
}

await writeFile(output, JSON.stringify({ scope: 'Exact pure Pack 3 owner placement, combined native roof buffers, edit and cold recovery. No receiver terrain or GPU execution.',
  builderHead, builderTree, limits, rawScreenArchiveSha256: hash().update(screenBytes).digest('hex'),
  restartIndex: restart, elapsedMs: Math.round(performance.now() - t0), natural, results }, null, 2) + '\n', { flag: 'wx' });

function verifyNaturalFan(entries, [fromX, fromZ]) {
  const seed=180, owner=[2,1,6], section=owner[2], key=runtimeMeshKey(...owner);
  const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_GENERATOR)));
  const before=world.save(), sourceHeight=Math.max(...entries.map(({at})=>at[1]));
  const { minY,maxY }=runtimeSectionBounds(section);
  let received;
  for(let top=maxY;top>=minY;top--){
    const translated=entries.map(({asset,yaw,at:[x,y,z]})=>({asset,orientation:yaw,authoredRoof:true,
      at:[16*(owner[0]-fromX)+x,y+top-sourceHeight,16*(owner[1]-fromZ)+z]}));
    if(translated.every(({at})=>at[1]>=minY&&!world.get(...at))){
      received=translated;
      break;
    }
  }
  assert.ok(received);
  const runtime=createPack3RuntimeStage(world,{worldId:'forest-house-fan-natural-owner',allowIndexed:true});
  assert.equal(runtime.placeMany(received,{allowAuthoredRoofs:true}),entries.length);
  const roof=runtime.compactChunkMesh(...owner), terrain=meshChunk(world,...owner), water=pack2WaterSectionVertices(world,...owner);
  assert.equal(roof.fanIndexOffset,0);
  const compose=original=>composeTerrainMesh(original,runtime,empty,null,...owner);
  const joined=compose(terrain);
  assert.ok(joined.fanIndexOffset>0);
  assert.equal(joined.indices.length-joined.fanIndexOffset,roof.indices.length);
  const [staged,peak] = [
    joined.vertices.byteLength+joined.indices.byteLength+water.byteLength,
    [terrain,roof.vertices,roof.indices,joined.vertices,joined.indices].reduce((n,view)=>n+view.buffer.byteLength,0),
  ];
  assert.ok(staged<=UPPER_SECTION_BYTES&&peak<=UPPER_STAGE_BYTES);
  assert.equal(admitUpperGpuBatch(new Map(),[{key,section,...joined,water}]).staged,staged);
  const padded=extra=>{
    const backing=new Float32Array(terrain.length+(UPPER_STAGE_BYTES-peak)/4+extra);
    backing.set(terrain);
    return backing.subarray(0,terrain.length);
  };
  assert.deepEqual(compose(padded(0)),joined);
  assert.throws(()=>compose(padded(1)),UpperTerrainBudgetExceeded);
  const saved=runtime.serialize();
  const cold=createPack3RuntimeStage(world,{worldId:'forest-house-fan-natural-owner',allowIndexed:true});
  assert.equal(cold.restore(saved),entries.length);
  assert.deepEqual(composeTerrainMesh(terrain,cold,empty,null,...owner),joined);
  assert.deepEqual(world.save(),before);
  return { seed,owner,overlayCells:received.length,top:Math.max(...received.map(({at})=>at[1])),
    snapshotSha256:hash().update(saved).digest('hex'), terrainSha256:hash().update(bytes(terrain)).digest('hex'),
    fanIndexOffset:joined.fanIndexOffset,
    indexCount:joined.indices.length, roofIndices:roof.indices.length, upperStageBytes:peak, uploadBytes:staged,
    vboSha256:hash().update(bytes(joined.vertices)).digest('hex'), eboSha256:hash().update(bytes(joined.indices)).digest('hex'),
    geometry:received, exactStagingBoundary:true, coldBuffersMatch:true };
}
