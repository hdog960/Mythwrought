import { CLOVERCASK } from '../src/civilization/clovercask-publican-station.mjs';
import { createObservationCatalog } from '../src/navigation00/navigation-observation-catalog.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { review } from '../assets/civilization/negative88-temperate/review.mjs';
import { authenticClovercaskCity } from '../src/civilization/temperate-city-institutions.mjs';
import { villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../src/civilization/placement-stage.mjs';

const placementRef = villagePlacementReceiptReference(review.scope, review.placementSha256);
const roadRef = villagePlacementReceiptReference(review.scope, review.pavedStageSha256, 'road');
const roadRoute = villagePlacementReceiptRoute(roadRef);
const original = { scope: review.scope, placementSha256: review.placementSha256,
  pavedStageSha256: review.pavedStageSha256,
  placement: {revision:1, claim:review.scope.site, request:{source:'civ:placement', evidence:placementRef}},
  paving: {revision:2, claim:roadRoute.claim, request:{source:roadRoute.source, evidence:roadRef}, outcome:roadRef} };

test('normal Clovercask dispatch accepts the exact reviewed City pair', () => {
  assert.equal(authenticClovercaskCity(original), true);
});
test('dispatch rejects another region, seed, generator, receipt revision or paving source', () => {
  for (const scope of [{site:'civ:surface-v1:-88:3:2'}, {seed:88}, {generator:'other'}])
    assert.equal(authenticClovercaskCity({...original, scope:{...review.scope,...scope}}), false);
  for (const change of [{pavedStageSha256:'0'.repeat(64)}, {placementSha256:'0'.repeat(64)}, {paving:null},
    {paving:{...original.paving, revision:1}}, {paving:{...original.paving,outcome:'other'}}, {paving:{...original.paving,claim:'other'}},
    {placement:{...original.placement, request:{evidence:'other'}}}])
    assert.equal(authenticClovercaskCity({...original,...change}), false);
});

test('staffed service is accepted by the normal navigation catalog, unlike a colon-delimited receipt id', () => {
  const discovery = {seen:new Set(), has:(x,z)=>x===2374.5 && z===1023.5};
  const catalog = createObservationCatalog({seed:-88, discovery});
  const landmark = {id:CLOVERCASK.visitId, label:CLOVERCASK.title,kind:'institution',x:2374.5,y:10,z:1023.5};
  assert.equal(catalog.observeLandmark({...landmark,id:'civ:surface-v1:-88:3:1:clovercask'}, {witnessed:true}), false);
  assert.equal(catalog.observeLandmark(landmark, {witnessed:true}), true);
  assert.deepEqual(catalog.visible(), [landmark]);
});
