import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,VoxelWorld,meshChunk} from '../src/voxel.mjs';
import {runtimeMeshKey,runtimeSectionBounds,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {openNeedlewatchSource} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {openSurveyedCelestialFrontierSource} from '../src/veilreach-expansion/surveyed-source.mjs';

class SourceWorld extends VoxelWorld{
  constructor(source){super(source.profile.seed);this.source=source;}
  naturalAndLandmarkBlock(x,y,z){return this.source.get(x,y,z);}
}

test('Needlewatch merges supported masonry and carved rooms into the bounded natural section source',()=>{
  const seed=27206,ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const underlying=openSurveyedCelestialFrontierSource(seed,ground,{needlewalk:true});
  const source=openNeedlewatchSource(seed,ground);
  const {relay,vault,needlewalk}=source;
  assert.ok(relay&&vault&&needlewalk);
  assert.equal(source.profile.sourceVersion,'celestial-frontier-needlewatch-v1');
  const [rx,ry,rz,material]=relay.cells[0];
  assert.equal(underlying.get(rx,ry,rz),BLOCK.AIR);
  assert.equal(source.get(rx,ry,rz),material);
  const [vx,vy,vz]=vault.air.find(([x,y,z])=>x===needlewalk.x&&y===needlewalk.floor-4&&z===needlewalk.z+7);
  assert.notEqual(underlying.get(vx,vy,vz),BLOCK.AIR);
  assert.equal(source.get(vx,vy,vz),BLOCK.AIR);
  assert.ok(vault.hiddenPanel.every(cell=>source.get(...cell)!==BLOCK.AIR));
  const chunks=new Set([[rx,rz],[vx,vz]].map(([x,z])=>[Math.floor(x/16),Math.floor(z/16)].join(',')));
  const world=new SourceWorld(source);
  for(const key of chunks){
    const [cx,cz]=key.split(',').map(Number);
    const mask=source.sectionMask(cx,cz);
    assert.equal(source.sectionMask(cx,cz,true),mask);
    for(const section of [runtimeSectionForY(needlewalk.floor-5),runtimeSectionForY(needlewalk.floor+5)]){
      const runtimeKey=runtimeMeshKey(cx,cz,section);
      const {minY,maxY}=runtimeSectionBounds(section);
      let filled=false;
      for(let x=cx*16;x<cx*16+16&&!filled;x++)for(let z=cz*16;z<cz*16+16&&!filled;z++)
        for(let y=minY;y<=maxY&&!filled;y++)filled=source.get(x,y,z)!==BLOCK.AIR;
      assert.equal(source.occupied(runtimeKey),filled);
      if(filled)validateUpperSectionGeometry(meshChunk(world,cx,cz,section),new Float32Array());
    }
  }
  assert.ok(world.set(rx,ry,rz,BLOCK.AIR));
  const restored=new SourceWorld(openNeedlewatchSource(seed,ground));
  for(const edit of world.save().edits)assert.ok(restored.set(...edit));
  assert.equal(restored.get(rx,ry,rz),BLOCK.AIR);
  assert.deepEqual(restored.save(),world.save());
  const refused=openNeedlewatchSource(seed,ground,site=>site.id!=='veilreach:needlewalk');
  assert.deepEqual([refused.needlewalk,refused.relay,refused.vault],[null,null,null]);
});
