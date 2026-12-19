import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoadArchiveAuthenticationMemo} from '../tools/civilization/road-archive-authentication-memo.mjs';
const world={base:{get(){},generationProfile:{generator:'v120'}},save(){}, get(){}, getPack2State(){}};
const input={world,placement:'exact placement bytes',paving:'exact paving bytes',expectedPlacementSha256:'a',
  expectedPavingSha256:'b',scope:{site:'s',seed:1,generator:'v120'},site:{id:'s',biome:'desert',classification:'village',center:[1,2,3]}};
test('authenticated binding reuses only exact bytes and stage/site identity',{
},()=>{
  let cold=0, isCurrent=true;
  const memo=createRoadArchiveAuthenticationMemo();
  const input2={...input,site:{...input.site,center:[1,2,3]}};
  const authenticate=()=>{cold++;return {ok:true, value:'stock'};};
  assert.equal(memo.observe(input,()=>isCurrent,authenticate).reused,false);
  assert.equal(memo.observe(input2,()=>isCurrent,authenticate).reused,true);
  for(const bad of [
    {...input,paving:'changed'}, {...input,expectedPavingSha256:'other'}, {...input,placement:'foreign'},
    {...input,scope:{...input.scope,seed:2}}, {...input,site:{...input.site,center:[1,9,3]}},
    {...input,site:{...input.site,biome:'snow'}}, {...input,site:{...input.site,classification:'town'}},
    {...input,world:{...world}},
  ])assert.equal(memo.observe(bad,()=>true,authenticate).state,'foreign-archive-authentication-context');
  assert.equal(cold,1);
  assert.equal(memo.observe(input,()=>false,authenticate).state,'stale-world');
  isCurrent=false;
  assert.equal(memo.observe(input,()=>true,authenticate).state,'stale-world');
  isCurrent=true;
  assert.equal(memo.observe(input,()=>true,authenticate).state,'stale-world');
});
test('a cold owner refusal is never cached, and changed live reader refuses even with unchanged external revision',()=>{
  const memo=createRoadArchiveAuthenticationMemo();
  const local={...input,world:{...world}};
  const nativeRefusal={ok:false,state:'unverified-live-road-owner'};
  assert.deepEqual(memo.observe(local,()=>true,()=>nativeRefusal),nativeRefusal);
  assert.equal(memo.observe(local,()=>true,()=>({ok:true,value:'verified'})).reused,false);
  local.world.getPack2State=()=>null;
  assert.equal(memo.observe(local,()=>true,()=>assert.fail()).state,'stale-world');
});
