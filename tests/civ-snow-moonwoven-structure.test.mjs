import test from 'node:test';
import assert from 'node:assert/strict';
import { openPinnedBuilderSources, authenticatePinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { placeHouses } from '../src/civilization/hearth-materializer.mjs';
import { createManual14Layer } from '../src/builder-assets/manual14-layer.mjs';
import { createPack5ConstructionLayer } from '../src/pack5-integration/construction-layer.mjs';
import { planExactPack5BrickRoof } from '../src/pack5-integration/exact-brick-roof-plan.mjs';
import { pack5UpperRecord, buildPack5UpperSections } from '../src/pack5-integration/upper-sections.mjs';
import { BLOCK, worldKey } from '../src/voxel.mjs';

const id = 'r3:watchtower:snow:large:2';
const version = '4cbe55a481e480009f4dc2ed16a4980b249b1f169e1539d886b1a1f7701218e3';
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

test('frozen Snow lookout structural assembly, removal, failed replacement and coupled reload',
  {skip: !process.env.BUILDER}, async t => {
  const frozen = await openPinnedBuilderSources(process.env.BUILDER);
  const b = await frozen.inherited.inspectBlueprint(id, version);
  const pin = () => assert.equal(authenticatePinnedBlueprint(b, frozen.sources.get(id)), version);
  pin();
  const cells = originalModuleStaticPlacements(b,version);
  assert.equal(cells.length,9780);
  const byAt = new Map(cells.map(r => [r.at.join(),r]));
  const tiles = cells.filter(r => r.asset === 'pack5:081');
  assert.equal(tiles.length,3070);
  const deck = tiles.filter(r => r.role === 'roof');
  const columns = deck.filter(({at:[x,,z]}) =>
    Array.from({length:17},(_,i) => byAt.get([x,i+2,z].join())?.asset).every(a => a === 'pack1:002'));
  assert.equal(columns.length,91);
  const bearings = columns.flatMap(({at:[x,,z]}) =>
    Array.from({length:17},(_,i) => byAt.get([x,i+2,z].join())));
  // A source-only structural bench. The full native probe also mounts the other owners.
  const staticPlacements = [...cells.filter(r => r.asset === 'builtin:stone'), ...tiles,...bearings];
  const plan = {canonicalId:id,sourceVersion:version,origin:[-1954,8,-5039],turns:0,foundation:[],foundationCells:0};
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
  assert.equal(manual.size(),1547);
  const saved = layer.snapshot(), masonry = manual.snapshot();
  assert.equal(saved.entries.length,3070);
  for (const c of tiles) assert.deepEqual(layer.cell(at(c.at)),{
    symbolicId:c.asset,variant,rotation:0,anchor:at(c.at)});
  const root = at([3,1,0]), base = at([3,0,0]), middle = at([3,9,0]);
  assert(layer.structuralFloorBackingAt(root));
  assert(layer.supportsLegacyCell(base));
  for (const c of bearings) assert(layer.supportsLegacyCell(at(c.at)));
  assert.throws(()=>manual.remove(middle),/backing/);
  for (const p of [[3,1,0],[3,19,0],[6,19,15],[3,1,16],[3,2,16],[3,3,16],[3,4,16]])
    assert.equal(layer.remove(at(p)),false);
  assert.equal(layer.supportsLegacyCell(at([6,18,15])),false);
  const substitute = structuredClone(masonry);
  substitute.entries.find(c=>c.at.join()===middle.join()).orientation = 1;
  assert.throws(()=>manual.restore(substitute),/Moonwoven/);
  for (const p of [[3,1,0],[6,19,15],[3,2,16],[3,3,16],[3,4,16]]) {
    const partial = {...saved,entries:saved.entries.filter(r=>r.slice(0,3).join()!==at(p).join())};
    assert.throws(()=>layer.restore(partial),/Moonwoven/);
  }
  const overlap = [...saved.entries,[...saved.entries[0].slice(0,3),'pack5:080',0,'hearth-running-bond']];
  assert.throws(()=>layer.restore({...saved,entries:overlap}),/occupied/i);
  const altered = structuredClone(saved);
  altered.entries[0][4]=1;
  assert.throws(()=>layer.restore(altered),/Moonwoven/);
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
  for(const c of deck){
    const [[key,v]]=pack5UpperRecord(row(...at(c.at)));
    totals.set(key,(totals.get(key)??0)+v.byteLength);
  }
  const measured=[];
  for(const [key,bytes] of totals){
    const {dense,brickRoof}=reopened.upperSection(key);
    assert.equal(dense.byteLength+(brickRoof?.vertexCount??0)*36,bytes);
    measured.push({key,bytes,actual:dense.byteLength+(brickRoof?.geometryBytes??0)});
  }
  t.diagnostic(JSON.stringify(measured));
  pin();
});
