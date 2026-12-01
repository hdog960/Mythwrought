import assert from 'node:assert/strict';
import {puzzle22,puzzleStart22,puzzleStep22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
const p=puzzle22(2),s=puzzleStart22(2,22);
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
function e(i,v){return {room:p.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:v.revision,marker:p.markers[i].id,position:p.markers[i].position,observedMaterial:p.material,action:'toggle'};}
eq(p.goal,[1,0,1]);eq(puzzleStep22(2,{...s,values:[2,0,0]},e(0,s)),null);
const a=puzzleStep22(2,s,e(0,s));eq(a.values,[1,1,0]);eq(a.complete,false);
const b=puzzleStep22(2,a,e(1,a));eq(b.values,p.goal);eq(b.complete,true);eq(b.result,'request-owner-puzzle-verification');
console.log(JSON.stringify({checks}));
