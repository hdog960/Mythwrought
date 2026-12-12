import assert from 'node:assert/strict';
import test from 'node:test';
import {craftPreview,known} from '../src/age-of-artifice/cp/craft.mjs';
import {frontierMaterialBindings,frontierRecipes} from '../src/veilreach-expansion/frontier-recipes.mjs';
import {archipelagoMaterialBindings,archipelagoRecipes} from '../src/veilreach-expansion/frontier-archipelago-recipes.mjs';
import {frontierFieldBindings,frontierFieldRecipes} from '../src/veilreach-expansion/frontier-field-recipes.mjs';

test('field tools have distinct recipes, use all three rare material classes and begin without a circular vial dependency',()=>{
  const field=Object.values(frontierFieldBindings),items=new Set(field);
  assert.equal(items.size,21);
  assert.equal(frontierFieldRecipes.length,16);
  const originals=[...frontierRecipes,...archipelagoRecipes];
  const recipes=[...originals,...frontierFieldRecipes];
  const available=new Set([...known,...Object.values(frontierMaterialBindings),
    ...Object.values(archipelagoMaterialBindings),...field,...originals.flatMap(row=>row.outputs.map(output=>output.itemId))]);
  const registered=[...available,...frontierFieldRecipes.flatMap(row=>row.outputs.map(output=>output.itemId))];
  assert.equal(registered.length,new Set(registered).size);
  assert.equal(frontierFieldRecipes[0].outputs[0].itemId,'artifice:tool:frontier-field-vial');
  assert.ok(frontierFieldRecipes[0].ingredients.every(row=>known.includes(row.itemId)));
  for(const [index,recipe] of frontierFieldRecipes.entries()){
    assert.ok(recipe.ingredients.every(row=>available.has(row.itemId)),recipe.id);
    const stock=Object.fromEntries(recipe.ingredients.map(row=>[row.itemId,row.quantity]));
    const capacity=Object.fromEntries([...recipe.ingredients,...recipe.outputs].map(row=>[row.itemId,12]));
    const request={authority:'isolated-preview',expectedRevision:0,transactionId:'frontier-field-'+index,
      recipeId:recipe.id,stationRef:recipe.stationRef,elapsedTicks:recipe.durationTicks};
    const saved={revision:0,stock,capacity,applied:[]},result=craftPreview(saved,request,recipes,registered);
    assert.ok(result.ok,recipe.id);
    const id=recipe.outputs[0].itemId;
    assert.equal(result.state.stock[id],recipe.outputs[0].quantity);
    for(const input of recipe.ingredients){
      assert.equal(result.state.stock[input.itemId],0);
      items.delete(input.itemId);
    }
    assert.equal(craftPreview(result.state,{...request,expectedRevision:1},recipes,registered).ok,false);
    available.add(id);
  }
  assert.equal(items.size,0,[...items].join(', '));
});
