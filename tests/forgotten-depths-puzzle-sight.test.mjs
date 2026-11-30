import test from 'node:test';
import assert from 'node:assert/strict';
import {collides} from '../src/voxel.mjs';
import {applyPuzzle,initialPuzzleState,inspectPuzzleClue} from '../src/forgotten-depths/puzzles.mjs';

// Independent slab oracle: a nonzero interval inside the obstacle, not an exact corner touch.
function intersection(a,b,cell){
 let lo=0,hi=1;
 for(let i=0;i<3;i++){
  const d=b[i]-a[i];if(!d){if(a[i]<cell[i]||a[i]>=cell[i]+1)return 0;continue;}
  const u=(cell[i]-a[i])/d,v=(cell[i]+1-a[i])/d;
  lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
 }
 return Math.max(0,hi-lo);
}
test('physical rune and clue rays reject voxel intervals missed by fixed-distance samples',()=>{
 const cases=[[-1.86,-.32,-1,-1],[-1.86,-.31,-1,-1],[-1.86,-.30,-1,-1],[-1.86,1.30,-1,1]];
 let clear=0,blocked=0,clues=0;
 for(const y of [-209,-120,-50,-4,0,100,255])for(const [x,z,bx,bz] of cases)for(const swap of [false,true]){
  const body=swap?[z,y,x]:[x,y,z],block=swap?[bz,y+1,bx]:[bx,y+1,bz],spec={id:"p",kind:"rune-sequence",stations:[{id:"s0",cell:[0,y,0]}],target:[0,0,0,0]},event={type:"interact",station:"s0",body,expectedRevision:0},theme={id:"forgotten-prison"};
  const start=[body[0],y+1.4,body[2]],end=[.5,y+1.4,.5];
  assert.ok(intersection(start,end,block)>.003);
  const n=Math.ceil(Math.hypot(...end.map((v,i)=>v-start[i]))*8);
  assert.ok(Array.from({length:n+1},(_,i)=>start.map((v,j)=>Math.floor(v+(end[j]-v)*i/n))).every(c=>c.some((v,j)=>v!==block[j])));
  const base=(a,b,c)=>b<y?8:0;
  assert.equal(collides({get:base},...body),false);
  for(const value of [8,undefined]){
   const read=(a,b,c)=>a===block[0]&&b===block[1]&&c===block[2]?value:base(a,b,c);
   assert.equal(collides({get:read},...body),false);
   assert.equal(applyPuzzle(spec,initialPuzzleState(spec),event,read).reason,"blocked-sight");blocked++;
   assert.equal(inspectPuzzleClue(spec,theme,event,read),null);clues++;
  }
  assert.equal(applyPuzzle(spec,initialPuzzleState(spec),event,base).reason,"progress");
  assert.ok(inspectPuzzleClue(spec,theme,event,base));clear++;
 }
 assert.deepEqual({clear,blocked,clues},{clear:56,blocked:112,clues:112});
});
