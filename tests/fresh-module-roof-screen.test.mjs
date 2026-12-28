import test from 'node:test';
import assert from 'node:assert/strict';
import {freshModuleRoofScreen} from '../tools/civilization/fresh-module-roof-screen.mjs';
import {UPPER_STAGE_BYTES} from '../src/world-height-budget.mjs';
const world={seed:27611,base:{generationProfile:{generator:'mythwrought-world-ascension-v120'}},manual14Layer:{size:()=>0,allowCompactPack1:true}};
const pose={origin:[0,8,0],turns:0};
function fixture(){
  const rows=[];
  for(let i=0;i<334;i++)rows.push({at:[i%16,Math.floor(i/256)+1,Math.floor(i%256/16)],asset:'pack2:013'});
  for(let i=0;i<155;i++)rows.push({at:[i%16,0,Math.floor(i/16)],asset:'pack1:002'});
  for(let i=0;i<96;i++)rows.push({at:[i%16,6,Math.floor(i/16)],asset:'pack3:025'});
  return rows;
}
test('exact mixed ordinary source can reject only provably over-budget stock backing',()=>{
  const rows=fixture(),screen=freshModuleRoofScreen(world,rows,{exactMixedSource:true}),r=screen(pose);
  assert.equal(r.cap,UPPER_STAGE_BYTES);assert.equal(r.sectionKey,'0,0');assert(r.physicalBytes>r.cap&&r.fittingBytes>0&&r.roofBytes>0);
  assert.equal(r.minimumBytes,r.physicalBytes+r.fittingBytes+r.roofBytes);assert.equal(screen({...pose,turns:1}),undefined);
  assert.equal(freshModuleRoofScreen(world,rows)(pose),undefined);
  assert.equal(freshModuleRoofScreen(world,rows,{exactMixedSource:true})({...pose,origin:[8,8,8]}),undefined);
});
test('retained source or unverified generator never gets the fresh rejection screen',()=>{
  const rows=fixture(),o={exactMixedSource:true};
  assert.equal(freshModuleRoofScreen({...world,manual14Layer:{size:()=>1,allowCompactPack1:true}},rows,o),undefined);
  assert.equal(freshModuleRoofScreen({...world,pack3Runtime:{size:()=>1}},rows,o),undefined);
  assert.equal(freshModuleRoofScreen({...world,base:{generationProfile:{generator:'other'}}},rows,o),undefined);
});
test('possible mixed Pack4 indexed fitting policy stays with native mounted validation',()=>{
  const rows=fixture();rows.push({at:[15,0,15],asset:'pack4:057'});
  assert.equal(freshModuleRoofScreen(world,rows,{exactMixedSource:true})(pose),undefined);
});