import assert from 'node:assert/strict';
import test from 'node:test';
import {craftPreview,known} from '../src/age-of-artifice/cp/craft.mjs';
import {frontierFlora} from '../src/veilreach-expansion/frontier-flora.mjs';
import {frontierMinerals} from '../src/veilreach-expansion/frontier-minerals.mjs';
import {frontierWildlife} from '../src/veilreach-expansion/frontier-wildlife.mjs';
import {frontierMaterialBindings,frontierRecipes} from '../src/veilreach-expansion/frontier-recipes.mjs';

test('Frontier material proposals compose through the existing Artifice recipe reducer',t=>{
  assert.deepEqual(Object.keys(frontierMaterialBindings),[
    ...frontierFlora.map(row=>row.harvest.resource),...frontierWildlife.map(row=>row.resource),...frontierMinerals.map(row=>row.id)
  ]);
  const recipeIds=new Set(frontierRecipes.map(recipe=>recipe.id));
  assert.equal(recipeIds.size,13);
  const products=frontierRecipes.flatMap(recipe=>recipe.outputs.map(line=>line.itemId));
  assert.equal(new Set(products).size,13);
  const requested=Object.values(frontierMaterialBindings);
  const allIds=[...known,...requested,...products];
  assert.equal(new Set(allIds).size,allIds.length);
  const visibleInputs=new Set([...known,...requested]);
  let relationships=0;
  for(const [index,recipe] of frontierRecipes.entries()){
    assert.ok(recipe.ingredients.every(line=>visibleInputs.has(line.itemId)));
    const stock=Object.fromEntries(recipe.ingredients.map(line=>[line.itemId,line.quantity]));
    assert.equal(Object.keys(stock).length,recipe.ingredients.length);
    const capacity=Object.fromEntries([...recipe.ingredients,...recipe.outputs].map(line=>[line.itemId,20]));
    const before={revision:0,stock,capacity,applied:[]};
    const req={authority:'isolated-preview',expectedRevision:0,transactionId:'frontier-craft-'+index,
      recipeId:recipe.id,stationRef:recipe.stationRef,elapsedTicks:recipe.durationTicks};
    const ok=craftPreview(before,req,frontierRecipes,allIds);
    assert.ok(ok.ok,recipe.id);
    const output=recipe.outputs[0];
    assert.equal(ok.state.stock[output.itemId],output.quantity);
    assert.ok(recipe.ingredients.every(line=>ok.state.stock[line.itemId]===0));
    assert.equal(craftPreview(ok.state,{...req,expectedRevision:1},frontierRecipes,allIds).ok,false);
    const missing={...before,stock:{...stock,[recipe.ingredients[0].itemId]:0}};
    assert.equal(craftPreview(missing,req,frontierRecipes,allIds).reason,'insufficient-input');
    const full={...before,stock:{...stock,[output.itemId]:20}};
    assert.equal(craftPreview(full,req,frontierRecipes,allIds).reason,'insufficient-capacity');
    visibleInputs.add(output.itemId);
    relationships+=recipe.ingredients.length;
  }
  assert.ok(requested.every(id=>frontierRecipes.some(recipe=>recipe.ingredients.some(input=>input.itemId===id))));
  t.diagnostic('Ingredient-to-recipe relationships '+relationships);
});
