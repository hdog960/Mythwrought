import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {sealRenderFailure,matchesRenderFailure} from '../tools/civilization/render-failure-evidence.mjs';
import {UPPER_SECTION_BYTES,UPPER_STAGE_BYTES,UpperTerrainBudgetExceeded,validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
const closure='1'.repeat(64),expected={scope:{site:'civ:surface-v1:7:0:0',seed:7,generator:'test'},original:{canonicalId:'source',sourceVersion:'2'.repeat(64)},pose:{origin:[1,8,2],turns:0},beforeSha256:'3'.repeat(64),planSha256:'4'.repeat(64),hostInputsSha256:'5'.repeat(64)};
const raw={...expected,phase:'indexed-staging',sectionKey:'sky:0,0,0',bytes:UPPER_STAGE_BYTES+1,cap:UPPER_STAGE_BYTES};
test('exact prior refusal reusable only if closure, source, owner and entire rederived plan match',()=>{
  const w=sealRenderFailure(raw,closure);assert(w);assert.equal(w.catalogAuthority,false);assert.equal(matchesRenderFailure(w,expected,closure),true);
  for(const [k,v] of Object.entries({scope:{...expected.scope,seed:8},original:{...expected.original,sourceVersion:'a'.repeat(64)},pose:{origin:[2,8,2],turns:0},beforeSha256:'a'.repeat(64),planSha256:'a'.repeat(64),hostInputsSha256:'a'.repeat(64)}))
    assert.equal(matchesRenderFailure(w,{...expected,[k]:v},closure),false,k);
  assert.equal(matchesRenderFailure(w,expected,'a'.repeat(64)),false);assert.equal(sealRenderFailure(raw,null),null);assert.equal(sealRenderFailure({...raw,bytes:raw.cap},closure),null);
});
test('actual resident check emits true unchanged cap and actual allocated byte count',()=>{
  const vertices=new Float32Array((Math.floor(UPPER_SECTION_BYTES/36)+1)*9);
  assert.throws(()=>validateUpperSectionGeometry(vertices,new Float32Array()),e=>e instanceof UpperTerrainBudgetExceeded&&e.renderBudget.phase==='section-resident'&&e.renderBudget.bytes===vertices.byteLength&&e.renderBudget.cap===UPPER_SECTION_BYTES);
});
test('actual staging check unchanged acceptance and measured rejection fields',()=>{
  const src=readFileSync(new URL('../src/terrain-mesh-composition.mjs',import.meta.url),'utf8');
  const fn=src.match(/function requireUpperStaging\(bytes\)\s*\{[\s\S]*?\n\}/)[0];
  const check=runInNewContext(fn+';requireUpperStaging',{UPPER_STAGE_BYTES,UpperTerrainBudgetExceeded});
  assert.doesNotThrow(()=>check(UPPER_STAGE_BYTES));assert.throws(()=>check(UPPER_STAGE_BYTES+1),e=>e instanceof UpperTerrainBudgetExceeded&&e.renderBudget.phase==='indexed-staging'&&e.renderBudget.bytes===UPPER_STAGE_BYTES+1&&e.renderBudget.cap===UPPER_STAGE_BYTES);
});
