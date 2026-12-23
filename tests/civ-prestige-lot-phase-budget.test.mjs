import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPrestigeLotBudget,LOT_DEADLINE_MS,PRESTIGE_SEARCH_MS} from '../tools/civilization/prestige-lot-budget.mjs';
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
