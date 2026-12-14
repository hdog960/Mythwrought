import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {loadPack2LiveWorld,Pack2LiveWorld,pack2StorageKey,savePack2LiveWorld} from '../src/pack2-world.mjs';
import {createPack3LiveBridge} from '../src/builder-assets/pack3-live.mjs';
import {createManual14SavedBridge} from '../src/builder-assets/manual14-layer.mjs';
import {createPack5LiveAdapter} from '../src/pack5-integration/live-adapter.mjs';
import {pack5SidecarKey} from '../src/pack5-integration/sidecar-storage.mjs';
import {createManualFivePackLiveBuilder} from '../src/builder-assets/manual-five-pack-live.mjs';
import {MANUAL_FIVE_PACK_CATALOG} from '../src/builder-assets/manual-five-pack.mjs';
import {PACK5_BUILDER_CATALOG} from '../src/pack5-integration/catalog.mjs';
const row=id=>MANUAL_FIVE_PACK_CATALOG.find(x=>x.numericId===id);
const pack5_080=MANUAL_FIVE_PACK_CATALOG.find(x=>x.symbol==='pack5:080');
assert.equal(pack5_080?.numericId,210,'Pack 5 roster 079 maps to reserved numeric ID 209; 080 must map to 210');
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,
 setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),
 keys:()=>[...m.keys()]};}
function prepare({rebuildPack2=()=>{},rebuildPack5=()=>{}}={}){
 const world=new Pack2LiveWorld(new VoxelWorld(179)),storage=memory();
 const player={x:1000,feet:19,z:1000};
 for(const at of [[500,19,500],[510,19,500],[520,19,500],
                   [530,19,500],[540,19,500]])
  assert.equal(world.get(...at),BLOCK.AIR);
 assert.equal(world.set(540,18,500,BLOCK.STONE),true);
 const pack3=createPack3LiveBridge(world,storage);
 const manual14=createManual14SavedBridge(world,storage);
 world.manual14Layer=manual14.layer;world.manual14Collision=b=>manual14.collision(b);
 const pack5=createPack5LiveAdapter(world,{storage});
 world.pack5Layer=pack5.layer;world.pack5Collision=b=>pack5.collision(b);
 const counts={p2:0,p3:0,p5:0};
 const builder=createManualFivePackLiveBuilder({getWorld:()=>world,
  getManual14:()=>manual14,getPack3:()=>pack3,getPack5:()=>pack5,getPlayer:()=>player,
  storage,canEdit:()=>true,rebuildPack2:()=>{counts.p2++;rebuildPack2()},
  rebuildPack3:()=>{counts.p3++},rebuildPack5:()=>{counts.p5++;rebuildPack5()}});
 return {world,storage,pack3,pack5,manual14,counts,builder};
}
test('one Builder AI interface places real source geometry from all five independent owners',async()=>{
 const {world,pack3,pack5,manual14,counts,storage,builder}=prepare();
 const original=JSON.stringify(world.save());
 const v=PACK5_BUILDER_CATALOG.find(x=>x.symbolicId==='pack5:080')?.variants[0];
 assert.ok(v,'Need actual Pack 5 authored variant');
 const rows=[{asset:row(9).symbol,numericId:9,at:[500,19,500]},
  {asset:row(159).symbol,numericId:159,at:[510,19,500]},
  {asset:row(59).symbol,numericId:59,at:[520,19,500]},
  {asset:row(116).symbol,numericId:116,at:[530,19,500]},
  {asset:'pack5:080',numericId:210,at:[540,19,500],variant:v}];
 for(const item of rows){
  const result=await builder.place(item);
  assert.equal(result.ok,true,'Five-pack builder rejected '+item.asset+': '+result.reason);
  assert.equal(result.worldSchema,1);
 }
 assert.equal(manual14.layer.size(),2);
 assert.equal(world.get(520,19,500),59);
 assert.equal(pack3.getAt(530,19,500).id,116);
 assert.equal(pack5.layer.count(),1);
 assert.deepEqual(counts,{p2:1,p3:1,p5:1});
 assert.equal(JSON.stringify(world.save()),original,
  'Original schema-1 save unchanged by separate authored physical objects');
 assert.equal(storage.keys().filter(k=>k.includes('manual14.seed.')).length>=1,true);
 assert.equal(storage.keys().some(k=>k.includes('pack3-construction')),true);
 assert.equal(storage.keys().some(k=>k.includes('pack5.builder')),true);
});
test('the same builder refuses cross-pack overlapping cells without any source save mutation',async()=>{
 const {world,storage,builder}=prepare();
 const base=await builder.place({asset:row(9).symbol,numericId:9,at:[500,19,500]});
 assert.equal(base.ok,true);
 const before=JSON.stringify(world.save());
 const raw=storage.getItem('mythwrought.manual14.seed.179');
 const p3=await builder.place({asset:row(116).symbol,numericId:116,at:[500,19,500]});
 assert.equal(p3.ok,false);
 const pack5=await builder.place({asset:'pack5:080',numericId:210,at:[500,19,500],
  variant:PACK5_BUILDER_CATALOG.find(x=>x.symbolicId==='pack5:080').variants[0]});
 assert.equal(pack5.ok,false);
 assert.equal(storage.getItem('mythwrought.manual14.seed.179'),raw);
 assert.equal(JSON.stringify(world.save()),before);
});
test('Pack 1/4 atomic builder batch accepts both owners, but cannot pretend a mixed five-pack batch is atomic',()=>{
 const {builder,manual14}=prepare();
 const r=builder.placeManual14Batch([{asset:row(9).symbol,numericId:9,at:[500,19,500]},
  {asset:row(159).symbol,numericId:159,at:[510,19,500]}]);
 assert.equal(r.ok,true);
 assert.equal(r.count,2);
 assert.equal(manual14.layer.size(),2);
 const failed=builder.placeManual14Batch([{asset:row(59).symbol,numericId:59,at:[520,19,500]}]);
 assert.equal(failed.ok,false);
 assert.match(failed.reason,/mixed|transaction/i);
 assert.equal(manual14.layer.size(),2);
 assert.equal(builder.mixedPackAtomicBatchSupported,false);
});
test('protected game state and corrupted symbolic references fail closed without placing anything',async()=>{
 const {world,storage,manual14,pack3,pack5}=prepare();
 const bridge=createManualFivePackLiveBuilder({getWorld:()=>world,
  getManual14:()=>manual14,getPack3:()=>pack3,getPack5:()=>pack5,
  getPlayer:()=>({x:1000,feet:19,z:1000}),storage,canEdit:()=>false});
 const before=JSON.stringify(world.save());
 assert.equal((await bridge.place({asset:row(9).symbol,numericId:9,at:[500,19,500]})).ok,false);
 assert.equal(manual14.layer.size(),0);
 assert.equal(JSON.stringify(world.save()),before);
});
test('a failed mixed-builder Pack 2 rebuild preserves previous-good and cannot resurrect the rejected cell',async()=>{
 let failRebuild=false;
 const {world,storage,builder}=prepare({rebuildPack2(){
  if(failRebuild){failRebuild=false;throw Error('Pack 2 mesh rebuild failed');}
 }});
 const [first,second,rejected]=[[500,19,500],[510,19,500],[520,19,500]];
 const asset=row(59).symbol;
 assert.ok((await builder.place({asset,at:first})).ok);
 assert.ok((await builder.place({asset,at:second})).ok);
 assert.ok((await builder.place({asset:row(116).symbol,at:[530,19,500]})).ok);
 const before=new Map(storage.keys().map(key=>[key,storage.getItem(key)]));
 const base=JSON.stringify(world.save());
 const key=pack2StorageKey(world.seed);
 assert.equal(JSON.parse(before.get(key+'-backup')).cells.length,1);

 failRebuild=true;
 const result=await builder.place({asset,at:rejected});
 assert.equal(result.ok,false);
 assert.equal(result.storageUncertain,false);
 assert.equal(world.get(...rejected),BLOCK.AIR);
 assert.equal(JSON.stringify(world.save()),base);
 assert.equal(storage.getItem(key+'-backup'),before.get(key+'-backup'));
 assert.deepEqual(new Map(storage.keys().map(name=>[name,storage.getItem(name)])),before);
 const cold=loadPack2LiveWorld(storage,world.base).world;
 assert.equal(cold.get(...rejected),BLOCK.AIR);
 assert.deepEqual(cold.pack2Snapshot(),world.pack2Snapshot());

 storage.removeItem(key);
 storage.removeItem(key+'-journal');
 const fromBackup=loadPack2LiveWorld(storage,world.base).world;
 assert.equal(fromBackup.get(...first),59);
 assert.equal(fromBackup.get(...second),BLOCK.AIR);
 assert.equal(fromBackup.get(...rejected),BLOCK.AIR);
});

test('Pack 2 rollback removes a first journal that was installed before its write failed',async()=>{
 const {world,storage,builder}=prepare();
 const target=[500,19,500],key=pack2StorageKey(world.seed);
 const write=storage.setItem;
 storage.setItem=(name,bytes)=>{
  write(name,bytes);
  if(name===key+'-journal')throw Error('Interrupted Pack 2 journal');
 };
 const result=await builder.place({asset:row(59).symbol,at:target});
 assert.equal(result.ok,false);
 assert.equal(result.storageUncertain,false);
 assert.deepEqual(storage.keys(),[]);
 assert.equal(loadPack2LiveWorld(storage,world.base).world.get(...target),BLOCK.AIR);
 assert.equal(world.get(...target),BLOCK.AIR);
});

test('a newer Pack 2 generation survives a failed mixed-builder rebuild',async()=>{
 const newer=memory();
 const rejected=[500,19,500],external=[510,19,500];
 let replaced=false;
 const {world,storage,builder}=prepare({rebuildPack2(){
  if(replaced)return;
  replaced=true;
  for(const key of newer.keys())storage.setItem(key,newer.getItem(key));
  throw Error('Rebuild lost the live save generation');
 }});
 const externalWorld=new Pack2LiveWorld(world.base);
 assert.ok(externalWorld.placePack2(...external,59,{rotation:0}));
 assert.ok(savePack2LiveWorld(newer,externalWorld).ok);
 const result=await builder.place({asset:row(59).symbol,at:rejected});
 assert.equal(result.ok,false);
 assert.equal(result.storageUncertain,true);
 assert.equal(result.requiresRecovery,true);
 assert.deepEqual(storage.keys().map(key=>[key,storage.getItem(key)]),
  newer.keys().map(key=>[key,newer.getItem(key)]));
 const cold=loadPack2LiveWorld(storage,world.base).world;
 assert.equal(cold.get(...external),59);
 assert.equal(cold.get(...rejected),BLOCK.AIR);
});

test('a failed mixed-builder Pack 5 redraw preserves exact furnishing save history',async()=>{
 let failedRedraw=false;
 const {world,storage,builder,pack5}=prepare({rebuildPack5(){
  if(failedRedraw){failedRedraw=false;throw Error('Pack 5 redraw interrupted');}
 }});
 const variant=PACK5_BUILDER_CATALOG.find(row=>row.symbolicId==='pack5:080').variants[0];
 const anchors=[[540,19,500],[540,19,510],[540,19,520]];
 for(const [x,y,z] of anchors){
  assert.equal(world.get(x,y,z),BLOCK.AIR);
  assert.ok(world.set(x,y-1,z,BLOCK.STONE));
 }
 const place=at=>builder.place({asset:'pack5:080',at,variant});
 assert.ok((await place(anchors[0])).ok);
 assert.ok((await place(anchors[1])).ok);
 assert.ok((await builder.place({asset:row(116).symbol,at:[530,19,500]})).ok);
 const before=new Map(storage.keys().map(key=>[key,storage.getItem(key)]));
 const key=pack5SidecarKey(world.seed);
 assert.equal(JSON.parse(before.get(key+'.backup')).entries.length,1);

 failedRedraw=true;
 const result=await place(anchors[2]);
 assert.equal(result.ok,false);
 assert.equal(Boolean(result.storageUncertain),false);
 assert.equal(pack5.layer.count(),2);
 assert.equal(storage.getItem(key+'.backup'),before.get(key+'.backup'));
 assert.deepEqual(new Map(storage.keys().map(key=>[key,storage.getItem(key)])),before);
 storage.removeItem(key);
 storage.removeItem(key+'.journal');
 const cold=new Pack2LiveWorld(VoxelWorld.restore(world.save()));
 const previous=createPack5LiveAdapter(cold,{storage});
 assert.equal(previous.load.source,'backup');
 assert.equal(previous.layer.count(),1);
 assert.ok(previous.layer.cell(anchors[0]));
 assert.equal(previous.layer.cell(anchors[2]),null);
});

test('a newer Pack 5 generation during mixed-builder redraw survives and is not accepted by the stale session',async()=>{
 const newer=memory();
 const [rejected,external]=[[540,19,500],[540,19,510]];
 let redrew=false;
 const {world,storage,builder}=prepare({rebuildPack5(){
  assert.equal(redrew,false,'Do not redraw over uncertain external save state');
  redrew=true;
  for(const key of newer.keys())storage.setItem(key,newer.getItem(key));
 }});
 assert.ok(world.set(external[0],external[1]-1,external[2],BLOCK.STONE));
 const variant=PACK5_BUILDER_CATALOG.find(row=>row.symbolicId==='pack5:080').variants[0];
 const externalOwner=createPack5LiveAdapter(world,{storage:newer});
 assert.ok(externalOwner.layer.place('pack5:080',external,0,variant).ok);
 assert.ok(externalOwner.save().ok);

 const result=await builder.place({asset:'pack5:080',at:rejected,variant});
 assert.equal(result.ok,false);
 assert.equal(result.storageUncertain,true);
 assert.equal(result.requiresRecovery,true);
 assert.ok(redrew);
 assert.deepEqual(new Map(storage.keys().map(key=>[key,storage.getItem(key)])),
  new Map(newer.keys().map(key=>[key,newer.getItem(key)])));
 const cold=new Pack2LiveWorld(VoxelWorld.restore(world.save()));
 const loaded=createPack5LiveAdapter(cold,{storage});
 assert.ok(loaded.layer.cell(external));
 assert.equal(loaded.layer.cell(rejected),null);
});
