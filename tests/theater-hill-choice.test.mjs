import assert from 'node:assert/strict';
import test from 'node:test';
import {addTheaterHillChoice,rankTheaterHillChoices} from '../tools/civilization/theater-hill-choice.mjs';
test('nearby shifts, lower pads and rotations remain eligible under a finite hill candidate quota',()=>{
 const choices=[],contract={};
 const add=(origin,turns)=>addTheaterHillChoice(choices,{origin,turns},contract,4);
 add([1,10,1],0);add([1,10,1],0);add([1,10,1],1);add([2,10,1],0);add([1,9,1],0);add([20,10,20],0);
 assert.deepEqual(choices.map(c=>c.pose),[{origin:[1,10,1],turns:0},{origin:[1,10,1],turns:1},{origin:[2,10,1],turns:0},{origin:[1,9,1],turns:0}]);
 assert.ok(choices.every(c=>c.contract===contract));
});
test('a viable distant hill is not crowded out by many adjacent failing poses',()=>{
 const choices=[],contract={};
 for(let x=0;x<8;x++)for(let turns=0;turns<4;turns++)addTheaterHillChoice(choices,{origin:[x,10,0],turns},contract,400);
 addTheaterHillChoice(choices,{origin:[40,4,30],turns:1},contract,400);
 const selected=rankTheaterHillChoices(choices,8);
 assert.equal(selected.length,8);assert.deepEqual(selected[0],choices[0]);
 assert.deepEqual(selected[1].pose.origin,[40,4,30]);
 const tiny=rankTheaterHillChoices(choices.slice(0,4),8);
 assert.deepEqual(new Set(tiny.map(c=>c.pose.turns)),new Set([0,1,2,3]));
});