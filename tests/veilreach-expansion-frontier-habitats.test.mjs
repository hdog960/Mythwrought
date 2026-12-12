import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {openNeedlewatchForestSource} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {frontierHabitats,readFrontierHabitat} from '../src/veilreach-expansion/frontier-habitats.mjs';

test('the Frontier habitat adapter resolves original supported terrain across six environments',()=>{
  const source=openNeedlewatchForestSource(27206,{get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null});
  const {gate,ravine,needlewalk}=source;
  const samples=[
    [[gate.x+.5,gate.floor+1,gate.z+.5],'windcut-sill'],
    [[gate.x+15.5,gate.floor+1,gate.z+.5],'windcut-hollow'],
    [[ravine.x+.5,ravine.floor+1,ravine.z+.5],'gleamstep-fault'],
    [[needlewalk.x+4.5,needlewalk.floor+1,needlewalk.z+.5],'needlewalk-aerie'],
    [[needlewalk.x+.5,needlewalk.floor-4,needlewalk.z+7.5],'survey-vault']
  ];
  for(const [point,id] of samples)assert.equal(readFrontierHabitat(source,point)?.id,'veilreach:habitat:'+id);
  let terrace;
  for(let dx=5;dx<=16&&!terrace;dx++)for(let dy=3;dy<=23&&!terrace;dy++){
    const candidate=[ravine.x+dx+.5,ravine.floor+dy,ravine.z-5.5];
    if(readFrontierHabitat(source,candidate)?.id.endsWith('gleamstep-terraces'))terrace=candidate;
  }
  assert.ok(terrace);
  const [x,feet,z]=samples[0][0];
  assert.equal(readFrontierHabitat(source,[x,feet+.2,z]),null);
  assert.equal(readFrontierHabitat({...source,get:(px,py,pz)=>
    px===Math.floor(x)&&py===feet-1&&pz===Math.floor(z)?BLOCK.AIR:source.get(px,py,pz)},[x,feet,z]),null);
  assert.equal(new Set(frontierHabitats.map(row=>row.id)).size,6);
  assert.ok(frontierHabitats.every(row=>row.resources.length&&(row.exposure==='enclosed'||row.flora.length+row.wildlife.length>0)));
});
