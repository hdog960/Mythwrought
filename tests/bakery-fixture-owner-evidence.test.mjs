import test from 'node:test';
import assert from 'node:assert/strict';
import {bakeryFixtureExpectedAt} from '../tools/civilization/village-bakery-construction.mjs';
import {villageBakeries} from '../src/civilization/original-village-bakeries.mjs';
const at=[-1261,15,-1124],crate={asset:'pack4:057',numericId:170,orientation:0,at:[5,2,17]};
test('mixed Manual14 fixture preserves symbolic/numeric/orientation without a fabricated anchor',()=>{
  assert.deepEqual(bakeryFixtureExpectedAt(crate,at),{asset:'pack4:057',numericId:170,orientation:0,at});
  for(const bad of [{...crate,asset:'pack4:056',at},{...crate,numericId:171,at},{...crate,orientation:1,at},{...crate,at,anchor:at},{numericId:170,orientation:0,at}])
    assert.throws(()=>assert.deepEqual(bad,bakeryFixtureExpectedAt(crate,at)));
});
test('Pack5 still requires exact real anchor and variant; legacy numeric fixtures keep existing shape',()=>{
  const f={asset:'pack5:086',variant:'ledger-service',orientation:0,at:[1,2,3]};
  assert.deepEqual(bakeryFixtureExpectedAt(f,at),{...f,at,anchor:at});
  assert.throws(()=>assert.deepEqual({...f,at},bakeryFixtureExpectedAt(f,at)));
  const lamp={numericId:165,orientation:0,at:[3,2,4]};
  assert.deepEqual(bakeryFixtureExpectedAt(lamp,at),{...lamp,at});
});
test('both approved mixed bakery rows use exact crate id and every historical fixture retains old evidence shape',()=>{
  for(const row of villageBakeries) for(const f of row.fixtures){
    const got=bakeryFixtureExpectedAt(f,at);
    if(f.asset?.startsWith('pack5:')) assert.deepEqual(got,{...f,at,anchor:at});
    else assert.deepEqual(got,{...f,at});
    if(['bouldercrumb','briarwood'].includes(row.key)&&f.asset?.startsWith('pack4:')) assert.deepEqual([f.asset,f.numericId],['pack4:057',170]);
  }
});
test('unknown or missing numeric manual fixture is refused',()=>{
  assert.throws(()=>bakeryFixtureExpectedAt({asset:'pack4:057',at,orientation:0},at));
  assert.throws(()=>bakeryFixtureExpectedAt({asset:'pack3:007',numericId:170,at,orientation:0},at));
});
