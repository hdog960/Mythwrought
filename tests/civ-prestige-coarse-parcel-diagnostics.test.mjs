import assert from 'node:assert/strict';
import test from 'node:test';
import {settlementRegionContains as region,settlementBiomeAt as biome} from '../src/civilization/site-discovery.mjs';
import {summarizeEmptyParcelMask as summarize} from '../tools/civilization/paired-theater-frontage.mjs';

test('exact Snow scope separates forty-three biome masks from parcel claims, without world reads',()=>{
  const placement={dimensions:[76,12,58],setbacks:1,orientations:[0]},center=[-4947,11,-3382],radius=48,seed=1417612859;
  const offsets=Array.from({length:9409},(_,i)=>({x:center[0]-38-radius+i%97,z:center[2]-29-radius+Math.floor(i/97)}));
  const causeAt=(x,z)=>!region(-7,-5,x,z)?['outside-region']:biome(x,z,seed)!=='snow'?['outside-biome']:[];
  assert.deepEqual(summarize({placement,center,radius,offsets,causeAt,approachOffsets:[[0,-1]]}),
    {overlappingCounts:{'outside-biome':43},approachClaim:0,witness:null,waterAndBearingChecked:false});
});

test('diagnostics separate overlapping real protection classes, preserve first witness and respect budget',()=>{
  const input={placement:{dimensions:[2,1,2],setbacks:0,orientations:[0]},center:[1,0,1],radius:1,
    offsets:[{x:0,z:0}],causeAt:(x,z)=>x===0&&z===0?['landmark']:x===1&&z===0?['district-tree']:x===0&&z===-1?['held-reservation']:[],
    approachOffsets:[[0,-1]]};
  assert.deepEqual(summarize(input),{overlappingCounts:{landmark:1,'district-tree':1,'held-reservation':0},
    approachClaim:1,witness:{origin:[0,0],at:[0,0],reasons:['landmark']},waterAndBearingChecked:false});
  assert.deepEqual(summarize({...input,expired:()=>true,causeAt:()=>assert.fail('read after deadline')}),
    {incomplete:true,reason:'diagnostic-budget',waterAndBearingChecked:false});
});
