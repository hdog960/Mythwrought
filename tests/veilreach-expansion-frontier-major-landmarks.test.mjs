import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {openArchipelagoStructure} from '../src/veilreach-expansion/frontier-archipelago-structures.mjs';
import {frontierMajorLandmarks,observeFrontierMajorLandmark} from '../src/veilreach-expansion/frontier-major-landmarks.mjs';

const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};

test('thirty-six major landmarks require their own physically supported original silhouettes',()=>{
  const count=36;
  assert.equal(frontierMajorLandmarks.length,count);
  assert.equal(new Set(frontierMajorLandmarks.map(row=>row.id)).size,count);
  assert.equal(new Set(frontierMajorLandmarks.map(row=>row.structure)).size,count);
  assert.equal(new Set(frontierMajorLandmarks.map(row=>row.clue)).size,count);
  const sources=new Set();
  for(const row of frontierMajorLandmarks){
    const source=openArchipelagoStructure(27206,terrain,row.structure);
    sources.add(source.profile.sourceVersion);
    const [x,feet,z]=source.structure.point;
    const pose={x:x+.5,feet,z:z+.5,onGround:true};
    const captured=observeFrontierMajorLandmark(source,source,pose,()=>true);
    assert.equal(captured?.id,row.id);
    assert.deepEqual(captured.point,[x,feet,z]);
    assert.ok(captured.silhouette.every(point=>source.get(...point)!==BLOCK.AIR));
    assert.equal(observeFrontierMajorLandmark(source,source,{...pose,onGround:false},()=>true),null);
    const [crown]=captured.silhouette;
    assert.equal(observeFrontierMajorLandmark(source,source,pose,(...cell)=>worldKey(...cell)!==worldKey(...crown)),null);
    const edited={...source,edits:new Map([[worldKey(...crown),source.get(...crown)]])};
    assert.equal(observeFrontierMajorLandmark(source,edited,pose,()=>true),null);
  }
  assert.equal(sources.size,count);
});
