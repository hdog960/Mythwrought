import test from'node:test';import assert from'node:assert/strict';import{merchantGradeCourseCountMatches as matches}from'../tools/civilization/merchant-grade-course-count.mjs';
const single=[{at:[18,2,0],facing:'north'}],paired=[...single,{at:[19,2,0],facing:'north'}],a=[[18,1,-1],[18,1,-2],[18,1,-3]],b=[[19,1,-1],[19,1,-2],[19,1,-3]];
test('stock one north entrance takes exactly one grade route; no phantom paired gate',()=>{assert(matches(single,[a]));assert(!matches(single,[a,b]));assert(!matches(single,[]));});
test('two authentic leaves retain exactly two courses',()=>{assert(matches(paired,[a,b]));assert(!matches(paired,[a]));assert(!matches(paired,[a,b,a]));});
test('invalid and duplicate authored entrance descriptors refuse',()=>{for(const e of [[],[...paired,single[0]],[single[0],single[0]],[{at:[18,2,0],facing:'unknown'}],[{at:[18,2.5,0],facing:'north'}]])assert(!matches(e,[a]));});
