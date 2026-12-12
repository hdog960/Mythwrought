import assert from 'node:assert/strict';
import test from 'node:test';
import {craftPreview,known} from '../src/age-of-artifice/cp/craft.mjs';
import {archipelagoFlora} from '../src/veilreach-expansion/frontier-archipelago-flora.mjs';
import {archipelagoMinerals} from '../src/veilreach-expansion/frontier-archipelago-minerals.mjs';
import {archipelagoMaterialBindings,archipelagoRecipes} from '../src/veilreach-expansion/frontier-archipelago-recipes.mjs';
import {frontierMaterialBindings,frontierRecipes} from '../src/veilreach-expansion/frontier-recipes.mjs';

test('the archipelago recipes use every new material proposal through the original settlement preview',t=>{
  const inputs=new Set(Object.values(archipelagoMaterialBindings));
  assert.equal(inputs.size,33);
  assert.deepEqual(Object.keys(archipelagoMaterialBindings).sort(),[
    ...archipelagoFlora.map(plant=>plant.harvest.resource),...archipelagoMinerals.map(ore=>ore.id)
  ].sort());
  const recipes=[...frontierRecipes,...archipelagoRecipes];
  const registry=[...known,...Object.values(frontierMaterialBindings),...inputs,
    ...recipes.flatMap(recipe=>recipe.outputs.map(line=>line.itemId))];
  assert.equal(new Set(registry).size,registry.length);
  const recipeIds=new Set(recipes.map(recipe=>recipe.id));
  assert.equal(recipeIds.size,recipes.length);
  const available=new Set([...known,...Object.values(frontierMaterialBindings),...inputs,
    ...frontierRecipes.flatMap(recipe=>recipe.outputs.map(line=>line.itemId))]);
  let relationships=0;
  for(const [index,recipe] of archipelagoRecipes.entries()){
    const stock=Object.fromEntries(recipe.ingredients.map(line=>[line.itemId,line.quantity]));
    assert.equal(Object.keys(stock).length,recipe.ingredients.length);
    assert.ok(recipe.ingredients.every(line=>available.has(line.itemId)),recipe.id);
    const capacity=Object.fromEntries([...recipe.ingredients,...recipe.outputs].map(line=>[line.itemId,20]));
    const before={revision:0,stock,capacity,applied:[]};
    const req={authority:'isolated-preview',expectedRevision:0,transactionId:'archipelago-craft-'+index,
      recipeId:recipe.id,stationRef:recipe.stationRef,elapsedTicks:recipe.durationTicks};
    const result=craftPreview(before,req,recipes,registry);
    assert.ok(result.ok,recipe.id+' '+result.reason);
    const output=recipe.outputs[0];
    assert.equal(result.state.stock[output.itemId],output.quantity);
    available.add(output.itemId);
    for(const {itemId} of recipe.ingredients){
      assert.equal(result.state.stock[itemId],0);
      inputs.delete(itemId);
      relationships++;
    }
    assert.equal(craftPreview(result.state,{...req,expectedRevision:1},recipes,registry).ok,false);
    const full={...before,stock:{...stock,[output.itemId]:20}};
    assert.equal(craftPreview(full,req,recipes,registry).reason,'insufficient-capacity');
  }
  assert.equal(inputs.size,0,[...inputs].join(', '));
  assert.ok(relationships>=30);
  t.diagnostic(`${archipelagoRecipes.length} recipes and ${relationships} ingredient relationships`);
});
