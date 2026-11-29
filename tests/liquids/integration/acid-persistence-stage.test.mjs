// Actual shared codec and acid owner staging, not a host save implementation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiquidEngine} from '../../../src/liquids/core/engine.mjs';
import {createLiquidPersistence} from '../../../src/liquids/core/persistence.mjs';
import {WATER_DEFINITION} from '../../../src/liquids/water/physics/definition.mjs';
import {LAVA_DEFINITION,lavaQuantities} from '../../../src/liquids/lava/physics/definition.mjs';
import {ACID_DEFINITION,acidQuantities,createAcidWaterRule} from '../../../src/liquids/acid/physics/definition.mjs';
import {AMBER_SAP_DEFINITION} from '../../../src/liquids/amber-sap/physics/definition.mjs';
import {RESONANCE_DEFINITION} from '../../../src/liquids/liquid-resonance/physics/definition.mjs';
import {createAcidReactionScheduler} from '../../../src/liquids/acid/physics/reaction-scheduler.mjs';
import {createAcidCorrosion} from '../../../src/liquids/acid/physics/corrosion.mjs';
import {stageAcidPersistence} from '../../../src/liquids/acid/physics/persistence-stage.mjs';
const definitions=[WATER_DEFINITION,LAVA_DEFINITION,ACID_DEFINITION,AMBER_SAP_DEFINITION,RESONANCE_DEFINITION];
const clone=v=>JSON.parse(JSON.stringify(v));
for(const y of [-210,-4,19,256])for(let u=1;u<=8;u++)test('acid companion admission and replay Y='+y+', water='+u,()=>{
  const A=[0,y,0],B=[1,y,0],S=[0,y,1],key=p=>p.join(','),open=new Set([A,B].map(key));let revision=7;
  const engineOptions={definitions,isLoaded:()=>true,isOpen:(...p)=>open.has(key(p)),reactionRules:[createAcidWaterRule({allowSettlement:true})]};
  const engine=createLiquidEngine(engineOptions);
  assert.ok(engine.insert(...A,'acid',3,acidQuantities(3,600)));
  assert.ok(engine.insert(...B,'water',u));
  const co={worldId:'world',policyId:'five',definitions,reactionRules:engineOptions.reactionRules};
  const codec=createLiquidPersistence(co);
  const reactionOptions={enabled:true,policyId:'acid-review'};
  const corrosionOptions={enabled:true,policyId:'acid-review',rules:[{material:'fixture',minStrength:1,threshold:600}],
    readMaterial:(...p)=>key(p)===key(S)?{id:'fixture',revision:'r1',protected:false}:null,canDamage:()=>true};
  const acid={version:1,worldId:'world',policyId:'five',revision,
    scheduler:createAcidReactionScheduler({...reactionOptions,engine,...engineOptions}).save(),
    corrosion:createAcidCorrosion({...corrosionOptions,engine,...engineOptions}).save()};
  const shared=codec.validate({...codec.migrateEngineSnapshot(engine.save()),revision,
    products:[{id:'prior',product:'fixture',productInputs:[{x:10,y,z:0,id:'lava',units:1,quantities:lavaQuantities(1,79)}]}]});
  const before=JSON.stringify({shared,acid});
  const opts={codec,shared,acid,expectedRevision:revision,readRevision:()=>revision,
    createLiquidEngine,engineOptions,reactionOptions,corrosionOptions,changed:[A],reactionVisits:2,corrosionVisits:2};
  const result=stageAcidPersistence(opts);
  assert.equal(result.status,'staged');assert.equal(result.shared.revision,8);assert.equal(result.acid.revision,8);
  assert.equal(result.report.waterUnits,Math.min(2,u));
  assert.equal(result.shared.resident.cells.reduce((sum,c)=>sum+c.units,0),3+u);
  assert.equal(result.shared.resident.cells.reduce((sum,c)=>sum+(c.quantities['acid-solute']??0),0),1800);
  assert.deepEqual(result.shared.products,shared.products);assert.deepEqual(result.shared.waterSources,shared.waterSources);
  assert.deepEqual(codec.decode(result.encoded),result.shared);assert.equal(JSON.stringify({shared,acid}),before);
  assert.equal(stageAcidPersistence({...opts,expectedRevision:6}).reason,'stale-revision');
  assert.throws(()=>stageAcidPersistence({...opts,acid:{...acid,revision:6}}));
  assert.throws(()=>stageAcidPersistence({...opts,acid:{...acid,worldId:'wrong'}}));
  const limited=createLiquidPersistence({...co,maxChars:result.encoded.length-1});
  assert.throws(()=>stageAcidPersistence({...opts,codec:limited}),RangeError);
  let calls=0;
  assert.equal(stageAcidPersistence({...opts,readRevision:()=>++calls===3?8:7}).reason,'stale-revision');
  revision=8;
  const next={...opts,shared:codec.decode(result.encoded),acid:clone(result.acid),expectedRevision:8,changed:[]};
  const nextResult=stageAcidPersistence(next);
  assert.equal(nextResult.status,'staged');assert.deepEqual(nextResult,stageAcidPersistence({...next,shared:clone(next.shared)}));
  assert.equal(nextResult.shared.resident.cells.reduce((sum,c)=>sum+c.units,0),3+u);
  assert.deepEqual(nextResult.shared.products,shared.products);
});
