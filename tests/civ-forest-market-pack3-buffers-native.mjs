
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {authenticatePinnedBlueprint,openPinnedBuilderSources} from '../tools/civilization/pinned-builder-sources.mjs';
import {createPack3RuntimeStage,Pack3ChunkBudgetExceeded,PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,PACK3_RUNTIME_INDEX_INPUT_LIMIT} from '../src/builder-assets/pack3-runtime.mjs';
import {composeTerrainMesh} from '../src/terrain-mesh-composition.mjs';
import {CHUNK_SIZE} from '../src/voxel.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';

const [builder, out] = process.argv.slice(2);
assert.ok(builder && out, 'Pass the pinned Builder root and a new report path.');
const sourceId = 'r2:market-square:enchanted-forest:large:01';
const {builderHead,builderTree,inherited,sources} = await openPinnedBuilderSources(builder);
const pin = sources.get(sourceId);
assert.equal(pin.version, '773ea5a02a824d3b40d54767d4c30efdd859be8318b16368edda03c5a8edb620');
const blueprint = await inherited.inspectBlueprint(sourceId, pin.version);
const payload = authenticatePinnedBlueprint(blueprint, pin);
const roof = blueprint.voxels.filter(({material}) => material.startsWith('pack3:'));
assert.equal(roof.length, 251);
assert.ok(roof.every(cell => cell.material === 'pack3:026' && [0,undefined,'north','none'].includes(cell.orientation)));

const newStage = () => createPack3RuntimeStage({seed:180,edits:new Map(),get:()=>0},
  {worldId:'forest-market-roof',allowIndexed:true});
const sourceAt = ([dx,dy,dz]) => roof.map(({x,y,z,material,orientation=0}) => ({
  at:[x+dx,y+dy,z+dz],asset:material,orientation,authoredRoof:true
}));
const classify = ([x,y,z]) => [Math.floor(x/CHUNK_SIZE),Math.floor(z/CHUNK_SIZE),runtimeSectionForY(y)];
const sectionKeys = records => [...new Set(records.map(({at}) => classify(at).join(',')))].sort();
const empty = new Float32Array();
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const bufferSha = view => digest(new Uint8Array(view.buffer,view.byteOffset,view.byteLength));

const refusedPose = [0,4,0];
const refusedStage = newStage();
const initial = refusedStage.serialize();
let refusal;
assert.throws(() => refusedStage.placeMany(sourceAt(refusedPose),{allowAuthoredRoofs:true}), error => {
  if (!(error instanceof Pack3ChunkBudgetExceeded)) return false;
  refusal = {reason:error.message,section:error.sectionKey};
  return true;
});
assert.equal(refusedStage.serialize(), initial);

const origin = [5,4,3];
const records = sourceAt(origin);
const stage = newStage();
assert.equal(stage.placeMany(records,{allowAuthoredRoofs:true}),roof.length);
const save = stage.serialize(), cold = newStage();
assert.equal(cold.restore(save),roof.length);
assert.equal(cold.serialize(),save);

const sections = sectionKeys(records).map(key => {
  const xyz = key.split(',').map(Number);
  const {vertices,indices} = composeTerrainMesh(empty,stage,empty,undefined,...xyz);
  const copied = composeTerrainMesh(empty,cold,empty,undefined,...xyz);
  assert.deepEqual(copied.vertices,vertices);
  assert.deepEqual(copied.indices,indices);
  const raw = stage.chunkMesh(...xyz).length/9;
  const inputs = indices?.length ?? vertices.length/9;
  const bytes = vertices.byteLength+(indices?.byteLength??0);
  const ownerVertices = vertices.length/9;
  assert.ok(inputs<=PACK3_RUNTIME_INDEX_INPUT_LIMIT &&
    ownerVertices<=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT &&
    bytes<=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT*9*Float32Array.BYTES_PER_ELEMENT);
  return {key,raw,inputs,vertices:ownerVertices,bytes,vertexSha256:bufferSha(vertices),
    ...(indices&&{indexSha256:bufferSha(indices)})};
});
assert.ok(sections.some(({inputs})=>inputs>PACK3_RUNTIME_CHUNK_VERTEX_LIMIT));
const peaks = Object.fromEntries(['raw','inputs','vertices','bytes'].map(key=>[key,Math.max(...sections.map(row=>row[key]))]));

await writeFile(out, JSON.stringify({
  scope:'Actual stock composition of the exact original Pack 3 overlay in isolation from receiver terrain',
  builderHead,builderTree,
  source:{id:sourceId,version:pin.version,payload,blob:pin.sourceBlob,cells:roof.length},
  refused:{origin:refusedPose,...refusal,atomic:true},
  originalNorthOrigin:origin,coldBuffersMatch:true,snapshotSha256:digest(save),peaks,sections
},null,2)+'\n',{flag:'wx'});
