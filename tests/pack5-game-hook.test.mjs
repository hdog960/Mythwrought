import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BLOCK,collides} from '../src/voxel.mjs';
import {createPack5LiveAdapter} from '../src/pack5-integration/live-adapter.mjs';
import {savedPack5EditBlocker} from '../src/builder-assets/manual-five-pack-live.mjs';
import {pack5SidecarKey} from '../src/seeds.mjs';
const source=readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');
const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const w=()=>({seed:8,get(){return BLOCK.AIR;}});
test('opt-in adds exact furniture collisions without occupying an entire legacy cube',()=>{
  const world=w(),adapter=createPack5LiveAdapter(world);
  assert.equal(adapter.layer.place('pack5:080',[0,4,0]).ok,true);
  assert.equal(collides(world,.5,4.1,.5),false);
  world.pack5Collision=box=>adapter.collision(box);
  assert.equal(collides(world,.5,4.1,.5),true);
  assert.equal(world.get(0,4,0),BLOCK.AIR);
  assert.equal(collides(world,10,4,10),false);
});
test('game builder mode is explicit, never silently extends legacy block buttons',()=>{
  for(const id of ['pack5Enabled','pack5Family','pack5Variant','pack5Rotation','pack5Status'])
    assert.match(page,new RegExp('id="'+id+'"'));
  assert.match(source,/pack5Enabled\.addEventListener\('change'/);
  assert.match(source,/pack5Mode&&pack5Builder/);
  assert.match(source,/pack5Gpu\.draw/);
  assert.match(source,/resetPack5ForWorld\(\)/);
  assert.match(source,/pack5Builder\.importJson/);
  assert.match(page,/id="pack5Import"/);
  assert.match(page,/id="pack5ImportFile"/);
});

test('stock construction checks saved hydration before dispatching any physical owner',()=>{
  const start=source.indexOf('  function editOriginal(mode)');
  const gate=source.indexOf('const editBlocker=pendingConstructionEdit();',start);
  assert.ok(start>=0&&gate>start);
  for(const action of ['pack5Builder.placeFacing','manual14.placeMany','pack3.mutate','wallGates.toggle','applyBlockAction(']){
    const dispatch=source.indexOf(action,start);
    assert.ok(dispatch>gate,action+' must follow the single stock edit gate');
  }
  assert.match(source,/getEditBlocker:pendingConstructionEdit/);
  const importStart=source.indexOf('onImport:async raw=>{');
  const importGate=source.indexOf('const editBlocker=pendingConstructionEdit();',importStart);
  const importWrite=source.indexOf('restorePack3Portable(',importStart);
  assert.ok(importStart>=0&&importGate>importStart&&importWrite>importGate);
});

test('cold construction distinguishes an empty slot, a saved backup, and mounted ownership',()=>{
  const world=w(),key=pack5SidecarKey(world.seed),bytes=new Map();
  const storage={getItem(name){return bytes.get(name)??null;}};
  assert.equal(savedPack5EditBlocker(storage,world),null);
  bytes.set(key+'.backup','preserved historical data');
  assert.equal(savedPack5EditBlocker(storage,world)?.state,'pending');
  assert.equal(savedPack5EditBlocker(storage,world,{loading:true})?.state,'loading');
  assert.equal(savedPack5EditBlocker(storage,world,{failure:'player-overlap'})?.state,'retry');
  assert.equal(savedPack5EditBlocker(storage,world,{failure:'unavailable'})?.state,'protected');
  const unreadable={getItem(){throw Error('Access failed');}};
  assert.equal(savedPack5EditBlocker(unreadable,world)?.state,'protected');
  world.pack5Layer=createPack5LiveAdapter(world).layer;
  assert.equal(savedPack5EditBlocker(unreadable,world),null);
  assert.equal(savedPack5EditBlocker(storage,world,{mounted:false})?.state,'pending');
});

test('cold furniture stages standalone and combined uploads before completing the mount',()=>{
  const start=source.indexOf('  async function ensurePack5Loaded(){');
  const end=source.indexOf('  async function restoreSavedPack5Scene(){',start);
  const mount=source.slice(start,end);
  assert.match(mount,/let mounting=true;[\s\S]*if\(mounting\)\{for\(const key of affected\)recoveredUpper\.add\(key\);\}/);
  const phases=['try{renderer.refresh(eye());}','pack5Builder=candidate;pack5Gpu=renderer;',
    'if(candidate.restoredManual14||recoveredUpper.size){','try{refreshManual14Cells(cells);}','mounting=false;'];
  assert.ok(phases.every((phase,index)=>mount.indexOf(phase)>(index?mount.indexOf(phases[index-1]):-1)));
  assert.match(mount,/catch\(error\)\{renderer\.dispose\(\);throw error;\}/);
  assert.match(mount,/catch\(error\)\{abandonMount\(\);throw error;\}/);
});
