import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {createManual14SavedBridge,prepareManual14MasonryRecovery} from '../src/builder-assets/manual14-layer.mjs';
import {createPack5ConstructionLayer} from '../src/pack5-integration/construction-layer.mjs';
import {createPack5LiveAdapter} from '../src/pack5-integration/live-adapter.mjs';
import {savedPack5EditBlocker} from '../src/builder-assets/manual-five-pack-live.mjs';
import {pack5TerrainVertices,createPack5GpuStream} from '../src/pack5-integration/terrain-buffer.mjs';
import {pack5SidecarKey,loadPack5SidecarSafe,savePack5SidecarSafe} from '../src/pack5-integration/sidecar-storage.mjs';
import {saveFingerprint} from '../src/persistence.mjs';
const store=()=>{const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){m.set(k,v);},removeItem:k=>m.delete(k)};};
const plainWorld=(seed=7)=>{const m=new Map();return {seed,get(x,y,z){return m.get([x,y,z].join(','))??0;},
  set(x,y,z,id){m.set([x,y,z].join(','),id);return true;}};};
function mockGl(){
  const deleted=[],draws=[],uploads=[];
  return {ARRAY_BUFFER:34962,STATIC_DRAW:35044,FLOAT:5126,TRIANGLES:4,NO_ERROR:0,
    deleted,draws,uploads,createBuffer(){return {};},deleteBuffer(v){deleted.push(v);},
    getError(){return 0;},bindBuffer(){},bufferData(_target,data){uploads.push(data);},
    vertexAttribPointer(){},drawArrays(...args){draws.push(args);}};
}
test('production 9-float pipeline packs authentic indexed shape triangles without cube impostors',()=>{
  const layer=createPack5ConstructionLayer(plainWorld());
  assert.equal(layer.place('pack5:080',[0,4,0]).ok,true);
  const mesh=layer.meshAt([0,4,0]),packed=pack5TerrainVertices(mesh);
  assert.equal(packed.length,mesh.indices.length*9);
  for(let i=0;i<mesh.indices.length;i++){
    const index=mesh.indices[i],a=index*3,b=i*9;
    assert.deepEqual([...packed.slice(b,b+3)],[...mesh.positions.slice(a,a+3)]);
    assert.equal(packed[b+8],0);
  }
  assert.throws(()=>pack5TerrainVertices({...mesh,indices:[99999,2,3]}));
  assert.throws(()=>pack5TerrainVertices({...mesh,positions:new Float32Array([NaN,0,0])}));
});
test('bounded GL overlay uses one game-pipeline draw and does not reupload unchanged geometry',()=>{
  const gl=mockGl(),layer=createPack5ConstructionLayer(plainWorld());
  layer.place('pack5:080',[0,4,0]);
  layer.place('pack5:080',[100,4,0]);
  const stream=createPack5GpuStream(gl,layer,{maxInstances:2,maxDistance:40});
  assert.equal(stream.refresh([.5,4,3]),true);
  assert.equal(stream.stats().instances,1);
  assert.equal(gl.uploads.length,1);
  assert.equal(stream.refresh([.5,4,3]),false);
  const n=stream.draw({atPos:0,atColor:1,atUv:2,atMat:3});
  assert.ok(n>0);
  assert.equal(gl.draws.length,1);
  assert.equal(gl.draws[0][0],gl.TRIANGLES);
  layer.place('pack5:080',[2,4,0]);
  assert.equal(stream.refresh([.5,4,3]),true);
  assert.equal(stream.stats().instances,2);
  assert.equal(gl.deleted.length,1);
  stream.dispose();
  assert.equal(gl.deleted.length,2);
  assert.equal(stream.stats().vertices,0);
});
test('independent Pack 5 checksum sidecar survives new world/session without touching schema-1 saves',()=>{
  const storage=store(),w=new VoxelWorld(179),before=JSON.stringify(w.save());
  const first=createPack5ConstructionLayer(w);
  assert.equal(first.place('pack5:080',[0,19,0]).ok,true);
  const saved=savePack5SidecarSafe(storage,first),key=pack5SidecarKey(w.seed);
  assert.equal(saved.count,1);
  assert.ok(storage.getItem(key+'.journal'));
  const next=createPack5ConstructionLayer(w);
  assert.equal(loadPack5SidecarSafe(storage,next).count,1);
  assert.deepEqual(next.snapshot(),first.snapshot());
  assert.equal(JSON.stringify(w.save()),before);
  assert.equal(w.save().schema,1);
  assert.ok([...storage.m.keys()].every(k=>k.startsWith(key)));
});
test('original market counter reopens on a full Pack 2 plank and refuses an open door as backing',()=>{
  const storage=store(),base=new VoxelWorld(179);
  for(const x of [0,2])for(const y of [18,19])base.set(x,y,0,BLOCK.AIR);
  const world=new Pack2LiveWorld(base);
  assert.equal(world.placePack2(0,18,0,59,{rotation:0}),true);
  assert.equal(world.placePack2(2,18,0,67,{rotation:0,open:true}),true);
  const before=JSON.stringify(world.save()),pack2=world.pack2Snapshot();
  const first=createPack5LiveAdapter(world,{storage});
  assert.equal(first.layer.place('pack5:086',[0,19,0],2,'ledger-service').ok,true);
  assert.equal(first.layer.place('pack5:086',[2,19,0],2,'ledger-service').ok,false);
  assert.equal(first.supportsLegacyCell([0,18,0]),true);
  first.save();
  const reopened=createPack5LiveAdapter(new Pack2LiveWorld(base,pack2.cells),{storage});
  assert.equal(reopened.load.source,'journal');
  assert.equal(reopened.load.count,1);
  assert.deepEqual(reopened.snapshot(),first.snapshot());
  assert.equal(JSON.stringify(world.save()),before);
  assert.deepEqual(world.pack2Snapshot(),pack2);
});
test('the original blackiron anvil keeps its authored Oak deck and exact cold attachment',()=>{
  const storage=store(),base=new VoxelWorld(27206),anvil=[13,19,11],deck=[13,18,11],blocked=[16,19,11];
  for(const cell of [anvil,deck,blocked,[16,18,11]])base.set(...cell,BLOCK.AIR);
  base.set(13,17,11,BLOCK.STONE);
  const world=new Pack2LiveWorld(base);
  assert.equal(world.placePack2(...deck,59,{rotation:0}),true);
  assert.equal(world.placePack2(16,18,11,67,{rotation:0,open:true}),true);
  const before=JSON.stringify(world.save()),pack2=world.pack2Snapshot();
  const placed=createPack5LiveAdapter(world,{storage});
  assert.equal(placed.layer.place('pack5:088',anvil,0,'blackiron-horn').ok,true);
  assert.deepEqual(placed.layer.place('pack5:088',blocked,0,'blackiron-horn'),
    {ok:false,reason:'Missing world attachment'});
  assert.ok(placed.save().ok);
  const reopened=createPack5LiveAdapter(new Pack2LiveWorld(base,pack2.cells),{storage});
  assert.equal(reopened.layer.cell(anvil).variant,'blackiron-horn');
  assert.deepEqual(reopened.snapshot(),placed.snapshot());
  assert.equal(JSON.stringify(world.save()),before);
  assert.deepEqual(world.pack2Snapshot(),pack2);
});
test('Fired Brick and mounted Pack 1/4 fixtures restore together with both attachment directions intact',()=>{
  const storage=store(),world=plainWorld(),manual=createManual14SavedBridge(world,storage);
  world.manual14Layer=manual.layer;
  const furnishings=createPack5LiveAdapter(world,{storage});
  world.pack5Layer=furnishings.layer;
  const backing=[2,19,3],lamp=[2,19,2],counterFloor=[4,18,2];
  assert.ok(furnishings.layer.place('pack5:080',backing,1,'kiln-soldier-course').ok);
  assert.ok(manual.placeMany([{asset:'pack4:064',numericId:177,orientation:0,at:lamp},
    {asset:'pack1:002',numericId:10,at:counterFloor}]).ok);
  assert.ok(furnishings.layer.place('pack5:086',[4,19,2],2,'ledger-service').ok);
  assert.ok(furnishings.save().ok);
  const exact=JSON.stringify([...storage.m]);
  const reopened=plainWorld(),initial=createManual14SavedBridge(reopened,storage);
  assert.match(initial.blocked,/Missing certified structural mount/);
  reopened.manual14Layer=initial.layer;
  const mountManual14=prepareManual14MasonryRecovery(reopened,storage,initial,{});
  const recovered=createPack5LiveAdapter(reopened,{storage,mountManual14});
  assert.equal(reopened.manual14Layer,initial.layer);
  assert.deepEqual(recovered.snapshot(),furnishings.snapshot());
  assert.deepEqual(recovered.restoredManual14.snapshot(),manual.snapshot());
  assert.equal(JSON.stringify([...storage.m]),exact);
  reopened.manual14Layer=recovered.restoredManual14.layer;
  reopened.pack5Layer=recovered.layer;
  assert.equal(recovered.layer.remove(backing),false);
  assert.throws(()=>recovered.layer.restore({...recovered.snapshot(),entries:recovered.snapshot().entries.slice(1)}),/supports a mounted/);
  assert.equal(recovered.restoredManual14.remove(counterFloor).ok,false);

  const key=pack5SidecarKey(world.seed),raw=JSON.stringify({...recovered.snapshot(),entries:[[...backing,'pack5:081',0,'sunburst-encaustic']]});
  storage.setItem(key+'.journal',JSON.stringify({version:1,seed:world.seed,checksum:saveFingerprint(raw),raw}));
  const journalBytes=JSON.stringify([...storage.m]);
  const fresh=plainWorld(),old=createManual14SavedBridge(fresh,storage);
  const fallback=createPack5LiveAdapter(fresh,{storage,mountManual14:prepareManual14MasonryRecovery(fresh,storage,old,{})});
  assert.equal(fallback.load.source,'primary');
  assert.deepEqual(fallback.restoredManual14.snapshot(),manual.snapshot());
  assert.throws(()=>fallback.save(),/Unreconciled Pack 5 sidecar journal/);
  assert.equal(JSON.stringify([...storage.m]),journalBytes);
  storage.removeItem(key);
  assert.throws(()=>createPack5LiveAdapter(fresh,{storage,mountManual14:prepareManual14MasonryRecovery(fresh,storage,old,{})}),
    /no saved bytes changed/);
  assert.ok(recovered.restoredManual14.remove(lamp).ok);
  assert.equal(recovered.layer.remove(backing),true);
});
test('malformed and cross-seed sidecars fail closed and do not destroy original or current placements',()=>{
  const s=store(),a=createPack5ConstructionLayer(plainWorld());
  a.place('pack5:080',[0,4,0]);
  savePack5SidecarSafe(s,a);
  const key=pack5SidecarKey(7),raw=s.getItem(key);
  const b=createPack5ConstructionLayer(plainWorld(8));
  assert.equal(loadPack5SidecarSafe(s,b).count,0);
  assert.deepEqual(b.snapshot().entries,[]);
  s.setItem(key,'{invalid');
  assert.throws(()=>savePack5SidecarSafe(s,a));
  assert.equal(s.getItem(key),'{invalid');
  assert.equal(a.count(),1);
  s.setItem(key+'.journal','bad-checksum');
  assert.throws(()=>loadPack5SidecarSafe(s,createPack5ConstructionLayer(plainWorld())));
  s.setItem(key,raw);
});
test('live action mode never mines legacy ID 0–8 voxels, and refuses placement inside player',()=>{
  const w=plainWorld();
  w.set(0,3,0,BLOCK.STONE);
  const a=createPack5LiveAdapter(w);
  const eye=[.5,4.5,2],aim=[0,-1,-2];
  assert.equal(a.removeFacing(eye,aim).ok,false);
  assert.equal(w.get(0,3,0),BLOCK.STONE);
  const inspect=a.inspect([.5,5.5,.5],[0,-1,0]);
  assert.deepEqual(inspect.adjacent,[0,4,0]);
  const blocked=a.placeFacing([.5,5.5,.5],[0,-1,0],'pack5:080',0,null,{x:.5,feet:4,z:.5});
  assert.equal(blocked.ok,false);
  assert.equal(a.layer.count(),0);
  const placed=a.placeFacing([.5,5.5,.5],[0,-1,0],'pack5:080',0,null,{x:5,feet:4,z:5});
  assert.equal(placed.ok,true);
  assert.equal(w.get(0,4,0),BLOCK.AIR);
  assert.equal(a.layer.count(),1);
});
test('save failure rolls back Pack 5 placement without editing base world bytes',()=>{
  const s=store(),w=plainWorld();
  w.set(0,3,0,BLOCK.STONE);
  const a=createPack5LiveAdapter(w,{storage:s});
  s.setItem(pack5SidecarKey(7),'CORRUPT');
  const res=a.placeFacing([.5,5.5,.5],[0,-1,0],'pack5:080',0,null,{x:5,feet:4,z:5});
  assert.equal(res.ok,false);
  assert.equal(a.layer.count(),0);
  assert.equal(w.get(0,3,0),BLOCK.STONE);
  assert.equal(s.getItem(pack5SidecarKey(7)),'CORRUPT');
});

test('a stale live Pack 5 placement preserves another writer’s valid primary and journal',()=>{
 const s=store(),w=plainWorld();
 for(const x of [0,2,4])w.set(x,3,0,BLOCK.STONE);
 const first=createPack5LiveAdapter(w,{storage:s});
 const place=(adapter,x)=>adapter.placeFacing([x+.5,5.5,.5],[0,-1,0],'pack5:080',0,null,{x:20,feet:4,z:20});
 assert.ok(place(first,0).ok);
 const stale=createPack5LiveAdapter(w,{storage:s}),mounted=stale.snapshot();
 assert.ok(place(first,2).ok);
 const newest=new Map(s.m);

 assert.equal(place(stale,4).ok,false);
 assert.deepEqual(stale.snapshot(),mounted);
 assert.deepEqual(s.m,newest);
 assert.deepEqual(createPack5LiveAdapter(w,{storage:s}).snapshot(),first.snapshot());
});

test('a stale Pack 5 adapter rejects explicit save and import even when stored bytes are valid',()=>{
 const s=store(),w=plainWorld();
 w.set(0,3,0,BLOCK.STONE);
 const first=createPack5LiveAdapter(w,{storage:s});
 const stale=createPack5LiveAdapter(w,{storage:s}),mounted=stale.snapshot();
 assert.ok(first.layer.place('pack5:080',[0,4,0]).ok);
 assert.ok(first.save().ok);
 const newest=new Map(s.m);

 assert.throws(()=>stale.save(),/outside this session/);
 assert.throws(()=>stale.importJson(JSON.stringify(mounted),{confirmReplace:true}),/outside this session/);
 assert.deepEqual(stale.snapshot(),mounted);
 assert.deepEqual(s.m,newest);
});

test('failed canonical write is compensated so next reload cannot resurrect rejected furniture',()=>{
  const s=store(),w=plainWorld(),layer=createPack5ConstructionLayer(w);
  s.removeItem=k=>s.m.delete(k);
  layer.place('pack5:080',[0,4,0]);
  savePack5SidecarSafe(s,layer);
  const key=pack5SidecarKey(7),old=JSON.stringify(layer.snapshot()),oldJournal=s.getItem(key+'.journal');
  layer.place('pack5:080',[4,4,0]);
  const originalSet=s.setItem;let fail=true;
  s.setItem=(k,v)=>{
    if(k===key&&fail){fail=false;throw Error('Injected primary write failure');}
    return originalSet(k,v);
  };
  assert.throws(()=>savePack5SidecarSafe(s,layer),/previous sidecar and journal verified intact/);
  assert.equal(s.getItem(key),old);
  assert.equal(s.getItem(key+'.journal'),oldJournal);
  const restored=createPack5ConstructionLayer(w);
  assert.equal(loadPack5SidecarSafe(s,restored).count,1);
  assert.equal(JSON.stringify(restored.snapshot()),old);
});
test('a Pack 5 write interrupted during backup preserves a competing writer’s full save triple',()=>{
 const s=store(),w=plainWorld(),layer=createPack5ConstructionLayer(w);
 for(const x of [0,2,4])w.set(x,3,0,BLOCK.STONE);
 assert.ok(layer.place('pack5:080',[0,4,0]).ok);
 savePack5SidecarSafe(s,layer);
 const competingStore=store();
 for(const [key,value] of s.m)competingStore.setItem(key,value);
 const competing=createPack5ConstructionLayer(w);
 loadPack5SidecarSafe(competingStore,competing);
 assert.ok(competing.place('pack5:080',[2,4,0]).ok);
 savePack5SidecarSafe(competingStore,competing);
 const latest=new Map(competingStore.m);

 assert.ok(layer.place('pack5:080',[4,4,0]).ok);
 const initialWrite=s.setItem;
 const backupKey=pack5SidecarKey(w.seed)+'.backup';
 let interrupted=false;
 s.setItem=(key,value)=>{
  initialWrite(key,value);
  if(!interrupted&&key===backupKey){
   interrupted=true;
   for(const [key,value] of latest)initialWrite(key,value);
  }
 };
 assert.throws(()=>savePack5SidecarSafe(s,layer),/journal recovery uncertain/);
 assert.deepEqual(s.m,latest);
 const recovered=createPack5ConstructionLayer(w);
 loadPack5SidecarSafe(s,recovered);
 assert.deepEqual(recovered.snapshot(),competing.snapshot());
});
test('explicit Pack 5 import rejects cross-seed and conflict without consent, preserves backup',()=>{
  const s=store(),w=plainWorld(),a=createPack5LiveAdapter(w,{storage:s});
  a.layer.place('pack5:080',[0,4,0]);
  a.save();
  const old=JSON.stringify(a.snapshot()),key=pack5SidecarKey(7);
  const fixture=createPack5ConstructionLayer(w);
  fixture.place('pack5:080',[4,4,0],2);
  const raw=JSON.stringify(fixture.snapshot());
  assert.throws(()=>a.importJson(raw),/confirmation/);
  assert.throws(()=>a.importJson(JSON.stringify({...fixture.snapshot(),seed:8}),{confirmReplace:true}),/sidecar/);
  assert.throws(()=>a.importJson(raw,{confirmReplace:true,playerBox:[4,4,0,5,6,1]}),/overlaps/);
  assert.equal(JSON.stringify(a.snapshot()),old);
  const accepted=a.importJson(raw,{confirmReplace:true});
  assert.equal(accepted.count,1);
  assert.deepEqual(a.snapshot(),fixture.snapshot());
  assert.equal(s.getItem(key+'.backup'),old);
  assert.equal(loadPack5SidecarSafe(s,createPack5ConstructionLayer(w)).count,1);
});

test('2048 placed physical objects retain bounded draw budgets and shape selection',()=>{
  const w=plainWorld(7),layer=createPack5ConstructionLayer(w);
  const total=2048;
  for(let i=0;i<total;i++){
    const at=[(i%64)*3,4,Math.floor(i/64)*3];
    assert.equal(layer.place('pack5:080',at,i%4).ok,true,'position '+i);
  }
  assert.equal(layer.count(),total);
  const snapshot=layer.snapshot();
  assert.equal(snapshot.entries.length,total);
  const restored=createPack5ConstructionLayer(w);
  assert.equal(restored.restore(snapshot),true);
  assert.equal(restored.count(),total);
  const ray=restored.raycast([.5,4.5,2],[0,0,-4],6);
  assert.equal(ray?.symbolicId,'pack5:080');
  assert.ok(ray.distance>=1&&ray.distance<=2);
  assert.equal(restored.collidesPack5([.45,4.4,.45,.55,4.6,.55]),true);
  assert.equal(restored.collidesPack5([500,4,500,500.2,4.2,500.2]),false);
  const gl=mockGl(),stream=createPack5GpuStream(gl,restored);
  assert.equal(stream.refresh([.5,4.5,2]),true);
  assert.ok(stream.stats().instances>0&&stream.stats().instances<=16);
  assert.ok(stream.stats().bytes<=2*1024*1024);
  assert.equal(gl.uploads.length,1);
  assert.ok(stream.draw({atPos:0,atColor:1,atUv:2,atMat:3})>0);
  stream.dispose();
  assert.equal(gl.deleted.length,1);
});

test('dense room renders substantially more than 16 authentic furnishings without exceeding GPU or draw budgets',()=>{
  const gl=mockGl(),layer=createPack5ConstructionLayer(plainWorld());
  for(let x=0;x<8;x++)for(let z=0;z<8;z++)
    assert.equal(layer.place('pack5:080',[x,4,z],(x+z)%4).ok,true);
  const stream=createPack5GpuStream(gl,layer);
  for(let i=0;i<24&&stream.stats().pendingPages>0||i===0;i++)
    stream.refresh([4,4,4],Date.now()+i*1000);
  const stats=stream.stats();
  assert.ok(stats.instances>16,'16-instance cutoff must be removed');
  assert.deepEqual([stats.visibleCandidates,stats.instances,stats.budgetExcluded,stats.pendingPages],[64,64,0,0]);
  assert.ok(stats.pages>0&&stats.pages<=80);
  assert.ok(stats.bytes<=20*1024*1024,'resident GPU budget');
  assert.ok(stats.maxUploadedPageBytes<=384*1024,'incremental upload budget');
  assert.ok(gl.uploads.every(a=>a.byteLength<=384*1024));
  const before=gl.uploads.length;
  stream.refresh([4.1,4,4.1],Date.now()+25000);
  assert.equal(gl.uploads.length,before,'stable spatial pages must not reupload on small moves');
  const n=stream.draw({atPos:0,atColor:1,atUv:2,atMat:3});
  assert.ok(n>0);
  assert.equal(stream.stats().drawCalls,stats.pages);
  stream.refresh([500,4,500],Date.now()+26000);
  assert.equal(stream.stats().bytes,0,'far pages evicted');
  assert.equal(stream.stats().instances,0);
  stream.dispose();
});
test('stale pages are suppressed after a failed GPU upload; recovery never leaks old buffer',()=>{
  const gl=mockGl(),layer=createPack5ConstructionLayer(plainWorld());
  layer.place('pack5:080',[0,4,0]);
  const stream=createPack5GpuStream(gl,layer),at=[.5,4,2],now=1000;
  stream.refresh(at,now);
  assert.equal(stream.stats().instances,1);
  layer.place('pack5:080',[2,4,0]);
  const normal=gl.bufferData;let errorCode=0;
  gl.bufferData=(...args)=>{normal(...args);errorCode=1285;};
  gl.getError=()=>{const code=errorCode;errorCode=0;return code;};
  stream.refresh(at,now+100);
  assert.equal(stream.stats().instances,0,'outdated geometry may not masquerade as current');
  assert.equal(stream.draw({atPos:0,atColor:1,atUv:2,atMat:3}),0);
  assert.equal(stream.stats().uploadFailures,1);
  assert.ok(gl.deleted.length>=1,'failed staged GPU buffer freed');
  gl.bufferData=normal;
  stream.refresh(at,now+1100);
  assert.equal(stream.stats().instances,2);
  assert.equal(stream.stats().uploadFailures,1);
  assert.ok(stream.draw({atPos:0,atColor:1,atUv:2,atMat:3})>0);
  stream.dispose();
  assert.equal(stream.stats().bytes,0);
});

test('the stock Pack 5 mount retires interrupted world requests across a rapid same-seed return', async () => {
  const storage = store();
  const seedA = 179, seedB = 2026, firstA = new VoxelWorld(seedA), worldB = new VoxelWorld(seedB);
  const a = [0,19,0], journalOnly = [2,19,0], b = [4,19,0];
  for (const cell of [a, journalOnly, b]) {
    firstA.set(...cell, BLOCK.AIR);
    worldB.set(...cell, BLOCK.AIR);
  }
  const protectedA = createPack5LiveAdapter(firstA, {storage}), protectedB = createPack5LiveAdapter(worldB, {storage});
  assert.ok(protectedA.layer.place('pack5:080', a).ok);
  protectedA.save();
  const keyA = pack5SidecarKey(seedA), beforePrimary = storage.getItem(keyA);
  assert.ok(protectedA.layer.place('pack5:080', journalOnly, 1).ok);
  protectedA.save();
  const journalSnapshot = protectedA.snapshot();
  // Restore just the preceding primary. The actual owner wrote the other two slots.
  storage.setItem(keyA, beforePrimary);
  assert.ok(protectedB.layer.place('pack5:080', b, 2).ok);
  protectedB.save();
  const bytes = new Map(storage.m);
  const reopenedA = VoxelWorld.restore(firstA.save());

  // Use the stock host bodies. Only module timing and the DOM/WebGL ports are
  // supplied by this native harness.
  const source = readFileSync(new URL('../src/main.mjs', import.meta.url), 'utf8');
  function hostCode(start, end) {
    const begin = source.indexOf(start), finish = source.indexOf(end, begin);
    assert.ok(begin >= 0 && finish > begin);
    return source.slice(begin, finish);
  }
  const reset = hostCode('  function resetPack5ForWorld(){', '  // G2B only:');
  const mount = hostCode('  async function ensurePack5Loaded(){', "  pack5Enabled.addEventListener('change'")
    .replace("import('./pack5-integration/live-adapter.mjs')", 'requestAdapter()')
    .replace("import('./pack5-integration/terrain-buffer.mjs')", 'requestGpu()');
  assert.match(mount, /requestAdapter\(\)/);
  assert.match(mount, /requestGpu\(\)/);
  let ready;
  const module = new Promise(resolve => { ready = resolve; });
  const gl = mockGl();
  const host = new Function('ports', `
    const { firstA, storage: localStorage, gl, requestAdapter, requestGpu,
      savedPack5EditBlocker, createManual14SavedBridge, prepareManual14MasonryRecovery } = ports;
    const document = { getElementById: () => ({}), createElement: () => ({}) };
    const pack5Family = { replaceChildren(){}, append(){} }, pack5Status = {};
    const alphaPreview = false, storageReadOnly = false, caveSession = null, temporalSlot = null;
    const developmentHost = null, villagePlayLease = null;
    const constructionLease = () => villagePlayLease;
    const player = { x: 1, feet: 22, z: 3 }, eye = () => [1, 23.55, 3];
    const manual14MeshCache = new Map(), refreshPack5Variants = () => {};
    const rebuildUpperPack5 = () => { throw Error('Unexpected upper geometry'); };
    const refreshManual14Cells = rebuildUpperPack5;
    let pack5Builder = null, pack5Gpu = null, pack5LoadFailure = null, pack5Mode = false;
    let pack5LoadPromise = null, pack5LoadWorld = null, creativePack5Owned = false, pack5ToggleEpoch = 0;
    let world = firstA, manual14 = createManual14SavedBridge(world, localStorage);
    ${reset}
    ${mount}
    return {
      ensure: ensurePack5Loaded,
      switchTo(next) {
        world = next;
        manual14 = createManual14SavedBridge(world, localStorage);
        resetPack5ForWorld();
      },
      get builder() { return pack5Builder; },
      get gpu() { return pack5Gpu; }
    };
  `)({ firstA, storage, gl, requestAdapter: () => module, requestGpu: () => Promise.resolve({createPack5GpuStream}),
    savedPack5EditBlocker, createManual14SavedBridge, prepareManual14MasonryRecovery });

  const retiredA = host.ensure();
  host.switchTo(worldB);
  const retiredB = host.ensure();
  host.switchTo(reopenedA);
  const current = host.ensure();
  const opened = [];
  ready({createPack5LiveAdapter(world, options) {
    opened.push(world);
    return createPack5LiveAdapter(world, options);
  }});

  assert.deepEqual(await Promise.all([retiredA, retiredB, current]), [false, false, true]);
  assert.deepEqual(opened, [reopenedA]);
  assert.equal(firstA.pack5Layer, undefined);
  assert.equal(worldB.pack5Layer, undefined);
  assert.equal(reopenedA.pack5Layer, host.builder.layer);
  assert.equal(host.builder.load.recovered, true);
  assert.deepEqual(host.builder.snapshot(), journalSnapshot);
  assert.ok(host.builder.layer.cell(journalOnly));
  assert.equal(host.builder.layer.cell(b), null);

  const attrs = {atPos:0,atColor:1,atUv:2,atMat:3}, formerGpu = host.gpu;
  assert.ok(formerGpu.draw(attrs) > 0);
  assert.equal(formerGpu.refresh([4096, 23.55, 4096]), true);
  assert.equal(formerGpu.draw(attrs), 0);
  assert.deepEqual(host.builder.snapshot(), journalSnapshot);
  assert.equal(formerGpu.refresh([1, 23.55, 3]), true);
  assert.ok(formerGpu.draw(attrs) > 0);
  host.switchTo(worldB);
  assert.equal(formerGpu.draw(attrs), 0);
  assert.equal(formerGpu.stats().bytes, 0);
  assert.equal(host.builder, null);
  assert.equal(await host.ensure(), true);
  assert.deepEqual(opened, [reopenedA, worldB]);
  assert.equal(worldB.pack5Layer, host.builder.layer);
  assert.deepEqual(host.builder.snapshot(), protectedB.snapshot());
  assert.equal(host.builder.layer.cell(journalOnly), null);
  assert.ok(host.gpu.draw(attrs) > 0);
  assert.deepEqual(storage.m, bytes);
});
