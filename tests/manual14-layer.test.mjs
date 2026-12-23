import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {MANUAL_FIVE_PACK_CATALOG} from '../src/builder-assets/manual-five-pack.mjs';
import {PACK1_BUILDER_CATALOG} from '../src/block-packs/pack-1/builder-handoff.mjs';
import {PAIRED_STONE_SLAB} from '../src/block-packs/pack-1/stone-shapes.mjs';
import {OPEN_FLUE_MASONRY} from '../src/block-packs/pack-4/hearth-civic.mjs';
import {createManual14Layer,createManual14SavedBridge,MANUAL14_FORMAT} from '../src/builder-assets/manual14-layer.mjs';
import {createPack5LiveAdapter} from '../src/pack5-integration/live-adapter.mjs';

const selected=(pack,id)=>MANUAL_FIVE_PACK_CATALOG.find(x=>x.pack===pack&&x.numericId===id);
function store(){const data=new Map();return {
 getItem:k=>data.has(k)?data.get(k):null,
 setItem:(k,v)=>data.set(k,String(v)),
 removeItem:k=>data.delete(k)
};}
function fixture(){
 const world=new VoxelWorld(179),storage=store();
 const masonry=selected(1,9),barrel=selected(4,169),glass=selected(4,163);
 assert.ok(masonry&&barrel&&glass);
 for(const at of [[500,19,500],[502,19,500],[504,19,500]])
  assert.equal(world.get(...at),BLOCK.AIR);
 assert.equal(world.set(502,18,500,BLOCK.STONE),true);
 // Pack4 authored oak shutters are wall-face mounted and need a real north backing wall.
 assert.equal(world.set(504,19,501,BLOCK.STONE),true);
 return {world,storage,masonry,barrel,glass};
}
test('Pack 1 and 4 53 authored variant IDs expose a buildable independent physical layer',()=>{
 const {world,masonry,barrel}=fixture();
 const layer=createManual14Layer(world);
 const before=JSON.stringify(world.save());
 assert.equal(layer.placeMany([{asset:masonry.symbol,numericId:masonry.numericId,at:[500,19,500]},
  {asset:barrel.symbol,numericId:barrel.numericId,at:[502,19,500]}]),2);
 assert.equal(layer.size(),2);
 assert.equal(layer.get([500,19,500]).numericId,9);
 assert.equal(layer.get([502,19,500]).numericId,169);
 assert.equal(layer.collision([500.1,19.1,500.1,500.9,19.9,500.9]),true);
 assert.equal(layer.target([500.5,19.5,498.5],[0,0,1],6)?.cell.join(','),'500,19,500');
 assert.equal(JSON.stringify(world.save()),before,'schema-1 world never gains fake manual14 IDs');
 assert.deepEqual(layer.snapshot().entries.map(e=>e.numericId),[9,169]);
});
test('mounted Pack4 requires true backing, and duplicate cells roll back whole batch',()=>{
 const {world,masonry,glass}=fixture();
 const layer=createManual14Layer(world);
 const backing=[504,19,501];
 assert.equal(layer.supportsLegacyCell(backing),false);
 assert.equal(layer.placeMany([{asset:glass.symbol,numericId:glass.numericId,
  at:[504,19,500],orientation:0}]),1);
 assert.equal(layer.supportsLegacyCell(backing),true);
 assert.deepEqual(layer.get([504,19,500]).supports.map(p=>[...p]),[[504,19,501]]);
 assert.equal(layer.get([504,19,500]).numericId,163);
 assert.throws(()=>layer.placeMany([{asset:masonry.symbol,numericId:9,at:[510,19,500]},
  {asset:masonry.symbol,numericId:9,at:[510,19,500]}]),/Overlapping/);
 assert.equal(layer.size(),1,'no partial batch writes');
 assert.throws(()=>layer.placeMany([{asset:glass.symbol,numericId:163,
  at:[515,19,500]}]),/Missing certified/);
 assert.equal(layer.size(),1);
 assert.equal(layer.supportsLegacyCell(backing),true);
 const saved=layer.snapshot();
 assert.equal(layer.remove([504,19,500]),true);
 assert.equal(layer.supportsLegacyCell(backing),false);
 assert.throws(()=>layer.restore({...saved,entries:[...saved.entries,...saved.entries]}),/Duplicate/);
 assert.equal(layer.supportsLegacyCell(backing),false);
 layer.restore(saved);
 assert.equal(layer.supportsLegacyCell(backing),true);
});
test('source-authored Pack1 wall mount cannot be invented from an absent wall',()=>{
 const {world}=fixture();
 const candidate=PACK1_BUILDER_CATALOG.find(x=>x.support==='vertical-face');
 if(!candidate)return; // Source-owned mounted family is optional in future catalogs.
 const wall={symbol:candidate.symbolicRef,numericId:candidate.id};
 const layer=createManual14Layer(world);
 assert.throws(()=>layer.placeMany([{asset:wall.symbol,numericId:wall.numericId,
  at:[520,19,500]}]),/wall support|Missing certified/);
 assert.equal(layer.size(),0);
});
test('seed-specific previous-good save persists and safely restores Pack 1/4 without schema migration',()=>{
 const {world,storage,masonry,barrel}=fixture();
 const bridge=createManual14SavedBridge(world,storage);
 assert.equal(bridge.placeMany([{asset:masonry.symbol,numericId:9,at:[500,19,500]}]).ok,true);
 const original=bridge.lastRaw;
 assert.equal(JSON.parse(original).format,MANUAL14_FORMAT);
 assert.equal(bridge.placeMany([{asset:barrel.symbol,numericId:169,at:[502,19,500]}]).ok,true);
 assert.equal(storage.getItem(bridge.key+':previous-good'),original);
 const reloaded=createManual14SavedBridge(world,storage);
 assert.equal(reloaded.layer.size(),2);
 assert.equal(reloaded.layer.get([500,19,500]).numericId,9);
 assert.equal(reloaded.layer.get([502,19,500]).numericId,169);
 assert.equal(world.save().schema,1);
});
test('a refused Manual 1/4 GPU stage restores both save generations and the prior mesh',()=>{
 const {world,storage,masonry}=fixture();
 let failRebuild=false,rebuilds=0;
 const bridge=createManual14SavedBridge(world,storage,{rebuild(){
  rebuilds++;
  if(failRebuild){failRebuild=false;throw Error('Manual 1/4 staging fault');}
 }});
 const row=x=>({asset:masonry.symbol,numericId:9,at:[x,19,500]});
 assert.ok(bridge.placeMany([row(500)]).ok);
 const oldest=bridge.lastRaw;
 assert.ok(bridge.placeMany([row(501)]).ok);
 const prior=bridge.lastRaw;
 assert.equal(storage.getItem(bridge.key+':previous-good'),oldest);

 failRebuild=true;
 assert.match(bridge.placeMany([row(502)]).reason,/staging fault/);
 assert.equal(bridge.layer.get(row(502).at),null);
 assert.equal(storage.getItem(bridge.key),prior);
 assert.equal(storage.getItem(bridge.key+':previous-good'),oldest);
 assert.equal(rebuilds,4);
 assert.equal(bridge.blocked,null);
});

test('a competing Manual 1/4 primary observed during backup survives the refused edit',()=>{
 const {world,storage,masonry}=fixture();
 const bridge=createManual14SavedBridge(world,storage);
 const row=x=>({asset:masonry.symbol,numericId:9,at:[x,19,500]});
 assert.ok(bridge.placeMany([row(500)]).ok);
 const prior=bridge.lastRaw;
 const independentStore=store();
 independentStore.setItem(bridge.key,prior);
 const independent=createManual14SavedBridge(world,independentStore);
 assert.ok(independent.placeMany([row(501)]).ok);
 const latest=independent.lastRaw;
 const originalWrite=storage.setItem;
 storage.setItem=(key,raw)=>{
  originalWrite(key,raw);
  if(key===bridge.key+':previous-good')originalWrite(bridge.key,latest);
 };

 assert.match(bridge.placeMany([row(502)]).reason,/External/);
 assert.equal(bridge.layer.size(),1);
 assert.equal(bridge.layer.get(row(502).at),null);
 assert.equal(storage.getItem(bridge.key),latest);
 assert.equal(storage.getItem(bridge.key+':previous-good'),prior);
});

test('a preflight refusal keeps untouched Manual 1/4 resident sections intact',()=>{
 const {world,storage,masonry}=fixture();
 const bridge=createManual14SavedBridge(world,storage);
 const row={asset:masonry.symbol,numericId:9,at:[500,19,500]};
 assert.ok(bridge.placeMany([row]).ok);
 const resident=bridge.layer.entriesInSection(31,31,0);
 assert.equal(resident.length,1);
 const saved=bridge.lastRaw;

 assert.match(bridge.placeMany([row]).reason,/Overlapping manually authored construction/);
 assert.strictEqual(bridge.layer.entriesInSection(31,31,0),resident);
 assert.equal(storage.getItem(bridge.key),saved);
 assert.equal(storage.getItem(bridge.key+':previous-good'),null);
});

test('the original hollow hearth retains load-bearing joints and an open shaft after cold recovery',()=>{
 const {world,storage}=fixture();
 const [x,y,z]=[510,19,500];
 assert.equal(world.set(x,y,z+1,BLOCK.STONE),true);
 const hearth={asset:'pack4:064',numericId:177,variant:OPEN_FLUE_MASONRY,at:[x,y,z]};
 const joint={asset:'pack4:063',numericId:176,variant:OPEN_FLUE_MASONRY,at:[x,y+1,z]};
 const cap={asset:'pack4:063',numericId:176,at:[x,y+2,z]};
 const before=JSON.stringify(world.save());
 const bridge=createManual14SavedBridge(world,storage);
 assert.throws(()=>bridge.layer.placeMany([hearth,{...joint,variant:null},{...cap,variant:OPEN_FLUE_MASONRY}]),/load-bearing masonry joint/);
 assert.equal(bridge.layer.size(),0);
 assert.equal(bridge.placeMany([hearth,joint,cap]).ok,true);
 const saved=bridge.lastRaw;
 const cold=createManual14SavedBridge(world,storage);
 assert.equal(cold.lastRaw,saved);
 assert.deepEqual(cold.layer.snapshot(),bridge.layer.snapshot());
 assert.equal(cold.layer.collision([x+.46,y+.76,z+.46,x+.54,y+3,z+.54]),false);
 assert.equal(cold.layer.collision([x+.19,y+.97,z+.21,x+.21,y+2,z+.25]),true);
 assert.throws(()=>cold.layer.remove(hearth.at),/mounted dependent objects/);
 assert.equal(JSON.stringify(world.save()),before);
});
test('a paired original slab on stone carries the real anvil and keeps its support after cold recovery',()=>{
 const {world,storage}=fixture();
 const slab={asset:'pack1:007',numericId:15,at:[510,18,500]};
 const paired={...slab,variant:PAIRED_STONE_SLAB};
 const anvil=[510,19,500];
 const bridge=createManual14SavedBridge(world,storage);
 world.manual14Layer=bridge.layer;
 const pack5=createPack5LiveAdapter(world,{storage});
 world.pack5Layer=pack5.layer;
 assert.equal(bridge.placeMany([paired]).ok,false);
 assert.equal(world.set(510,17,500,BLOCK.STONE),true);
 assert.equal(bridge.placeMany([slab]).ok,true);
 assert.equal(pack5.layer.place('pack5:088',anvil,0,'blackiron-horn').reason,'Missing world attachment');
 assert.equal(bridge.remove(slab.at).ok,true);
 assert.equal(bridge.placeMany([paired]).ok,true);
 assert.equal(bridge.layer.supportsLegacyCell([510,17,500]),true);
 assert.equal(pack5.layer.place('pack5:088',anvil,0,'blackiron-horn').ok,true);
 pack5.save();
 assert.equal(bridge.remove(slab.at).ok,false);
 const cold=createManual14SavedBridge(world,storage);
 world.manual14Layer=cold.layer;
 const recovered=createPack5LiveAdapter(world,{storage});
 assert.deepEqual(cold.snapshot(),bridge.snapshot());
 assert.deepEqual(recovered.snapshot(),pack5.snapshot());
 assert.equal(recovered.layer.supportsLegacyCell(slab.at),true);
 assert.equal(recovered.layer.cell(anvil).variant,'blackiron-horn');
});
test('external-tab and damaged manual14 sidecars fail closed without overwriting bytes',()=>{
 const {world,storage,masonry}=fixture();
 const bridge=createManual14SavedBridge(world,storage);
 const forced='UNTRUSTED JSON';
 storage.setItem(bridge.key,forced);
 const before=JSON.stringify(world.save());
 const failed=bridge.placeMany([{asset:masonry.symbol,numericId:9,at:[500,19,500]}]);
 assert.equal(failed.ok,false);
 assert.equal(storage.getItem(bridge.key),forced);
 assert.equal(JSON.stringify(world.save()),before);
 const damaged=createManual14SavedBridge(world,storage);
 assert.match(damaged.blocked,/Protected/);
 assert.equal(damaged.placeMany([{asset:masonry.symbol,numericId:9,at:[500,19,500]}]).ok,false);
});

test('unloaded dense construction above the raised section policy fails before any source overlay or schema-1 save changes',()=>{
 const world=new VoxelWorld(179),layer=createManual14Layer(world),asset=selected(1,9);
 const dense=Array.from({length:256},(_,i)=>({
  asset:asset.symbol,numericId:asset.numericId,at:[512+i%16,19,512+Math.floor(i/16)]
 })).filter(({at})=>world.get(...at)===BLOCK.AIR).slice(0,209);
 assert.equal(dense.length,209);
 assert.ok(dense.every(row=>world.get(...row.at)===BLOCK.AIR));
 const prior=JSON.stringify(world.save());
 assert.throws(()=>layer.placeMany(dense),/pre-save GPU chunk vertex budget exceeded/);
 assert.equal(layer.size(),0,'Oversized unloaded physical chunk cannot become world state');
 assert.equal(JSON.stringify(world.save()),prior,'Legacy schema-1 save must not change');
 const storage=store(),bridge=createManual14SavedBridge(world,storage);
 const result=bridge.placeMany(dense);
 assert.equal(result.ok,false);
 assert.equal(result.layoutConstraint,true);
 assert.equal(result.sectionKey,'32,32,0');
 assert.match(result.reason,/pre-save GPU chunk vertex budget exceeded/);
 assert.equal(storage.getItem(bridge.key),null);
});

test('incremental mesh preflight counts the existing shapes in a touched offscreen section',()=>{
 const world=new VoxelWorld(179),layer=createManual14Layer(world),asset=selected(1,9);
 const sameSection=Array.from({length:256},(_,i)=>({
  asset:asset.symbol,numericId:asset.numericId,at:[512+i%16,19,512+Math.floor(i/16)]
 })).filter(({at})=>world.get(...at)===BLOCK.AIR).slice(0,209);
 assert.equal(sameSection.length,209);
 assert.equal(layer.placeMany(sameSection.slice(0,208)),208);
 const prior=layer.entriesInSection(32,32,0);
 assert.throws(()=>layer.placeMany([sameSection[208]]),/pre-save GPU chunk vertex budget exceeded: 32,32,0/);
 assert.equal(layer.size(),208);
 assert.equal(layer.entriesInSection(32,32,0),prior);
});

test('512 properly distributed Pack1/4 objects pass source-owned chunk budget, save and reload deterministically',()=>{
 const world=new VoxelWorld(179),storage=store(),bridge=createManual14SavedBridge(world,storage);
 const assets=[selected(1,9),selected(4,159)];
 const rows=[];
 // Generated high terrain legitimately touches a few world-Y=19 cells.
 // Select 512 verified empty, widely spaced cells instead of assuming an
 // entire future settlement footprint is naturally vacant.
 for(let i=0;i<4096&&rows.length<512;i++){
  const at=[500+5*(i%64),19,500+5*Math.floor(i/64)];
  if(world.get(...at)!==BLOCK.AIR)continue;
  const a=assets[rows.length%2];
  rows.push({asset:a.symbol,numericId:a.numericId,at,orientation:rows.length%4});
 }
 assert.equal(rows.length,512,'Need 512 genuinely empty spaced world cells');
 const before=JSON.stringify(world.save());
 const result=bridge.placeMany(rows);
 assert.equal(result.ok,true,result.reason);
 assert.equal(bridge.layer.size(),512);
 const restored=createManual14SavedBridge(world,storage);
 assert.equal(restored.blocked,null);
 assert.equal(restored.layer.size(),512);
 assert.equal(JSON.stringify(restored.snapshot()),JSON.stringify(bridge.snapshot()));
 assert.equal(JSON.stringify(world.save()),before);
});

test('a verified competing Manual 1/4 history survives an equal-primary redraw interruption',()=>{
 const {world,storage,masonry}=fixture(),published=store();
 let replaceDuringRedraw=false;
 const external=createManual14SavedBridge(VoxelWorld.restore(world.save()),published);
 const row=x=>({asset:masonry.symbol,numericId:9,at:[x,19,500]});
 for(const x of [500,502,501])assert.ok(external.placeMany([row(x)]).ok);
 const bridge=createManual14SavedBridge(world,storage,{rebuild(){
  if(!replaceDuringRedraw)return;
  replaceDuringRedraw=false;
  // Two builders can produce identical current rows via different histories.
  assert.equal(storage.getItem(bridge.key),external.lastRaw);
  const history=bridge.key+':previous-good';
  assert.notEqual(storage.getItem(history),published.getItem(history));
  storage.setItem(history,published.getItem(history));
  throw Error('Manual 1/4 staging interrupted');
 }});
 assert.ok(bridge.placeMany([row(500)]).ok);
 assert.ok(bridge.placeMany([row(501)]).ok);

 replaceDuringRedraw=true;
 assert.equal(bridge.placeMany([row(502)]).ok,false);
 assert.equal(bridge.layer.get(row(502).at),null);
 assert.equal(storage.getItem(bridge.key),published.getItem(bridge.key));
 assert.equal(storage.getItem(bridge.key+':previous-good'),published.getItem(bridge.key+':previous-good'));
 assert.match(bridge.blocked,/editing disabled/);
 const cold=createManual14SavedBridge(VoxelWorld.restore(world.save()),storage);
 assert.equal(cold.layer.get(row(502).at)?.numericId,9);
});
