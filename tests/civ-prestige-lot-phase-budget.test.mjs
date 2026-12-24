import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPrestigeLotBudget,createFrontageTrancheBudget,LOT_DEADLINE_MS,PRESTIGE_SEARCH_MS} from '../tools/civilization/prestige-lot-budget.mjs';
test('a queued scored lot gets its own check clock, not another lot’s elapsed time',()=>{
 let now=0;const budget=createPrestigeLotBudget(()=>now);
 assert.equal(budget.expired('1,2','rank'),false);
 now+=LOT_DEADLINE_MS+1;
 assert.equal(budget.expired('1,2'),false);
 now+=LOT_DEADLINE_MS;
 assert.equal(budget.expired('1,2'),true);
 assert.deepEqual([...budget.timedOut],['1,2']);
 assert.equal(budget.expired('2,3'),false);
});
test('a shallow check and its hill attempt share the same deadline; ranking has its own deadline',()=>{
 let now=0;const budget=createPrestigeLotBudget(()=>now);
 assert.equal(budget.expired('1,2','rank'),false);
 now=LOT_DEADLINE_MS;
 assert.equal(budget.expired('1,2','rank'),true);
 assert.equal(budget.expired('1,2'),false);
 now+=LOT_DEADLINE_MS;
 assert.equal(budget.expired('1,2'),true);
 now=PRESTIGE_SEARCH_MS;
 assert.equal(budget.overallExpired(),true);
});

test('first small tranche goes to real checks without target50 or a perfect natural pose; resume only when rejected',()=>{
 let now=0;const overall=createPrestigeLotBudget(()=>now,90000),policy=createFrontageTrancheBudget(overall,()=>now);
 assert(!policy.ready(0));assert(!policy.ready(3));assert(policy.ready(4));
 const hints=[{claimed:true},{water:true},{road:false},{valid:true}];
 // Timing policy does not grant any result; authoritative checks retain their own decisions.
 const rejected=hints.map(h=>!h.claimed&&!h.water&&h.road!==false&&h.valid===true);
 assert.deepEqual(rejected,[false,false,false,true]);
 policy.resume();now=7999;assert(!policy.ready(1));now=8000;assert(policy.ready(1));assert(!policy.ready(0));
});
test('sparse search cedes time and partial untouched poses remain possible; reserve does not extend hard90',()=>{
 let now=41705;const overall=createPrestigeLotBudget(()=>now,90000),p=createFrontageTrancheBudget(overall,()=>now);
 now=49704;assert(!p.sparseExpired());now=49705;assert(p.sparseExpired());assert(p.ready(1));
 p.resume();now=65000;assert(!p.ready(0));
 now=65900;assert(p.ready(1));assert.equal(overall.remainingMs(),24100);
 now=90000;assert(overall.overallExpired());assert.equal(overall.remainingMs(),0);
});
test('legacy ranked scout center is preserved, conflicting center is refused',async()=>{
 const {normalizePrestigeRequestBounds}=await import('../tools/civilization/prestige-lot-budget.mjs');
 assert.deepEqual(normalizePrestigeRequestBounds({bounds:{radius:48},searchCenter:[1005,2670]}),{radius:48,searchCenter:[1005,2670]});
 assert.deepEqual(normalizePrestigeRequestBounds({bounds:{radius:48,searchCenter:[1005,2670]}}),{radius:48,searchCenter:[1005,2670]});
 assert.throws(()=>normalizePrestigeRequestBounds({bounds:{searchCenter:[0,0]},searchCenter:[1005,2670]}),/conflicting/);
 assert.throws(()=>normalizePrestigeRequestBounds({bounds:{},searchCenter:[0,0,0]}),/invalid/);
});