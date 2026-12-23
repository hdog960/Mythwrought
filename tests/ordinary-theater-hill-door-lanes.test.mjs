import assert from 'node:assert/strict';
import test from 'node:test';
import {ordinaryTheaterHillDoorLanes} from '../src/civilization/ordinary-theater-hill.mjs';
const contract={dimensions:[40,12,35],orientations:[0],entrances:[{at:[19,2,1]},{at:[20,2,1]}]},pose={origin:[100,10,200],turns:0};
test('both adjacent authored door leaves receive only their actual exterior lane; a distant unrelated lane is refused',()=>{
 const lanes=ordinaryTheaterHillDoorLanes(contract,pose);
 assert.equal(lanes.size,16);assert(lanes.has('119,200')&&lanes.has('120,200')&&lanes.has('119,193')&&lanes.has('120,193'));
 assert(!lanes.has('121,200'));assert.equal(ordinaryTheaterHillDoorLanes({...contract,entrances:[contract.entrances[0],{at:[22,2,1]}]},pose),null);
 assert.equal(ordinaryTheaterHillDoorLanes({...contract,entrances:[contract.entrances[0]]},pose).size,8);
});