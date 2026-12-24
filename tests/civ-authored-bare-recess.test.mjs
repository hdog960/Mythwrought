import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authoredBareRecessFacing} from '../src/civilization/authored-bare-recess.mjs';
import {housePositions} from '../src/civilization/hearth-materializer.mjs';
const at=[4,1,20],floor=(x)=>({at:[x,0,20],role:'floor',occupancy:{kind:'full-cell'}});
const source={footprint:{width:41,depth:38},portals:[{from:'outside',to:'bath',at,passable:true,opening:'two-high-physical-opening'}],rooms:[{id:'bath',min:[5,1,16],max:[36,8,27]}],walkable:[[5,1,20]],placements:[floor(4),floor(5)],footprintReservations:[]};
test('source-proven west recessed entrance retains exact facing, coordinate and unowned shaft',()=>{
  assert.deepEqual(authoredBareRecessFacing(source),{facing:'west',inset:4});
  const plan={origin:[5,10,7],turns:0,entrances:[{at:[9,11,27],facing:'west'}]};
  assert.deepEqual(housePositions({original:source},plan).at(at),plan.entrances[0].at);
  assert.throws(()=>housePositions({original:source},{...plan,entrances:[{...plan.entrances[0],facing:'north'}]}));
  assert.throws(()=>housePositions({original:source},{...plan,entrances:[{...plan.entrances[0],at:[10,11,27]}]}));
  assert.equal(authoredBareRecessFacing({...source,placements:[...source.placements,{at:[2,1,20]}]}),null);
  assert.equal(authoredBareRecessFacing({...source,footprintReservations:[{extraCells:[[2,1,20]]}]}),null);
});
