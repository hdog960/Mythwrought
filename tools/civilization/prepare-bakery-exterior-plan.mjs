// Prepare the exact exterior owner-union camera plan before any installed browser is launched.
// Source/placement seals and every renderer owner remain mandatory; this never grants admission.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {planSourceRelativeViews,sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function validateExteriorPlan(plan,plot,source,rows){
  assert.deepEqual(plan.owners,sourceOwnerKeys(rows));assert.equal(plan.uncovered.length,0);assert(plan.views.length>0&&plan.views.length<=6);const [x,,z]=plot.origin,{x:width,z:depth}=source.extents;for(const v of plan.views){const [a,,b]=v.seat;assert(a<x||a>=x+width||b<z||b>=z+depth,'Exterior camera inside original occupied envelope');}
  const included=new Set(plan.views.flatMap(v=>v.countable));assert(plan.owners.every(k=>included.has(k)),'Exterior plan misses a renderer owner');return plan;
}
export async function prepareBakeryExteriorPlan(sourceBytes,pairBytes,{sourceVersion,pairSha256}){
  assert.equal(sha(sourceBytes),sourceVersion);assert.equal(sha(pairBytes),pairSha256);const source=JSON.parse(sourceBytes),pair=JSON.parse(pairBytes),scope=villagePlacementStageScope(pair.paving);assert(source.id.split(':')[1]==='bakery');assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));const {stage}=openVillagePlacementStage(pair.paving,scope);assert.equal(stage.plots.length,1);const plot=stage.plots[0];assert.equal(plot.canonicalId,source.id);assert.equal(plot.sourceVersion,sourceVersion);assert.equal(plot.turns,0);const [x,y,z]=plot.origin,rows=source.voxels.map(v=>({at:[x+v.x,y+v.y,z+v.z]}));const plan=await inspectSavedVillageStage(pair.paving,w=>planSourceRelativeViews(w,rows,{aspect:596/459,distances:[0,2,4,8,12,18,26],maxCountablePerView:sourceOwnerKeys(rows).length>12?10:Infinity,requireSourceSight:true,band:[-10,22],coverageMode:'complete-union',seatFilter:([a,,b])=>a<x||a>=x+source.extents.x||b<z||b>=z+source.extents.z}),{allowCompactPack1:true});return {...validateExteriorPlan(plan,plot,source,rows),sourceVersion,pairSha256};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const [source,pair,sv,pin,out]=process.argv.slice(2);assert(out,'SOURCE PAIR SOURCE_SHA256 PAIR_SHA256 OUTPUT');const start=performance.now(),plan=await prepareBakeryExteriorPlan(readFileSync(source),readFileSync(pair),{sourceVersion:sv,pairSha256:pin});writeFileSync(out,JSON.stringify(plan,null,2),{flag:'wx'});console.log(JSON.stringify({elapsedMs:Math.round(performance.now()-start),owners:plan.owners.length,views:plan.views.length,uncovered:plan.uncovered}));}






