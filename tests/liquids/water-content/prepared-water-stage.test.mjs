import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiquidEngine} from '../../../src/liquids/core/engine.mjs';
import {createLiquidPersistence} from '../../../src/liquids/core/persistence.mjs';
import {WATER_DEFINITION} from '../../../src/liquids/water/physics/definition.mjs';
import {createPreparedWaterStage} from '../../../src/liquids/water/content/prepared-water-stage.mjs';
const definitions=[WATER_DEFINITION],engineOptions={definitions,isLoaded:()=>true,isOpen:()=>true};
const codec=createLiquidPersistence({worldId:'world',policyId:'water',definitions});
for(let units=1;units<=8;units++)test('finite preparation with controlled authority: '+units,()=>{
  const engine=createLiquidEngine(engineOptions);
  assert.ok(engine.insert(0,0,0,'water',8));
  const shared=codec.migrateEngineSnapshot(engine.save()),before=JSON.stringify(shared);
  const request={world:'world',policy:'water',source:'finite-1',actor:'actor',attempt:'attempt',vessel:'vessel',station:'station',expectedRevision:0,cell:[0,0,0]};
  const authority={...request,resident:true,allowed:true,protected:false,finite:true,sourceEligible:true,vesselEligible:true,heatComplete:true,stationEligible:true,creative:false,unitsPerPortion:units};
  let current=authority;
  const config={codec,createLiquidEngine,engineOptions,readAuthority:()=>current,unitsPerPortion:units};
  const f=createPreparedWaterStage(config),r=f.stage({shared,request});
  assert.ok(r);assert.equal(r.debit.units,units);
  assert.deepEqual(r.proposedCredit,{item:'artifice:material:prepared-water-portion',quantity:1});
  assert.equal(r.shared.resident.cells[0]?.units??0,8-units);
  assert.deepEqual(codec.decode(r.encoded),r.shared);assert.equal(JSON.stringify(shared),before);
  for(const patch of [{finite:false},{sourceEligible:false},{vesselEligible:false},{heatComplete:false},{stationEligible:false},{protected:true},{resident:false},{allowed:false},{creative:true},{actor:'other'},{attempt:'other'},{source:'other'},{expectedRevision:1},{unitsPerPortion:9}]){
    current={...authority,...patch};assert.equal(f.stage({shared,request}),null);
  }
  current=authority;assert.equal(f.stage({shared:r.shared,request}),null);
  let calls=0;
  const changing=createPreparedWaterStage({...config,readAuthority:()=>++calls===1?authority:{...authority,heatComplete:false}});
  assert.equal(changing.stage({shared,request}),null);
  const dirty=createLiquidEngine(engineOptions);dirty.insert(0,0,0,'water',8,{trace:1});
  assert.equal(f.stage({shared:codec.migrateEngineSnapshot(dirty.save()),request}),null);
  assert.equal(JSON.stringify(shared),before);
});
