import assert from 'node:assert/strict';
import test from 'node:test';
import {qualifyHearthBatch} from '../tools/civilization/qualify-residential-building-family.mjs';

test('quarter-turn advisory cannot enter the independent prefab visual owner port',async()=>{
 let awarded=false;
 await assert.rejects(qualifyHearthBatch({probeQuarterTurn:true,prefabVisualCapture:()=>{awarded=true;}}),
   /Quarter-turn advisory cannot issue a prefab visual fixture/);
 assert.equal(awarded,false);
});
