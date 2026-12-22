import test from 'node:test';
import assert from 'node:assert/strict';
import { compareCandidateSites, openCandidateSite } from '../tools/civilization/candidate-site-compatibility.mjs';
const site=(o={})=>({scope:{seed:7,generator:'exact',site:'site'},plot:{canonicalId:'source'},voxels:[[0,0,0]],edits:[],road:[],route:[[2,0,0]],routeEvidence:'recorded-route',...o});
test('exact occupied voxel / terrain collision refuses historic reuse',()=>{
  let r=compareCandidateSites(site(),site());assert.equal(r.status,'exact-contact-refuse-historical-reuse');assert.equal(r.checks['voxels-voxels'].xyz,1);
  r=compareCandidateSites(site(),site({voxels:[[8,0,0]],edits:[[0,0,0]]}));assert.equal(r.status,'exact-contact-refuse-historical-reuse');
});
test('a common column at different elevations is review, not exact collision',()=>{
  const r=compareCandidateSites(site(),site({voxels:[[0,8,0]],route:[[8,0,0]]}));assert.equal(r.status,'column-contact-review');assert.equal(r.checks['voxels-voxels'].xyz,0);assert.equal(r.checks['voxels-voxels'].columns,1);
});
test('shared road or terrain edit requires review rather than fabricated occupancy conflict',()=>{
  const r=compareCandidateSites(site({road:[[6,0,0]],edits:[[7,0,0]]}),site({voxels:[[9,0,0]],route:[[8,0,0]],road:[[6,0,0]],edits:[[7,0,0]]}));assert.equal(r.status,'column-contact-review');
});
test('disjoint from actual captured coordinates is explicitly not qualification; missing route remains incomplete',()=>{
  const b=site({voxels:[[9,0,0]],route:[[8,0,0]]});assert.equal(compareCandidateSites(site(),b).status,'observed-geometry-disjoint');
  assert.equal(compareCandidateSites(site(),{...b,route:[],routeEvidence:'missing'}).status,'observed-geometry-disjoint-route-incomplete');
});
test('wrong generator refuses and independent seeds are separate worlds',()=>{
  const b=site({scope:{seed:8,generator:'exact',site:'other'}});assert.equal(compareCandidateSites(site(),b).status,'different-seeds');
  assert.throws(()=>compareCandidateSites(site(),{...b,scope:{...b.scope,generator:'other'}}),/Generator differs/);
});
test('artifact pin is required before any stage reading or source lookup',async()=>{
  await assert.rejects(openCandidateSite({pairPath:new URL(import.meta.url),pairSha256:'0'.repeat(64),canonicalId:'fake'},{}),/Artifact bytes differ/);
});
