import test from 'node:test';
import assert from 'node:assert/strict';
import {harvestPanelState as p} from '../src/age-of-harvest/action-panel.mjs';
test('panel stages expose only the appropriate host action, pending never claims success',()=>{
 for(const kind of ['fishing','foraging','excavation','woodcutting','mining']){
  for(const stage of ['submitted','unknown']){const v=p({kind,stage});assert.equal(v.action,null);assert.equal(v.cancel,false);}
  const a=p({kind,stage:kind==='fishing'?'cast':'working'});assert.equal(a.action,null);assert.equal(a.cancel,true);
  const b=p({kind,stage:kind==='fishing'?'bite':'ready'});assert.equal(b.action,kind==='fishing'?'reel':'finish');assert.equal(b.cancel,true);
 }
 assert.equal(p(null).action,null);assert.equal(p({kind:'toString',stage:'ready'}).action,null);
});
