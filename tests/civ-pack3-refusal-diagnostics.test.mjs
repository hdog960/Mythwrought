import assert from 'node:assert/strict';
import test from 'node:test';
import { createPack3LiveBridge } from '../src/builder-assets/pack3-live.mjs';
import { validatePack3ChunkVertexBudget, Pack3ChunkBudgetExceeded, PACK3_RUNTIME_LIMIT,
  PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_EXPANDED_INPUT_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT }
  from '../src/builder-assets/pack3-runtime.mjs';
import { requireFittedConstruction, SettlementLayoutRefusal, describeSettlementLayoutRefusal } from '../src/civilization/settlement-fit.mjs';
const rows=Array.from({length:1500},(_,i)=>({at:[448+i%16,6+Math.floor(i/256),-1136+Math.floor((i%256)/16)],asset:'pack3:024',orientation:0}));
test('Pack 3 geometry policy is 10x while the construction save count is unchanged',()=>{
  assert.deepEqual([PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,PACK3_RUNTIME_EXPANDED_INPUT_LIMIT,
    PACK3_RUNTIME_INDEX_INPUT_LIMIT,PACK3_RUNTIME_LIMIT],[120000,240000,2400000,4096]);
  for(const allowIndexed of [false,true]){
    assert.doesNotThrow(()=>validatePack3ChunkVertexBudget(rows.slice(0,150),{allowIndexed,allowRoofInstancing:true}));
    assert.throws(()=>validatePack3ChunkVertexBudget(rows,{allowIndexed}),e=>{
      assert.ok(e instanceof Pack3ChunkBudgetExceeded);
      assert.equal(e.sectionKey,'28,-71,0');
      const d=e.pack3Budget;
      assert.ok(Object.isFrozen(d)&&Object.isFrozen(d.measured)&&Object.isFrozen(d.limits));
      assert.equal(d.limits.vertices,120000);
      assert.equal(d.measured.inputVertices,441000);
      if(allowIndexed){
        assert.equal(d.limits.compactInputVertices,2400000);
        assert.equal(d.limits.bytes,4320000);
        assert.ok(d.lastCompaction.vertices>65535);
      }
      assert.throws(()=>requireFittedConstruction({ok:false,layoutConstraint:true,reason:e.message,
        sectionKey:e.sectionKey,pack3Budget:d}),error=>{
        assert.ok(error instanceof SettlementLayoutRefusal);
        assert.deepEqual(describeSettlementLayoutRefusal(error),{reason:e.message,sectionKey:e.sectionKey,pack3Budget:d});
        return true;
      });
      return true;
    });
  }
  assert.deepEqual(describeSettlementLayoutRefusal(new SettlementLayoutRefusal('legacy')), {reason:'legacy'});
});
test('native bridge forwards the raised-limit section refusal without writing saves',()=>{
  const world={seed:1,edits:new Map(),get:()=>0};
  const storage={getItem:()=>null,setItem:()=>assert.fail('write'),removeItem:()=>assert.fail('delete')};
  const bridge=createPack3LiveBridge(world,storage,{allowRoofInstancing:false});
  const baseline=world.pack3Runtime.serialize();
  const result=bridge.placeMany(rows);
  assert.deepEqual([result.ok,result.layoutConstraint,result.sectionKey],[false,true,'28,-71,0']);
  assert.equal(result.pack3Budget.limits.vertices,120000);
  assert.equal(world.pack3Runtime.serialize(),baseline);
});
