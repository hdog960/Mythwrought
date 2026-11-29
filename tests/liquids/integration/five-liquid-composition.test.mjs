// Cross-lane regression: the actual inherited definitions and core, not a second engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiquidEngine} from '../../../src/liquids/core/engine.mjs';
import {WATER_DEFINITION} from '../../../src/liquids/water/physics/definition.mjs';
import {LAVA_DEFINITION,lavaQuantities,WATER_LAVA_REACTION} from '../../../src/liquids/lava/physics/definition.mjs';
import {ACID_DEFINITION,acidQuantities,createAcidWaterRule} from '../../../src/liquids/acid/physics/definition.mjs';
import {AMBER_SAP_DEFINITION} from '../../../src/liquids/amber-sap/physics/definition.mjs';
import {RESONANCE_DEFINITION,resonanceQuantities} from '../../../src/liquids/liquid-resonance/physics/definition.mjs';
import {WATER_LAVA_SETTLEMENT_RULE,describeQuenchReceipt} from '../../../src/liquids/lava/physics/transactions.mjs';
const defs=[WATER_DEFINITION,LAVA_DEFINITION,ACID_DEFINITION,AMBER_SAP_DEFINITION,RESONANCE_DEFINITION];
const quantities=[{},lavaQuantities(8,80),acidQuantities(8,600),{},resonanceQuantities(8,8192)];
const totals=(snapshot,id)=>{
  let units=0,q={};
  for(const c of snapshot.cells.filter(c=>c.id===id)){
    units+=c.units;for(const [k,v] of Object.entries(c.quantities))q[k]=(q[k]||0)+v;
  }
  return [units,q];
};
for(const mode of ['fixed','rotating'])test('all five actual definitions conserve and replay in '+mode+' mode',()=>{
  const config={isLoaded:(x,y,z)=>y>=-210&&y<=256,
    isOpen:(x,y,z)=>y>=-4&&y<=2&&Math.abs(z)<=2&&defs.some((d,i)=>Math.abs(x-i*16)<=2),
    definitions:defs,lateralOrder:mode,maxCells:256,maxVisits:32};
  const e=createLiquidEngine(config);
  for(let i=0;i<5;i++)assert.equal(e.insert(i*16,2,0,defs[i].id,8,quantities[i]),true);
  for(let t=0;t<16;t++){
    e.tick(32);const s=e.save();
    for(let i=0;i<5;i++)assert.deepEqual(totals(s,defs[i].id),[8,quantities[i]]);
    if(t===5){
      const b=createLiquidEngine({...config,snapshot:JSON.parse(JSON.stringify(s))});
      assert.deepEqual(b.save(),s);
      for(let j=0;j<3;j++){assert.deepEqual(b.tick(32),e.tick(32));assert.deepEqual(b.save(),e.save());}
    }
  }
  for(const d of defs)assert.ok(e.save().cells.some(c=>c.id===d.id&&c.y<2));
});
test('coexisting proposal-only lava and opt-in acid preserve policy boundaries',()=>{
  const e=createLiquidEngine({isLoaded:()=>true,isOpen:()=>true,definitions:defs,
    reactionRules:[WATER_LAVA_REACTION,createAcidWaterRule({allowSettlement:true})]});
  assert.ok(e.insert(0,0,0,'water',8));assert.ok(e.insert(1,0,0,'lava',4,lavaQuantities(4,80)));
  assert.equal(e.proposeReaction(0,0,0,1,0,0)?.product,'lava-quench');
  assert.equal(e.planReaction(0,0,0,1,0,0),null);
  assert.ok(e.insert(10,0,0,'acid',4,acidQuantities(4,600)));assert.ok(e.insert(11,0,0,'water',4));
  const p=e.planReaction(10,0,0,11,0,0);assert.ok(p);assert.ok(e.commitReaction(p));
  assert.equal(e.getCell(10,0,0).units,6);assert.deepEqual(e.getCell(10,0,0).quantities,acidQuantities(4,600));
  assert.equal(e.getCell(11,0,0).units,2);assert.equal(e.commitReaction(p),null);
});
test('actual opt-in lava and acid settlement coexist across every 1..8 volume pair',()=>{
  for(let wu=1;wu<=8;wu++)for(let lu=1;lu<=8;lu++){
    const e=createLiquidEngine({isLoaded:()=>true,isOpen:()=>true,definitions:defs,
      reactionRules:[WATER_LAVA_SETTLEMENT_RULE,createAcidWaterRule({allowSettlement:true})]});
    assert.ok(e.insert(0,-210,0,'water',wu));assert.ok(e.insert(1,-210,0,'lava',lu,lavaQuantities(lu,79)));
    assert.ok(e.insert(10,0,0,'acid',4,acidQuantities(4,600)));assert.ok(e.insert(11,0,0,'water',4));
    assert.ok(e.insert(-10,256,0,'amber-sap',8));assert.ok(e.insert(-12,256,0,'liquid-resonance',8,resonanceQuantities(8,731)));
    const sap=e.getCell(-10,256,0),resonance=e.getCell(-12,256,0);
    const q=e.planReaction(1,-210,0,0,-210,0);assert.ok(q);
    const out=describeQuenchReceipt(e.commitReaction(q)),k=Math.min(wu,lu);assert.ok(out);
    assert.deepEqual([out.steamUnits,out.solidUnits,out.releasedHeat,out.fullVoxelCandidate],[k,k,k*79,k===8]);
    assert.equal(e.getCell(0,-210,0)?.units??0,wu-k);assert.equal(e.getCell(1,-210,0)?.units??0,lu-k);
    assert.equal((e.getCell(1,-210,0)?.quantities?.['lava-heat']??0)+out.releasedHeat,lu*79);
    assert.equal(e.commitReaction(q),null);
    const acid=e.planReaction(10,0,0,11,0,0);assert.ok(e.commitReaction(acid));
    assert.equal(e.getCell(10,0,0).units,6);assert.deepEqual(e.getCell(10,0,0).quantities,acidQuantities(4,600));
    assert.ok(e.getCell(-10,256,0)===sap&&e.getCell(-12,256,0)===resonance);
  }
});
