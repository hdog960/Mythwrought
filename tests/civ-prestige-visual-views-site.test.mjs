// Camera proof on an independent committed source/site (Mountain large watchtower, same Town seed1518278573 [0,-4]).
// Offline replay of stock selection only: no browser frame, no image, no qualification of any building.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';
import {inspectSavedVillageStage} from '../tools/civilization/village-plot-replay.mjs';
import {planSourceRelativeViews,predictStockView,sourceOwnerKeys} from './helpers/civ-prestige-visual-views.mjs';

const dir=new URL('../docs/developer-checkpoints/evidence/2026-12-25/mountain-large-watchtower-job-ready/',import.meta.url);
const assets=new URL('../assets/civilization/',import.meta.url);

test('offline stock replay matches both actual recorded frames, and planned views cover every owner', async () => {
 const [report,pair]=await Promise.all(['report.json','pair.json'].map(async f=>JSON.parse(await readFile(new URL(f,dir)))));
 const {stage}=openVillagePlacementStage(pair.paving,villagePlacementStageScope(pair.paving)),plot=stage.plots[0];
 const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async url=>new Response(await readFile(new URL(new URL(url).pathname.slice(1),assets)))});
 const bp=await stock.catalog.loadBlueprint(plot.canonicalId,{settlement:'town',version:plot.sourceVersion});
 assert.equal(plot.turns,0);
 const [px,py,pz]=plot.origin,rows=bp.modules.flatMap(m=>m.cells.map(([x,y,z])=>({at:[px+x,py+y,pz+z]}))),target=[px+13.5,py+12,pz+13.5];
 assert.deepEqual(sourceOwnerKeys(rows),[...report.facadeWitness.expected].sort());
 await inspectSavedVillageStage(pair.paving,world=>{
  for(const {seat,witness} of report.cameraAttempts){
   const p=predictStockView(world,rows,{seat,target});
   assert.deepEqual(p.visible,[...witness.expected,...witness.ineligible].sort(),'visible '+seat);
   assert.deepEqual(p.ineligible,witness.ineligible,'ineligible '+seat);
  }
  const plan=planSourceRelativeViews(world,rows);
  assert.deepEqual(plan.uncovered,[]);
  assert.ok(plan.views.length>=1&&plan.views.length<=6);
  assert.ok(plan.views.every(v=>v.ineligible.length===0));
  // The actually refused seat is never planned with its refused target.
  assert.ok(!plan.views.some(v=>v.seat.join()===report.cameraAttempts[0].seat.join()&&v.target.join()===target.join()));
  console.log(JSON.stringify({views:plan.views.map(v=>({label:v.label,visible:v.visible.length})),candidates:plan.candidates}));
 },{allowCompactPack1:true});
});
