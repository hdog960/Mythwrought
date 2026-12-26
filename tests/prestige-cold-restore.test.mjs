// Differential controls for isolated point reads. Dense mode is the unmodified oracle.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ShatteredPeaksStrataWorld} from '../src/manual-biomes/shattered-peaks-strata.mjs';
import {SP2_HALO} from '../src/manual-biomes/shattered-peaks-terrace.mjs';
import {v6BiomeAt} from '../src/manual-biomes/v6-balanced-biomes.mjs';

const seed=27611;
function mountain(sign){
  for(let r=0;r<200;r++)for(let k=0;k<=r;k++){
    const x=sign*(16*r+15),z=-sign*16*k;
    if(v6BiomeAt(x,z,seed)?.name==='mountain')return [x,z];
  }
  assert.fail('no edge coordinate');
}
function hosts(read){
  let cache=new Map();
  class Columns extends ShatteredPeaksStrataWorld {
    originalAdmission(x,z){return read(x,z);}
  }
  const dense=new Columns(seed,{baseline:{naturalAndLandmarkBlock(){throw Error("unexpected baseline read")}}}),point=new Columns(seed,{baseline:{naturalAndLandmarkBlock(){throw Error("unexpected baseline read")}},entranceProbes:()=>cache});
  return {point,dense,end:()=>{cache=null}};
}
for(const sign of [-1,1])test('all veto distances, corners and sides at a signed tile edge '+sign,()=>{
  const [x,z]=mountain(sign);
  for(let r=0;r<=SP2_HALO+1;r++)for(const [a,b] of [[-1,-1],[-1,0],[1,1],[0,1],[0,-1],[1,0]]){
    const {dense,point,end}=hosts((u,v)=>u===x+a*r&&v===z+b*r?null:{cap:12,topY:219});
    const column=dense.terraceColumn(x,z);
    assert.equal(column?.clearance??0,r);
    assert.deepEqual(point.terraceColumn(x,z),column);
    for(const y of [3,12,13,18,19])assert.equal(point.addedMountainBlock(x,y,z),dense.addedMountainBlock(x,y,z));
    assert.equal(point.cachedTerraceTiles,0);
    end();
    assert.deepEqual(point.terraceColumn(x,z),column);
    assert.equal(point.cachedTerraceTiles,1);
  }
});
test('bounded demand cache, rejected center, nearer veto and errors never cross searches',()=>{
  const [x,z]=mountain(1);
  let calls=0;
  const {point,dense}=hosts((u,v)=>{
    calls++;
    if(u===x&&v===z+1)return null;
    return (u+2*v)%13===0?null:{cap:9,topY:113};
  });
  const expected=dense.terraceColumn(x,z);
  assert.equal(expected?.clearance??1,1);
  assert.deepEqual(point.terraceColumn(x,z),expected);
  const first=calls;
  assert.deepEqual(point.terraceColumn(x,z),expected);
  assert.equal(calls,first);
  for(let i=1;i<=4100;i++)point.addedMountainBlock(x+i,12,z);
  const before=calls;
  assert.deepEqual(point.terraceColumn(x,z),expected);
  assert(calls>before);
  const denied=hosts(()=>null);
  assert.equal(denied.point.terraceColumn(x,z),null);
  const failed=hosts(()=>{throw Error('source refused')});
  assert.throws(()=>failed.point.terraceColumn(x,z),/source refused/);
  assert.throws(()=>failed.point.terraceColumn(x,z),/source refused/);
});
