import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {craftPreview,known} from '../src/age-of-artifice/cp/craft.mjs';
import {openFrontierCavern} from '../src/veilreach-expansion/frontier-caverns.mjs';
import {archipelagoDungeons} from '../src/veilreach-expansion/frontier-archipelago-dungeons.mjs';
import {frontierEncounters} from '../src/veilreach-expansion/frontier-encounters.mjs';
import {frontierRecipes,frontierMaterialBindings} from '../src/veilreach-expansion/frontier-recipes.mjs';
import {archipelagoRecipes,archipelagoMaterialBindings} from '../src/veilreach-expansion/frontier-archipelago-recipes.mjs';
import {frontierFieldRecipes,frontierFieldBindings} from '../src/veilreach-expansion/frontier-field-recipes.mjs';
import {frontierSpecialists,frontierSpecialistRecipes,frontierCaveRelics,planFrontierCaveRelic,
  observeFrontierCaveRelic} from '../src/veilreach-expansion/frontier-progression.mjs';

test('forty-eight authored equipment identities use available native material proposals and original Artifice transitions',()=>{
  const earlier=[...frontierRecipes,...archipelagoRecipes,...frontierFieldRecipes];
  const recipes=[...earlier,...frontierSpecialistRecipes],equipment=new Set();
  const base=[...known,...Object.values(frontierMaterialBindings),...Object.values(archipelagoMaterialBindings),
    ...Object.values(frontierFieldBindings),...earlier.flatMap(row=>row.outputs.map(output=>output.itemId))];
  for(const recipe of recipes)for(const output of recipe.outputs)
    if(/^artifice:(tool|equipment):/.test(output.itemId))equipment.add(output.itemId);
  assert.equal(equipment.size,48);
  assert.equal(frontierSpecialists.length,26);
  const kinds=new Set(frontierSpecialists.map(row=>row.capability));
  assert.ok(kinds.size>=7);
  const knownIds=[...base,...frontierSpecialistRecipes.flatMap(row=>row.outputs.map(output=>output.itemId))];
  assert.equal(knownIds.length,new Set(knownIds).size);
  const available=new Set(base);
  for(const [index,recipe] of frontierSpecialistRecipes.entries()){
    assert.ok(recipe.ingredients.every(row=>available.has(row.itemId)),recipe.id);
    const stock=Object.fromEntries(recipe.ingredients.map(row=>[row.itemId,row.quantity]));
    const capacity=Object.fromEntries([...recipe.ingredients,...recipe.outputs].map(row=>[row.itemId,18]));
    const state={revision:0,stock,capacity,applied:[]};
    const request={authority:'isolated-preview',expectedRevision:0,transactionId:'frontier-specialist-'+index,
      recipeId:recipe.id,stationRef:recipe.stationRef,elapsedTicks:recipe.durationTicks};
    const result=craftPreview(state,request,recipes,knownIds);
    assert.ok(result.ok,recipe.id);
    const id=recipe.outputs[0].itemId;
    assert.equal(result.state.stock[id],1);
    assert.equal(craftPreview(result.state,{...request,expectedRevision:1},recipes,knownIds).ok,false);
    available.add(id);
  }
});

test('sixty artifact candidates include six original cavern recovery sites with authentic source witnesses',()=>{
  const artifacts=[
    'veilreach:artifact:surveyors-spirit-level','veilreach:artifact:warden-vane',
    ...archipelagoDungeons.map(row=>row.reward),...frontierEncounters.map(row=>row.reward),
    ...frontierCaveRelics.map(row=>row.id)
  ];
  assert.equal(artifacts.length,60);
  assert.equal(new Set(artifacts).size,60);
  const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  for(const relic of frontierCaveRelics){
    const source=openFrontierCavern(27206,terrain,relic.cavern);
    const plan=planFrontierCaveRelic(source);
    assert.equal(plan?.id,relic.id);
    const [x,feet,z]=source.cavern.landmark.point;
    const player={x:x+.5,feet,z:z+.5,onGround:true};
    const request={source,world:source,player,isResident:()=>true,mode:'survival',
      verifyInspection:receipt=>receipt.id===relic.id&&receipt.profile===source.profile};
    assert.deepEqual(observeFrontierCaveRelic(request),{id:relic.id,cavern:relic.cavern,cell:plan.cell});
    assert.equal(observeFrontierCaveRelic({...request,verifyInspection:()=>false}),null);
    assert.equal(observeFrontierCaveRelic({...request,mode:'creative'}),null);
    const edited={...source,edits:new Map([[plan.cell.join(','),source.get(...plan.cell)]])};
    assert.equal(observeFrontierCaveRelic({...request,world:edited}),null);
  }
});
