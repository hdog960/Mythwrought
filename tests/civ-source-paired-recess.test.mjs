import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sourcePairedRecess,deepPairedRecess,verifyDeepPairedTreads} from '../src/civilization/deep-paired-recess.mjs';
const at=[17,1,3],cells=[17,18].flatMap(x=>[3,4].map(z=>({at:[x,0,z],role:'foundation',occupancy:{kind:'full-cell'}})));
const source={category:'bathhouse',footprint:{width:39,depth:43},portals:[{from:'outside',to:'reception',at,passable:true,opening:'three-high paired aperture'}],rooms:[{id:'reception',min:[11,1,4],max:[24,5,12]}],placements:cells,walkable:cells.map(({at:[x,,z]})=>[x,1,z]),footprintReservations:[]};
test('authored three-deep paired entrance supports both lanes without changing legacy passive profile',()=>{
 assert.deepEqual(sourcePairedRecess(source),{at,secondaryX:18,outerTreads:2});
 assert.equal(deepPairedRecess(source),null);
 assert.equal(sourcePairedRecess({...source,placements:[...cells,{at:[18,2,1]}]}),null);
 assert.equal(sourcePairedRecess({...source,footprintReservations:[{extraCells:[[17,0,1]]}]}),null);
 const opts={anchor:[17,3,3],depth:3,readBearing:()=>({topY:2,water:false}),isClear:()=>true};assert.equal(verifyDeepPairedTreads(opts).length,24);
 assert.equal(verifyDeepPairedTreads({...opts,isClear:([x,y,z])=>!(x===18&&y===4&&z===1)}),null);
});
