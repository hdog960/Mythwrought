import assert from 'node:assert/strict';
import test from 'node:test';
import { createPack3LiveBridge } from '../src/builder-assets/pack3-live.mjs';
import { validatePack3ChunkVertexBudget, Pack3ChunkBudgetExceeded } from '../src/builder-assets/pack3-runtime.mjs';
import { requireFittedConstruction, SettlementLayoutRefusal, describeSettlementLayoutRefusal } from '../src/civilization/settlement-fit.mjs';
const rows = Array.from({length:150}, (_,i)=>({at:[448+i%14,17,-1136+Math.floor(i/14)],asset:'pack3:024',orientation:0}));
test('valid and prior refusals retain behavior; indexed inputs and costs remain immutable',()=>{
  assert.doesNotThrow(()=>validatePack3ChunkVertexBudget(rows.slice(0,40),{allowIndexed:true,allowRoofInstancing:true}));
  for(const allowIndexed of [false,true]) {
    assert.throws(()=>validatePack3ChunkVertexBudget(rows,{allowIndexed,allowRoofInstancing:true}),e=>{
      assert.ok(e instanceof Pack3ChunkBudgetExceeded);
      assert.equal(e.message,'Pack 3 physical chunk GPU budget exceeded');
      assert.equal(e.sectionKey,'28,-71,0');
      const d=e.pack3Budget;
      assert.ok(Object.isFrozen(d)&&Object.isFrozen(d.measured)&&Object.isFrozen(d.limits));
      assert.equal(d.category,'pack3-section-budget');
      assert.equal(d.measured.inputVertices,44100);
      assert.equal(d.measured.stage,allowIndexed?'base-indexed':'base-expanded');
      assert.equal(d.measured.vertices,allowIndexed?29400:44100);
      assert.equal(d.measured.bytes,allowIndexed?1146600:undefined);
      if(allowIndexed) {
        assert.ok(Object.isFrozen(d.lastCompaction));
        assert.equal(d.lastCompaction.stage,'contact-compact');
        assert.deepEqual(d.lastCompaction,{stage:'contact-compact',inputVertices:40800,vertices:10500,bytes:459600});
        assert.equal(d.limits.compactInputVertices,240000);
        assert.ok(d.lastCompaction.bytes > d.limits.bytes && d.lastCompaction.vertices < d.limits.vertices);
        assert.equal(d.roofInstancePlanRefused,true);
      } else assert.equal(d.lastCompaction,undefined);
      assert.throws(()=> requireFittedConstruction({ok:false,layoutConstraint:true,reason:e.message,
        sectionKey:e.sectionKey,pack3Budget:d}), error=>{
        assert.ok(error instanceof SettlementLayoutRefusal);
        assert.deepEqual(describeSettlementLayoutRefusal(error),{
          reason:e.message, sectionKey:e.sectionKey, pack3Budget:d,
        });
        return true;
      });
      return true;
    });
  }
  assert.deepEqual(describeSettlementLayoutRefusal(new SettlementLayoutRefusal('legacy')), {reason:'legacy'});
});
test('native bridge forwards the exact section refusal and performs no write',()=>{
  const world={seed:1,edits:new Map(),get:()=>0};
  const storage={getItem:()=>null,setItem:()=>assert.fail('write'),removeItem:()=>assert.fail('delete')};
  const bridge=createPack3LiveBridge(world,storage,{allowRoofInstancing:true});
  const baseline=world.pack3Runtime.serialize();
  const result=bridge.placeMany(rows);
  assert.deepEqual([result.ok,result.layoutConstraint,result.sectionKey],[false,true,'28,-71,0']);
  assert.equal(result.pack3Budget.lastCompaction.inputVertices>24000,true);
  assert.throws(()=>requireFittedConstruction(result),error=>{
    assert.deepEqual(describeSettlementLayoutRefusal(error),{reason:result.reason,sectionKey:result.sectionKey,pack3Budget:result.pack3Budget});
    return true;
  });
  assert.equal(world.pack3Runtime.serialize(),baseline);
});
test('the indexed vertex guard still refuses a section even below the new reference cap',()=>{
  const tooMany=Array.from({length:180},(_,i)=>({at:[448+i%16,17,-1136+Math.floor(i/16)],asset:'pack3:024',orientation:0}));
  assert.throws(()=>validatePack3ChunkVertexBudget(tooMany,{allowIndexed:true}),e=>{
    assert.ok(e instanceof Pack3ChunkBudgetExceeded);
    assert.equal(e.pack3Budget.limits.vertices,12000);
    assert.ok(e.pack3Budget.lastCompaction.vertices>12000);
    assert.ok(e.pack3Budget.lastCompaction.inputVertices<240000);
    return true;
  });
});
