import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {openPinnedBuilderSources,readPinnedBlueprint} from '../tools/civilization/pinned-builder-sources.mjs';
import {createPack3RuntimeStage,Pack3ChunkBudgetExceeded} from '../src/builder-assets/pack3-runtime.mjs';
import {PACK3_ROOF_INSTANCE_FIELDS,PACK3_ROOF_STRIP_SELECTORS,pack3RoofInstanceBytes} from '../src/builder-assets/pack3-roof-instancing.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';

const [builder,output] = process.argv.slice(2);
assert.ok(builder && output, 'Pass the pinned Builder checkout and a fresh report path');
const start = performance.now();
const directory = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const hash = data => createHash('sha256').update(data).digest('hex');
const evidence = {};
async function read(name) {
  const source = await readFile(new URL(name, directory));
  evidence[name] = hash(source);
  return JSON.parse(name.endsWith('.gz') ? gunzipSync(source) : source);
}
const [screen, ledger, census] = await Promise.all([
  read('temperate-small-inn-v1245-native/pack3-eight-original-raw-section-screen.json'),
  read('original-builder-handoff-v1276-202-qualified-reconciliation.json.gz'),
  read('original-building-architecture-3030-v1200-native.json.gz'),
]);
const metadata = new Map(ledger.reconciliation.map(row => [row.canonicalId,row]));
const originalArchitecture = new Map(census.rows.map(row => [row.canonicalId,row]));
const pinned = await openPinnedBuilderSources(builder);
assert.deepEqual([screen.builderHead,screen.builderTree],[pinned.builderHead,pinned.builderTree]);
assert.deepEqual([ledger.builderHead,ledger.builderTree],[pinned.builderHead,pinned.builderTree]);
assert.deepEqual([census.builderHead,census.builderTree],[pinned.builderHead,pinned.builderTree]);

const ids = new Set([4,5,8].map(number => 'r1:house:desert:small:00'+number));
const make = allowRoofInstancing => createPack3RuntimeStage({seed:180,edits:new Map(),get:()=>0},
  {allowIndexed:true,allowRoofInstancing});
const results = [];
for(const previous of screen.results.filter(row => ids.has(row.id))){
  const source = pinned.sources.get(previous.id), row = originalArchitecture.get(previous.id), status = metadata.get(previous.id);
  assert.deepEqual([source.version,row.sourceVersion,status.sourceVersion],[previous.version,previous.version,previous.version]);
  assert.equal(status.action,'shared-correction');
  assert.ok(status.runtimeEvidence.some(item => item.failedCheck === 'native-roof-alignment'));
  const { alignment, minimum } = previous.metrics.current;
  assert.ok(minimum > 24000 && minimum <= 26400);
  const {blueprint} = await readPinnedBlueprint(pinned.inherited,source);
  const roofs = (blueprint.placements??blueprint.voxels).flatMap(cell => {
    const asset = cell.asset??cell.material;
    if (!asset.startsWith('pack3:')) return [];
    const at = (cell.at??[cell.x,cell.y,cell.z]).map((coordinate,axis)=>coordinate+alignment[axis]);
    return [{at,asset,orientation:cell.orientation??'north',authoredRoof:true}];
  });
  assert.equal(roofs.length,previous.originalRoofCells);
  const result = { id:previous.id, version:source.version, minimum, alignment, owners:row.owners,
    foundation:row.authoredFoundationColumns, dimensions:row.dimensions, anchors:row.anchors };
  const baseline = make(false), options = {allowAuthoredRoofs:true};
  assert.throws(()=>baseline.placeMany(roofs,options),error=>{
    if(!(error instanceof Pack3ChunkBudgetExceeded))return false;
    result.baseRefusal = error.sectionKey;
    return true;
  });
  const candidate=make(true), before=candidate.serialize();
  try {
    assert.equal(candidate.placeMany(roofs,options),roofs.length);
  } catch(error) {
    if(!(error instanceof Pack3ChunkBudgetExceeded))throw error;
    assert.equal(candidate.serialize(),before);
    results.push({...result,candidateRefusal:error.sectionKey});
    continue;
  }
  const physicalSections=new Set(roofs.map(({at:[x,y,z]})=>[Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y)].join(',')));
  const newSections=[];
  for(const section of physicalSections){
    const mesh=candidate.compactChunkMesh(...section.split(',').map(Number));
    if(!mesh?.roofInstances)continue;
    const instances=mesh.roofInstances.length/PACK3_ROOF_INSTANCE_FIELDS;
    const assigned=instances*PACK3_ROOF_STRIP_SELECTORS.length;
    newSections.push({section,instances,inputs:mesh.indices.length+assigned,vertices:mesh.vertices.length/9+assigned,
      bytesWithMetalPrefix:mesh.vertices.byteLength+2*mesh.indices.byteLength+pack3RoofInstanceBytes(mesh.roofInstances)});
  }
  assert.ok(newSections.length);
  results.push({...result,physicalSections:physicalSections.size,newSections,savedRoofSha256:hash(candidate.serialize())});
}
assert.equal(results.length,ids.size);
await writeFile(output, JSON.stringify({scope:'Three new exact original Pack 3 owner checks at existing recorded north alignment. No terrain, composed receiving owners, building or installed gate.', builderHead:pinned.builderHead,
  builderTree:pinned.builderTree,evidence,results,elapsedMs:Math.round(performance.now()-start)},null,2)+'\n',{flag:'wx'});

