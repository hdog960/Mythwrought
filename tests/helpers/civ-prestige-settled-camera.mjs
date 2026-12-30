// Offline developer-only stock camera preflight. No physical change, evidence, or approval.
import assert from'node:assert/strict';
import {MAX_VIEWS,predictStockView,sourceOwnerKeys} from './civ-prestige-visual-views.mjs';

// Grounded stock teleport starts at y+.01; ordinary physics settles on either side of a height boundary.
// Probe the observed envelope plus both sides of y exactly; the offset is relative to stock's +.01.
export const SETTLED_FOOT_OFFSETS=Object.freeze([-.04,-.011,-.01,-.009,0,.02]);
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),keyed=x=>Array.isArray(x)&&x.every(k=>typeof k==='string')&&new Set(x).size===x.length;
function validatePrediction(p){
 assert(p&&vector(p.seat)&&vector(p.target)&&keyed(p.visible)&&keyed(p.ineligible),'Exact stock view prediction required');
 assert(p.ineligible.every(k=>p.visible.includes(k)),'Ineligible must be visible');
}
/** Pure reduction of exactly six stock forecasts, useful for repeatable numeric fixture tests. */
export function assessSettledStockPredictions(nominal,probes){
 validatePrediction(nominal);assert(Array.isArray(probes)&&probes.length===SETTLED_FOOT_OFFSETS.length,'Bounded settled feet samples required');
 for(const [i,p]of probes.entries()){assert.equal(p.offset,SETTLED_FOOT_OFFSETS[i]);validatePrediction(p.prediction);assert.deepEqual(p.prediction.target,nominal.target);assert.deepEqual(p.prediction.seat,[nominal.seat[0],nominal.seat[1]+p.offset,nominal.seat[2]]);}
 const failures=probes.filter(p=>!p.prediction.visible.length||p.prediction.ineligible.length).map(p=>({offset:p.offset,ineligible:p.prediction.ineligible,visible:p.prediction.visible.length}));
 const stable=nominal.visible.filter(k=>probes.every(p=>p.prediction.visible.includes(k)&&!p.prediction.ineligible.includes(k))&&!nominal.ineligible.includes(k));
 const ready=nominal.visible.length>0&&!nominal.ineligible.length&&!failures.length&&stable.length>0;
 return {authority:false,predictionOnly:true,ready,reason:ready?'settled-stock-selection-stable':'settled-stock-selection-refused',stable,failures,nominalIneligible:nominal.ineligible};
}
/** Forecast a legal integer stock seat across the bounded physics settling envelope. No runtime mutation. */
export function predictSettledStockView(world,rows,{seat,target,aspect=16/9}){
 assert(vector(seat)&&seat.every(Number.isSafeInteger)&&vector(target)&&Number.isFinite(aspect)&&aspect>0,'Exact stock camera seat required');
 const nominal=predictStockView(world,rows,{seat,target,aspect}),probes=SETTLED_FOOT_OFFSETS.map(offset=>({offset,prediction:predictStockView(world,rows,{seat:[seat[0],seat[1]+offset,seat[2]],target,aspect})}));
 return {seat,target,aspect,nominal,probes,...assessSettledStockPredictions(nominal,probes)};
}
/** Recheck only bounded shortlisted seats before native/owner handoff; never replace actual strict capture. */
export function screenSettledStockCameraPlan(world,rows,views,{aspect=16/9}={}){
 assert(Array.isArray(views)&&views.length>0&&views.length<=MAX_VIEWS,'Bounded shortlisted views required');
 const labels=new Set(),owners=sourceOwnerKeys(rows),covered=new Set(),results=[];
 for(const v of views){assert(typeof v.label==='string'&&v.label.length&&!labels.has(v.label),'Unique exact camera labels required');labels.add(v.label);const checked=predictSettledStockView(world,rows,{seat:v.seat,target:v.target,aspect});results.push({label:v.label,...checked});if(checked.ready)for(const k of checked.stable)covered.add(k);}
 const uncovered=owners.filter(k=>!covered.has(k));return {authority:false,predictionOnly:true,requiresActualStrictWitness:true,ready:results.every(v=>v.ready)&&!uncovered.length,owners,covered:[...covered].sort(),uncovered,results};
}