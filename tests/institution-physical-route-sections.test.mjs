import test from 'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
import{inspectOriginalGroundedInstitutionCourse}from '../src/civilization/original-library-course.mjs';
const version='1dbb51b764673db5289ea8dfe06bc209a7fa0666bdab8db808c5ee31ba08726c';
const bytes=readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-23/forest-small-civic-catalog-335/artifacts/'+version,import.meta.url));
assert.equal(createHash('sha256').update(bytes).digest('hex'),version);
const original=JSON.parse(bytes);
function fixture(y,blocked=false){
 const origin=[7399,y,4970],plot={origin,canonicalId:original.id,sourceVersion:version,turns:0},world={base:{generationProfile:{generator:'mythwrought-world-ascension-v120'}},get(x,at,z){
  const u=x-origin[0],v=at-y,w=z-origin[2];
  if(v===0&&original.navigation.some(q=>q.at[0]===u&&q.at[2]===w))return 3;
  if(blocked&&v===2)return 3;
  return 0;
 }};return inspectOriginalGroundedInstitutionCourse(world,original,plot,'administration','meeting');
}
test('shared stock clerk reader preserves lower route and traverses real upper section boundary',()=>{const low=fixture(17),high=fixture(18);assert(low&&high);assert(low.route.length>1);assert.deepEqual(high.route,low.route.map(([x,y,z])=>[x,y+1,z]));});
test('actual upper collision still rejects; no missing bounds are authorized',()=>{assert.equal(fixture(18,true),null);assert.equal(fixture(258),null);});
