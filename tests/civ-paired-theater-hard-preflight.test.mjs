import test from 'node:test';
import assert from 'node:assert/strict';
import { pairedTheaterHardPreflight } from '../tools/civilization/paired-theater-frontage.mjs';
const p=(turns)=>({dimensions:[31,15,34],setbacks:1,orientations:[turns]});
const args={placements:[0,1,2,3].map(p),center:[4282,9,1867],radius:48};
test('all four turns: hard claims may exclude; uncertain, trees and footing may not',()=>{
  const closed=pairedTheaterHardPreflight({...args,reasonAt:()=> 'landmark'});
  assert.equal(closed.noRoom,true);
  assert.equal(closed.turns,4);
  assert.equal(closed.poses,37636);
  for(const why of [null,'district-tree','noBearing','water','unknown','outside-biome']) {
    assert.equal(pairedTheaterHardPreflight({...args,reasonAt:()=>why}).noRoom,false,why);
  }
  assert.equal(pairedTheaterHardPreflight({...args,reasonAt:()=> 'outside-region'}).noRoom,true);
});
test('exact pose uses its own oriented footprint; partial/open and stale facts are not a skip',()=>{
  const reasonAt=(x,z)=>x===-49&&z===-48?'landmark':null;
  const input={placements:[p(0),p(1)],center:[-32,9,-32],radius:48,reasonAt};
  assert.equal(pairedTheaterHardPreflight(input).noRoom,false);
  assert.equal(pairedTheaterHardPreflight({...input,reasonAt:(x,z)=>reasonAt(x,z)??(x<0?'outside-biome':'unknown')}).noRoom,false);
  const tested=pairedTheaterHardPreflight({...input,exactOrigin:[-48,9,-47],exactTurns:1});
  assert.equal(tested.noRoom,true);
  assert.equal(tested.poses,1);
  assert.equal(pairedTheaterHardPreflight({...input,exactOrigin:[-48,9,-47],exactTurns:3}).noRoom,false);
  assert.equal(pairedTheaterHardPreflight({...input,exactOrigin:[-49,9,-48],exactTurns:0,current:()=>false}).noRoom,false);
});
