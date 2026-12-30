// Developer-only settled camera forecast for stock shop complete-union coverage.
// Every planned eligible cohort must remain eligible and visible across all stock foot offsets.
// Actual healthy, aimed, fresh, fully drawn witnesses and final complete union remain mandatory.
import assert from'node:assert/strict';
import {predictSettledStockView,assessSettledStockPredictions} from './civ-prestige-settled-camera.mjs';
import {sourceOwnerKeys,MAX_VIEWS} from './civ-prestige-visual-views.mjs';
export function assessSettledCompleteUnionView(view,forecast){
 const checked=assessSettledStockPredictions(forecast.nominal,forecast.probes);
 assert.deepEqual(view.seat,forecast.nominal.seat);assert.deepEqual(view.target,forecast.nominal.target);
 const nominal=forecast.nominal.visible.filter(k=>!forecast.nominal.ineligible.includes(k));
 assert.deepEqual(view.countable,nominal,'Planned owner cohort differs from exact stock nominal');
 const missing=view.countable.filter(k=>!checked.stable.includes(k));
 return {ready:nominal.length>0&&!missing.length,planned:nominal,missing};
}
export function screenSettledCompleteUnionCameraPlan(world,rows,views,{aspect}){
 assert(views.length>=2&&views.length<=MAX_VIEWS);const owners=sourceOwnerKeys(rows),covered=new Set(),labels=new Set(),results=[];
 for(const v of views){assert(v.countable?.length>0&&v.countable.every(k=>owners.includes(k))&&!labels.has(v.label));labels.add(v.label);const forecast=predictSettledStockView(world,rows,{seat:v.seat,target:v.target,aspect}),r=assessSettledCompleteUnionView(v,forecast);results.push({label:v.label,...r,forecast});if(r.ready)for(const k of r.planned)covered.add(k);}
 const uncovered=owners.filter(k=>!covered.has(k));return{authority:false,predictionOnly:true,stockCompleteUnion:true,requiresActualStrictWitness:true,ready:results.every(x=>x.ready)&&!uncovered.length,owners,covered:[...covered].sort(),uncovered,results};
}
