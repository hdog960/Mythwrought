import test from 'node:test';
import assert from 'node:assert/strict';
import { openPinnedBuilderSources, authenticatePinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { placeHouses } from '../src/civilization/hearth-materializer.mjs';
import { createManual14Layer } from '../src/builder-assets/manual14-layer.mjs';
import { createPack5ConstructionLayer } from '../src/pack5-integration/construction-layer.mjs';
import { planExactPack5BrickRoof } from '../src/pack5-integration/exact-brick-roof-plan.mjs';
import { pack5UpperRecord, buildPack5UpperSections } from '../src/pack5-integration/upper-sections.mjs';
import { snowTower } from '../src/pack5-integration/moonwoven-tower.mjs';
import { originalModulePlacement } from '../src/civilization/original-module-placement-contract.mjs';
import { BLOCK, worldKey } from '../src/voxel.mjs';

const variant = 'moonwoven-glaze-sandstone-backed';
const row = (x,y,z) => [x,y,z,'pack5:081',0,variant];

test('exact Moonwoven template has no mixed material, orientation or cap fallback', () => {
  const tile = row(-1,27,-2);
  // Unbound tiles retain the stock dense-owner limit.
  const dense = Array.from({length:43},(_,i)=>row(i%16,27,Math.floor(i/16)));
  assert.throws(()=>buildPack5UpperSections(dense),/geometry budget/);
  const packet = planExactPack5BrickRoof([tile,row(-2,27,-2)]);
  assert.equal(packet.owner, 'sky:-1,-1,0');
  assert.equal(planExactPack5BrickRoof([tile,[-3,27,-2,'pack5:080',0,'hearth-running-bond']]), null);
  assert.equal(planExactPack5BrickRoof([[...tile.slice(0,4),1,variant]]), null);
  assert.equal(planExactPack5BrickRoof([tile], {cap: 1}), null);
});

const cases = [
  ['small','ac42186fb42798999500f02de09dc04f570316abdbdd8161a4a37c56f55beffa',3125,606,338,50,11,11,[25,25,30],628,10],
  ['medium','347124cf63a3fafcdbc884b8a8225708ddcf0f7f070c4ee3ce5683fb858df5b9',6275,1237,643,71,16,14,[35,30,45],1269,12],
  ['large','4cbe55a481e480009f4dc2ed16a4980b249b1f169e1539d886b1a1f7701218e3',9780,2003,1064,91,19,16,[51,33,58],2041,15],
];
for (const [size,version,count,ground,roof,piers,height,inset,dims,bases,door] of cases)
test('frozen Snow '+size+' lookout structural assembly, removal, failed replacement and coupled reload',
  {skip: !process.env.BUILDER}, async t => {
  const frozen = await openPinnedBuilderSources(process.env.BUILDER);
  const id = 'r3:watchtower:snow:'+size+':2';
  const b = await frozen.inherited.inspectBlueprint(id, version);
  const pin = () => assert.equal(authenticatePinnedBlueprint(b, frozen.sources.get(id)), version);
  pin();
  const cells = originalModuleStaticPlacements(b,version);
  const contract = originalModulePlacement(b,version,'snow');
  assert.deepEqual(contract.dimensions,dims);
  assert.equal(contract.foundations.length,bases);
  assert.deepEqual(contract.entrances,[{at:[door,2,dims[2]-1],facing:'south',road:true}]);
  assert.equal(cells.length,count);
  const byAt = new Map(cells.map(r => [r.at.join(),r]));
  const tiles = cells.filter(r => r.asset === 'pack5:081');
  assert.equal(tiles.length,ground+roof+3);
  const floors = tiles.filter(r=>r.role==='floor');
  assert.equal(floors.length,ground);
  for(const {at:[x,y,z]} of floors)assert.equal(byAt.get([x,y-1,z].join())?.asset,'builtin:stone');
  const deck = tiles.filter(r => r.role === 'roof');
  assert.equal(deck.length,roof);
  assert.equal(deck.filter(({at:[x,y,z]})=>byAt.has([x,y-1,z].join())).length,piers+4);
  const columns = deck.filter(({at:[x,,z]}) =>
    Array.from({length:height-2},(_,i) => byAt.get([x,i+2,z].join())?.asset).every(a => a === 'pack1:002'));
  assert.equal(columns.length,piers);
  const bearings = columns.flatMap(({at:[x,,z]}) =>
    Array.from({length:height-2},(_,i) => byAt.get([x,i+2,z].join())));
  // A source-only structural bench. The full native probe also mounts the other owners.
  const staticPlacements = [...cells.filter(r => r.asset === 'builtin:stone'), ...tiles,...bearings];
  const plan = {canonicalId:id,sourceVersion:version,origin:[-1954,27-height,-5039],turns:0,foundation:[],foundationCells:0};
  assert(snowTower(plan));
  assert(!snowTower({...plan,turns:1}));
  assert(!snowTower({...plan,sourceVersion:'0'.repeat(64)}));
  assert(!snowTower({...plan,canonicalId:id.slice(0,-1)+'3'}));
  const at = p => p.map((v,i)=>v+plan.origin[i]);
  const edits = new Map();
  const world = {seed:180, edits, get(x,y,z){return edits.get(worldKey(x,y,z))??BLOCK.AIR;},
    set(x,y,z,v){edits.set(worldKey(x,y,z),v);return true;}};
  const layer = createPack5ConstructionLayer(world,{upperRebuild(){}});
  world.pack5Layer = layer;
  const manual = createManual14Layer(world,{allowCompactPack1:true});
  world.manual14Layer = manual;
  const bridge = {layer:manual,placeMany(rows){ manual.placeMany(rows);return {ok:true}; }};
  placeHouses(world,{manual14:bridge,pack5:{layer,save(){}}},
    [{plan,at,overlay:{staticPlacements,doors:[]}}]);
  assert.equal(manual.size(),piers*(height-2));
  const saved = layer.snapshot(), masonry = manual.snapshot();
  assert.equal(saved.entries.length,ground+roof+3);
  for (const c of tiles) assert.deepEqual(layer.cell(at(c.at)),{
    symbolicId:c.asset,variant,rotation:0,anchor:at(c.at)});
  const root = at([3,1,0]), base = at([3,0,0]), middle = at([3,9,0]);
  assert(layer.structuralFloorBackingAt(root));
  assert(layer.supportsLegacyCell(base));
  for (const c of bearings) assert(layer.supportsLegacyCell(at(c.at)));
  assert.throws(()=>manual.remove(middle),/backing/);
  for (const p of [[3,1,0],[3,height,0],[6,height,15],[3,1,inset],[3,2,inset],[3,3,inset],[3,4,inset]])
    assert.equal(layer.remove(at(p)),false);
  assert.equal(layer.supportsLegacyCell(at([6,height-1,15])),false);
  // A different source at this origin cannot replace the current structure.
  assert.throws(()=>layer.restore(saved,{towerPlot:{plan:{...plan,sourceVersion:cases.find(c=>c[0]!==size)[1]}}}),/Moonwoven/);
  const displaced = structuredClone(saved);
  displaced.entries.find(r=>r.slice(0,3).join()===at([6,height,15]).join())[0]+=100;
  assert.throws(()=>layer.restore(displaced),/Moonwoven/);
  const substitute = structuredClone(masonry);
  substitute.entries.find(c=>c.at.join()===middle.join()).orientation = 1;
  assert.throws(()=>manual.restore(substitute),/Moonwoven/);
  for (const p of [[3,1,0],[6,height,15],[3,2,inset],[3,3,inset],[3,4,inset]]) {
    const partial = {...saved,entries:saved.entries.filter(r=>r.slice(0,3).join()!==at(p).join())};
    assert.throws(()=>layer.restore(partial),/Moonwoven/);
  }
  const overlap = [...saved.entries,[...saved.entries[0].slice(0,3),'pack5:080',0,'hearth-running-bond']];
  assert.throws(()=>layer.restore({...saved,entries:overlap}),/occupied/i);
  const altered = structuredClone(saved);
  altered.entries[0][4]=1;
  assert.throws(()=>layer.restore(altered),/Moonwoven/);
  const ordinary = at([6,0,15]); // Not a pier. A cantilever cannot replace foundation stone.
  assert.equal(world.get(...ordinary),BLOCK.STONE);
  edits.delete(worldKey(...ordinary));
  assert.throws(()=>layer.restore(saved),/attachment/);
  edits.set(worldKey(...ordinary),BLOCK.STONE);
  edits.delete(worldKey(...base));
  assert.throws(()=>layer.restore(saved),/attachment/);
  edits.set(worldKey(...base),BLOCK.STONE);
  assert.deepEqual(layer.snapshot(),saved);
  const cold = {...world,pack5Layer:null,manual14Layer:null};
  const reopened = createPack5ConstructionLayer(cold,{upperRebuild(){}});
  const restore = doc => reopened.restore(saved,{mountManual14:projection=>{
    const layer=createManual14Layer(cold,{externalCell:projection.occupied,externalBacking:projection.backing,allowCompactPack1:true});
    layer.restore(doc);
    return {layer};
  }});
  const missing={...masonry,entries:masonry.entries.filter(c=>c.at.join()!==middle.join())};
  assert.throws(()=>restore(missing),/Moonwoven/);
  assert.equal(reopened.count(),0);
  assert.equal(cold.manual14Layer,null);
  cold.manual14Layer=restore(masonry).layer;
  cold.pack5Layer=reopened;
  assert.deepEqual(reopened.snapshot(),saved);
  assert.deepEqual(cold.manual14Layer.snapshot(),masonry);
  assert.throws(()=>cold.manual14Layer.remove(middle),/backing/);
  const totals = new Map();
  // The top of the Small inset can share a physical owner with the roof.
  for(const c of tiles)for(const [key,v] of pack5UpperRecord(row(...at(c.at)))??[])
    totals.set(key,(totals.get(key)??0)+v.byteLength);
  const measured=[];
  for(const [key,bytes] of totals){
    const {dense,brickRoof}=reopened.upperSection(key);
    assert.equal(dense.byteLength+(brickRoof?.vertexCount??0)*36,bytes);
    measured.push({key,bytes,actual:dense.byteLength+(brickRoof?.geometryBytes??0)});
  }
  t.diagnostic(JSON.stringify(measured));
  pin();
});
