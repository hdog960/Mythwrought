import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../src/voxel.mjs';
import {UPPER_MIN_Y} from '../src/world-height.mjs';
import {orientedParts, rotateCellOffset} from '../src/block-packs/pack-5/fixture.mjs';
import {resolvePack5BuilderAsset} from '../src/pack5-integration/catalog.mjs';
import {createPack5ConstructionLayer} from '../src/pack5-integration/construction-layer.mjs';

const key=at=>at.join(',');
function backing({symbolicId,anchor,rotation,variant}){
  const {descriptor}=resolvePack5BuilderAsset(symbolicId,variant);
  switch(descriptor.attachment){
    case 'floor':return orientedParts(descriptor,rotation).map(({cell:[x,y,z]})=>[x+anchor[0],y+anchor[1]-1,z+anchor[2]]);
    case 'ceiling':return [[anchor[0],anchor[1]+1,anchor[2]]];
    case 'wall':return [rotateCellOffset([0,0,-1],rotation).map((n,i)=>n+anchor[i])];
    default:return [];
  }
}
function fixture(options){
  const stone=new Set();
  const world={seed:19,get:(...at)=>stone.has(key(at))?BLOCK.STONE:BLOCK.AIR};
  const layer=createPack5ConstructionLayer(world,options);
  function place(symbolicId,anchor,rotation=0,variant=null) {
    for(const at of backing({symbolicId,anchor,rotation,variant}))stone.add(key(at));
    assert.equal(layer.place(symbolicId,anchor,rotation,variant).ok,true);
  }
  return {layer,place};
}
function assertExact(layer, probes){
 const expected=new Set(layer.list().flatMap(backing).map(key));
 for(const at of probes)assert.equal(layer.supportsLegacyCell(at),expected.has(key(at)),key(at));
}
test('exact rotated floor and wall, ceiling, unattached, negative cells, and shared backing',()=>{
  const {layer,place}=fixture();
  for(let r=0;r<4;r++){
    place('pack5:082',[-20-r*5,7,-8],r);
    place('pack5:079',[-20-r*5,8,-3],r);
  }
  place('pack5:095',[-11,7,-18],2);
  place('pack5:080',[-12,7,-18]);
  place('pack5:079',[-3,7,0],0);
  place('pack5:079',[-3,7,-2],2);
  const shared=[-3,7,-1], probes=[shared,[-11,8,-18],[-12,6,-18],[-1000,7,-12]];
  for(const row of layer.list()) for(const [x,y,z] of backing(row))
    probes.push([x,y,z],[x,y-1,z],[x+1,y,z],[x,y,z+1]);
  assertExact(layer,probes);
  assert.equal(layer.remove([-3,7,0]),true);
  assert.equal(layer.supportsLegacyCell(shared),true);
  assert.equal(layer.remove([-3,7,-2]),true);
  assert.equal(layer.supportsLegacyCell(shared),false);
  assertExact(layer,probes);
  let comparisons=0;
  const absent=new Proxy([-1000,7,-12],{get(at,property,receiver){
    if(/^[012]$/.test(String(property)))comparisons++;
    return Reflect.get(at,property,receiver);
  }});
  assert.equal(layer.supportsLegacyCell(absent),false);
  assert.ok(comparisons<=8,'query must not compare its coordinates against every fixture');
});
test('failed restore retains prior supports and successful restore replaces them',()=>{
  const {layer,place}=fixture();
  place('pack5:083',[0,8,0]);
  const a=layer.snapshot();
  assert.equal(layer.supportsLegacyCell([0,7,0]),true);
  place('pack5:083',[8,8,0]);
  const b=layer.snapshot(), onlySecond={...b,entries:b.entries.filter(r=>r[0]===8)};
  assert.throws(()=>layer.restore({...onlySecond,entries:[...onlySecond.entries,...onlySecond.entries]}));
  assert.throws(()=>layer.restore({...a,seed:20}));
  assertExact(layer,[[0,7,0],[8,7,0]]);
  let during=[];
  assert.ok(layer.restore(onlySecond,{mountManual14:()=>{
    during=[[0,7,0],[8,7,0]].map(at=>layer.supportsLegacyCell(at));
    return {layer:{get:()=>null}};
  }}));
  assert.deepEqual(during,[true,true]);
  assert.equal(layer.supportsLegacyCell([0,7,0]),false);
  assert.equal(layer.supportsLegacyCell([8,7,0]),true);
});
test('upper observers see exact interim state and rollback leaves no cached support',()=>{
  const at=[-8,UPPER_MIN_Y+1,-6], floor=[at[0],at[1]-1,at[2]];
  let fail=false, layer, seen=[];
  const rig=fixture({upperRebuild(){seen.push(layer.supportsLegacyCell(floor));if(fail)throw Error('test-only upper refusal');}});
  layer=rig.layer;
  rig.place('pack5:083',at);
  assert.deepEqual(seen,[true]);
  assert.equal(layer.supportsLegacyCell(floor),true);
  fail=true;
  assert.equal(layer.remove(at),false);
  assert.equal(seen.at(-1),false);
  assert.equal(layer.supportsLegacyCell(floor),true);
  assert.throws(()=>layer.restore({...layer.snapshot(),entries:[]}),/test-only upper refusal/);
  assert.equal(seen.at(-1),true);
  assert.equal(layer.supportsLegacyCell(floor),true);
  fail=false;
  assert.equal(layer.remove(at),true);
  fail=true;
  assert.equal(layer.place('pack5:083',at).ok,false);
  assert.equal(seen.at(-1),true);
  assert.equal(layer.supportsLegacyCell(floor),false);
});
