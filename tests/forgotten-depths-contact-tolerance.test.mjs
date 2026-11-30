import test from 'node:test';
import assert from 'node:assert/strict';
import {stepPlayer} from '../src/physics.mjs';
import {collides} from '../src/voxel.mjs';
import {applyPuzzle,initialPuzzleState,inspectPuzzleClue} from '../src/forgotten-depths/puzzles.mjs';
import {compileRewardSites} from '../src/forgotten-depths/rewards.mjs';
import {STATE_FIELDS} from '../src/forgotten-depths/state.mjs';

test('original controller landings remain eligible for rune, clue and weighted puzzle interactions without admitting solid or unknown cells',()=>{
 let count=0,denials=0;
 for(const y of [-209,-100,-80,-30,0,100,255])for(const offset of [.1,.2,.5,1,2,3]){
  const world={get:(x,yy,z)=>yy<y?8:0},p={x:.5,z:.5,feet:y+offset,yaw:0,vX:0,vY:0,vZ:0,onGround:false,coyote:0,jumpBuffer:0};
  for(let i=0;i<180;i++)stepPlayer(world,p,{},1/60);
  assert.ok(p.onGround&&!collides(world,p.x,p.feet,p.z));assert.ok(p.feet<y&&p.feet>=y-1e-5);
  const spec={id:"p",kind:"rune-sequence",stations:[{id:"s0",cell:[0,y,0]}],target:[0,0,0,0]},event={type:"interact",station:"s0",body:[p.x,p.feet,p.z],expectedRevision:0};
  assert.equal(applyPuzzle(spec,initialPuzzleState(spec),event,world.get).reason,"progress");
  assert.ok(inspectPuzzleClue(spec,{id:"forgotten-prison"},event,world.get));
  for(const [body,read] of [[[p.x,y-.0001,p.z],world.get],[event.body,(x,yy,z)=>yy===y+1?8:world.get(x,yy,z)],[event.body,(x,yy,z)=>yy===y+1?undefined:world.get(x,yy,z)]]){
   assert.equal(applyPuzzle(spec,initialPuzzleState(spec),{...event,body},read).reason,"blocked-sight");denials++;
  }
  const ws={id:"w",kind:"weighted-pedestals",stations:[[-3,0],[0,-3],[3,0],[0,3]].map(([x,z],i)=>({id:"s"+i,cell:[x,y,z]})),target:[0,1,2,3]},we={type:"inspect-weights",body:event.body,expectedRevision:0};
  const read=(x,yy,z)=>yy===y&&(x===-3&&z===0||x===0&&z===-3)?8:world.get(x,yy,z);
  assert.equal(applyPuzzle(ws,initialPuzzleState(ws),we,read).reason,"solved");count++;
 }
 assert.equal(count,42);assert.equal(denials,126);
});
function testReward(compileRewardSites){let pass=0,denied=0;for(let y of [-209,-100,-80,-30,0,100,255]){let identity={seed:0,profile:"fixture",sourceVersion:"fd-v25",dungeonId:"fd:fixture",layoutVersion:1,layoutDigest:"fd1:fixture"},q={id:"r0",role:"treasury",x:0,y:y-1,z:0},graph={dungeonId:identity.dungeonId,digest:identity.layoutDigest,entrance:q.id,rooms:[q],edges:[]},base={dungeonId:identity.dungeonId,layoutDigest:identity.layoutDigest,rooms:[q]},read=(x,yy,z)=>yy<y?8:0,furnished={theme:{id:"forgotten-prison"},view:()=>({cell:(x,yy,z)=>read(x,yy,z)===0?2:1})},catalog=Object.fromEntries(STATE_FIELDS.map(k=>[k,new Set(k==="discovered"?[q.id]:k==="claimedRewards"?["reward:r0"]:[])])),state={schema:1,...identity,...Object.fromEntries(STATE_FIELDS.map(k=>[k,k==="discovered"?[q.id]:[]]))},rw=compileRewardSites(graph,base,furnished,{identity,catalog}),site=rw.rows[0];for(let d of [-.0000099,-.000005,0,.000005]){let e={...identity,rewardId:site.id,player:[2.5,y+d,2.5],revision:"r"};let got=rw.proposal(state,e,read,()=>"r");if(got.request)pass++;for(let [p,rd] of [[[2.5,y-.0001,2.5],read],[e.player,(x,yy,z)=>yy===y+1?undefined:read(x,yy,z)]]){if(!rw.proposal(state,{...e,player:p},rd,()=>"r").request)denied++;}}}return {pass,denied};}
test('physical reward observations share original controller floor-contact tolerance',()=>assert.deepEqual(testReward(compileRewardSites),{pass:28,denied:56}));
