// Pack 3 portable backup and restore tests. Never alter canonical schema-1.
import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {createManual14SavedBridge} from '../src/builder-assets/manual14-layer.mjs';
import {createPack3LiveBridge,pack3OverlayKey} from '../src/builder-assets/pack3-live.mjs';
import {PACK3_PORTABLE_FORMAT,PACK3_PRE_IMPORT_SUFFIX,PACK3_PORTABLE_MAX_BYTES,
 exportPack3Portable,inspectPack3Portable,restorePack3Portable} from '../src/builder-assets/pack3-portable.mjs';

const store=()=>{
 const map=new Map();
 return {map,getItem:k=>map.get(k)??null,
 setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
};
const air=seed=>({seed,edits:new Map(),get:()=>BLOCK.AIR});
const put=(bridge,id,cell,yaw=0)=>bridge.mutate({mode:'place',
 id,cell,orientation:yaw,player:{x:500,feet:17,z:500},rebuild:()=>{}});
test('explicit separate archive preserves 17 physical IDs and rotations without changing legacy schema-1',()=>{
 const world=new VoxelWorld(179),storage=store(),bridge=createPack3LiveBridge(world,storage);
 const before=JSON.stringify(world.save());
 for(let i=0;i<17;i++){
  const result=put(bridge,109+i,[75+i,18,70],i<4?0:i%4);
  assert.equal(result.ok,true,JSON.stringify({id:109+i,result}));
 }
 const archive=exportPack3Portable(bridge,world,storage);
 const decoded=JSON.parse(archive);
 assert.equal(decoded.format,PACK3_PORTABLE_FORMAT);
 assert.equal(decoded.schema,1);assert.equal(decoded.seed,179);
 assert.equal(decoded.overlay.entries.length,17);
 assert.ok(archive.length<PACK3_PORTABLE_MAX_BYTES);
 const info=inspectPack3Portable(archive,world);
 assert.equal(info.count,17);
 const freshStore=store(),freshWorld=VoxelWorld.restore(world.save());
 const fresh=createPack3LiveBridge(freshWorld,freshStore);
 const imported=restorePack3Portable(archive,fresh,freshWorld,freshStore,{approved:true});
 assert.equal(imported.requiresReload,true);
 const reloaded=createPack3LiveBridge(VoxelWorld.restore(freshWorld.save()),freshStore);
 assert.equal(reloaded.runtime.size(),17);
 for(let i=0;i<17;i++){
  assert.equal(reloaded.getAt(75+i,18,70)?.id,109+i);
  assert.equal(reloaded.getAt(75+i,18,70)?.yaw,i<4?0:i%4);
 }
 assert.equal(JSON.stringify(world.save()),before);
 assert.equal(JSON.stringify(freshWorld.save()),before);
});
test('wrong seed, malformed JSON, unknown symbols and invalid rotation reject before any storage write',()=>{
 const world=air(10),storage=store(),bridge=createPack3LiveBridge(world,storage);
 const valid=exportPack3Portable(bridge,world,storage);
 for(const malformed of [
  '{not-json',
  JSON.stringify({...JSON.parse(valid),seed:11}),
  JSON.stringify({...JSON.parse(valid),format:'other'}),
  JSON.stringify({...JSON.parse(valid),overlay:{
   ...JSON.parse(valid).overlay,entries:[{at:[0,10,0],asset:'pack3:099',orientation:0}]
  }}),
  JSON.stringify({...JSON.parse(valid),overlay:{
   ...JSON.parse(valid).overlay,entries:[{at:[0,10,0],asset:'pack3:023',orientation:3}]
  }})
 ]){
  assert.throws(()=>inspectPack3Portable(malformed,world));
  assert.throws(()=>restorePack3Portable(malformed,bridge,world,storage,{approved:true}));
 }
 assert.equal(storage.map.size,0);
});
test('explicit approval and verified pre-import copy protect current physical data',()=>{
 const world=air(12),storage=store(),bridge=createPack3LiveBridge(world,storage);
 assert.equal(put(bridge,116,[0,10,0],1).ok,true);
 const old=storage.getItem(pack3OverlayKey(12)),newStorage=store();
 const newWorld=air(12),candidate=createPack3LiveBridge(newWorld,newStorage);
 assert.equal(put(candidate,117,[1,10,0],3).ok,true);
 const archive=exportPack3Portable(candidate,newWorld,newStorage);
 assert.throws(()=>restorePack3Portable(archive,bridge,world,storage),/Explicit/);
 assert.equal(storage.getItem(pack3OverlayKey(12)),old);
 const imported=restorePack3Portable(archive,bridge,world,storage,{approved:true});
 assert.equal(imported.requiresReload,true);
 assert.equal(storage.getItem(pack3OverlayKey(12)+PACK3_PRE_IMPORT_SUFFIX),old);
 assert.equal(createPack3LiveBridge(air(12),storage).getAt(1,10,0).id,117);
 assert.equal(createPack3LiveBridge(air(12),storage).getAt(0,10,0),null);
});
test('corrupt Pack 3 primary is retained exactly before an explicitly approved recovery',()=>{
 const world=air(14),disk=store(),bridge=createPack3LiveBridge(world,disk);
 assert.equal(put(bridge,116,[0,10,0],1).ok,true);
 const valid=exportPack3Portable(bridge,world,disk);
 const key=pack3OverlayKey(14);disk.setItem(key,'{damaged');
 const protectedBridge=createPack3LiveBridge(air(14),disk);
 assert.match(protectedBridge.blocked,/protected/);
 assert.throws(()=>exportPack3Portable(protectedBridge,world,disk));
 const info=restorePack3Portable(valid,protectedBridge,world,disk,{approved:true});
 assert.equal(info.requiresReload,true);
 assert.equal(disk.getItem(key+PACK3_PRE_IMPORT_SUFFIX),'{damaged');
 assert.equal(createPack3LiveBridge(air(14),disk).getAt(0,10,0).yaw,1);
});
test('concurrent tab write prevents import and preserves newer data',()=>{
 const world=air(18),disk=store(),older=createPack3LiveBridge(world,disk);
 const concurrent=createPack3LiveBridge(air(18),disk);
 assert.equal(put(concurrent,116,[0,10,0],1).ok,true);
 const bytes=disk.getItem(pack3OverlayKey(18));
 const archive=exportPack3Portable(concurrent,air(18),disk);
 assert.throws(()=>restorePack3Portable(archive,older,world,disk,{approved:true}),/outside this tab/);
 assert.equal(disk.getItem(pack3OverlayKey(18)),bytes);
});
test('storage quota or readback failure during import restores previous physical sidecar',()=>{
 const world=air(19),disk=store(),bridge=createPack3LiveBridge(world,disk);
 assert.equal(put(bridge,116,[0,10,0],1).ok,true);
 const before=disk.getItem(pack3OverlayKey(19));
 const preImport=bridge.key+PACK3_PRE_IMPORT_SUFFIX;
 disk.setItem(preImport,JSON.stringify({...JSON.parse(before),entries:[]}));
 const beforeImport=new Map(disk.map);
 const otherDisk=store(),other=createPack3LiveBridge(air(19),otherDisk);
 assert.equal(put(other,117,[1,10,0],3).ok,true);
 const archive=exportPack3Portable(other,air(19),otherDisk);
 const originalSet=disk.setItem;
 let first=true;
 disk.setItem=(k,v)=>{
  if(k===pack3OverlayKey(19)&&first){first=false;throw Error('simulated quota');}
  return originalSet(k,v);
 };
 assert.throws(()=>restorePack3Portable(archive,bridge,world,disk,{approved:true}),/quota/);
 assert.deepEqual(disk.map,beforeImport);
 assert.equal(createPack3LiveBridge(air(19),disk).getAt(0,10,0).yaw,1);
});
test('physical backup import fails on a player-edited cell without changing stored world',()=>{
 const original=air(21),storage=store(),bridge=createPack3LiveBridge(original,storage);
 const sourceStore=store(),sourceWorld=air(21),source=createPack3LiveBridge(sourceWorld,sourceStore);
 assert.equal(put(source,116,[5,10,5],1).ok,true);
 const archive=exportPack3Portable(source,sourceWorld,sourceStore);
 original.edits.set('5,10,5',BLOCK.STONE);
 assert.throws(()=>restorePack3Portable(archive,bridge,original,storage,{approved:true}),/Occupied/);
 assert.equal(storage.map.size,0);
});

test('portable restore and live Mine preserve Pack 3 backing for an original Pack 4 chimney',()=>{
 const seed=180,world=air(seed),storage=store(),bridge=createPack3LiveBridge(world,storage);
 const roof=[0,10,0],chimney=[0,11,0];
 assert.ok(bridge.placeMany([{at:roof,asset:'pack3:025',orientation:0}]).ok);
 const manual=createManual14SavedBridge(world,storage);
 world.manual14Layer=manual.layer;
 assert.ok(manual.placeMany([{at:chimney,asset:'pack4:063',numericId:176,orientation:0}]).ok);
 const sourceWorld=air(seed),sourceStorage=store(),source=createPack3LiveBridge(sourceWorld,sourceStorage);
 const archive=exportPack3Portable(source,sourceWorld,sourceStorage);
 const before=new Map(storage.map);
 assert.throws(()=>inspectPack3Portable(archive,world),/supports mounted Pack 1\/4/);
 assert.throws(()=>restorePack3Portable(archive,bridge,world,storage,{approved:true}),/supports mounted Pack 1\/4/);
 assert.match(bridge.mutate({mode:'mine',cell:roof,rebuild:()=>assert.fail('Refused edit rebuilt the mesh')}).reason,
  /supports mounted Pack 1\/4/);
 assert.deepEqual(storage.map,before);
 assert.ok(bridge.runtime.get(roof));
 assert.ok(manual.layer.get(chimney));
 const retained=exportPack3Portable(bridge,world,storage);
 assert.equal(restorePack3Portable(retained,bridge,world,storage,{approved:true}).requiresReload,false);

 assert.ok(manual.remove(chimney).ok);
 assert.ok(restorePack3Portable(archive,bridge,world,storage,{approved:true}).requiresReload);
 assert.equal(createPack3LiveBridge(air(seed),storage).runtime.size(),0);
});

test('portable restore does not replace a newer primary published before readback',()=>{
 const seed=27,world=air(seed),disk=store(),live=createPack3LiveBridge(world,disk);
 assert.ok(put(live,116,[0,10,0]).ok);
 const primary=disk.getItem(live.key);
 const incomingWorld=air(seed),incomingStore=store(),incoming=createPack3LiveBridge(incomingWorld,incomingStore);
 assert.ok(put(incoming,117,[1,10,0]).ok);
 const archive=exportPack3Portable(incoming,incomingWorld,incomingStore);
 const externalStore=store(),external=createPack3LiveBridge(air(seed),externalStore);
 assert.ok(put(external,118,[2,10,0]).ok);
 const newer=externalStore.getItem(live.key),set=disk.setItem;
 let published=false;
 disk.setItem=(key,raw)=>{
  set(key,raw);
  if(key===live.key&&!published){
   published=true;
   set(key,newer);
  }
 };
 assert.throws(()=>restorePack3Portable(archive,live,world,disk,{approved:true}));
 assert.equal(disk.getItem(live.key),newer);
 assert.equal(live.runtime.serialize(),primary);
 assert.equal(createPack3LiveBridge(air(seed),disk).getAt(2,10,0).id,118);
});

test('a verified v1 portable import stays editable, exportable and exact in previous-good after cold load',()=>{
 const seed=29,world=air(seed),sourceStorage=store(),source=createPack3LiveBridge(world,sourceStorage);
 const roof=[0,10,0],second=[1,10,0];
 assert.ok(put(source,116,roof,1).ok);
 const decoded=JSON.parse(exportPack3Portable(source,world,sourceStorage));
 const {format,worldId}=decoded.overlay;
 decoded.overlay={entries:[{orientation:'east',asset:'pack3:069',at:roof}],worldId,seed,format};
 const archive=JSON.stringify(decoded),stored=JSON.stringify(decoded.overlay);
 const disk=store(),target=air(seed),owner=createPack3LiveBridge(target,disk);
 assert.equal(restorePack3Portable(archive,owner,target,disk,{approved:true}).requiresReload,true);
 assert.equal(disk.getItem(owner.key),stored);

 const cold=air(seed),mounted=createPack3LiveBridge(cold,disk);
 assert.equal(mounted.getAt(...roof)?.yaw,1);
 assert.equal(exportPack3Portable(mounted,cold,disk),archive);
 assert.equal(restorePack3Portable(archive,mounted,cold,disk,{approved:true}).requiresReload,false);
 assert.equal(disk.getItem(owner.key),stored);
 assert.ok(put(mounted,117,second,3).ok);
 assert.equal(disk.getItem(mounted.backupKey),stored);
 const reopened=createPack3LiveBridge(air(seed),disk);
 assert.equal(reopened.getAt(...roof)?.yaw,1);
 assert.equal(reopened.getAt(...second)?.yaw,3);
});

test('a verified v1 projection still rejects raw storage replacement and unsupported in-memory edits',()=>{
 const seed=31,disk=store(),world=air(seed),bridge=createPack3LiveBridge(world,disk);
 assert.ok(put(bridge,116,[0,10,0],1).ok);
 const primary=disk.getItem(bridge.key);
 disk.setItem(bridge.key,JSON.stringify(JSON.parse(primary),null,2));
 assert.match(put(bridge,117,[1,10,0],3).reason,/changed outside this session/);
 assert.throws(()=>exportPack3Portable(bridge,world,disk),/changed outside this tab/);

 const before=new Map(disk.map);
 const cold=air(seed),mounted=createPack3LiveBridge(cold,disk);
 assert.ok(mounted.runtime.placeMany([{at:[1,10,0],asset:'pack3:070',orientation:3}]));
 assert.match(put(mounted,117,[2,10,0]).reason,/not identical to the verified storage record/);
 assert.throws(()=>exportPack3Portable(mounted,cold,disk),/not identical to the verified storage record/);
 assert.deepEqual(disk.map,before);
});
