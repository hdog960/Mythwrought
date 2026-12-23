import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {preBrowserDisposition,runPreBrowserCompatibility} from '../tools/civilization/pre-browser-site-compatibility.mjs';
import {compareCandidateSites} from '../tools/civilization/candidate-site-compatibility.mjs';
const scope={seed:7,site:'site',generator:'exact'},plot={canonicalId:'source',sourceVersion:'version'},expected={scope,canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,pairSha256:'1'.repeat(64)};
const site=(o={})=>({scope,plot,voxels:[[0,0,0]],road:[],edits:[],route:[[2,0,0]],routeEvidence:'recorded-route',...o});
test('exact occupied conflict stops before browser; no authority',()=>{
  const got=preBrowserDisposition(compareCandidateSites(site(),site()),expected);assert.equal(got.action,'stop-before-browser');assert.equal(got.catalogAuthority,false);assert.equal(got.placementAuthority,false);
});
test('disjoint, incomplete routes, shared road and wrong site are distinct',()=>{
  const a=site(),b=site({voxels:[[9,0,0]],route:[[8,0,0]]});
  assert.equal(preBrowserDisposition(compareCandidateSites(a,b),expected).action,'continue-diagnostic-only');
  assert.equal(preBrowserDisposition(compareCandidateSites(a,{...b,routeEvidence:'missing'}),expected).action,'review');
  assert.equal(preBrowserDisposition(compareCandidateSites({...a,road:[[5,0,0]]},{...b,road:[[5,0,0]]}),expected).action,'review');
  assert.equal(preBrowserDisposition(compareCandidateSites(a,a),{...expected,scope:{...scope,site:'other'}}).action,'review');
});
test('bad or missing pin cannot even invoke comparison; no false blocker',async()=>{
  let calls=0;const path=new URL(import.meta.url);const audit=()=>{calls++;throw Error('not reached');};
  const got=await runPreBrowserCompatibility({specPath:path,specSha256:'0'.repeat(64),expected},audit);assert.equal(got.action,'review');assert.equal(calls,0);
  const bytes=await readFile(path),correct=createHash('sha256').update(bytes).digest('hex');
  assert.equal((await runPreBrowserCompatibility({specPath:path,specSha256:correct,expected},audit)).action,'review');assert.equal(calls,0);
});
