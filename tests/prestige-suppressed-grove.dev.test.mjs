import assert from 'node:assert/strict';
import {test} from 'node:test';
import {claimedColumns} from '../tools/civilization/plan-initial-prestige-frontage.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {baseBlock,BLOCK,worldKey} from '../src/voxel.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {createHash} from 'node:crypto';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');

test('an absent v120 Desert grove is not a reservation, but any surviving cell retains the whole tree',t=>{
  const seed=1467945716, gen='mythwrought-world-ascension-v120';
  const start=performance.now();
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,gen)),world=new Pack2LiveWorld(base);
  mountSettlementConstruction(world,{getItem:()=>null,setItem:()=>{throw Error('write')},removeItem:()=>{throw Error('delete')}},{includePack3:true,allowCompactPack1:true});
  const d=base.liveDistrictAt(3387,-1267);
  const trees=d.trees.filter(t=>t.cells.some(([x,y,z])=>x===3387&&z===-1267));
  assert.equal(trees.length,1);
  const [tree]=trees, target='3387,-1267';
  assert.equal(hash(tree.cells),'c0b83f132ddd8a68aee42d9619bc5ed25c62162c2d916462bdb9332a5d6d2fdb');
  const snapshot=()=>tree.cells.map(([x,y,z])=>world.get(x,y,z));
  const before=snapshot();
  assert.equal(before.filter(id=>id===BLOCK.AIR).length,62);
  assert.deepEqual(before.filter(Boolean).sort(),[257,258,258]);
  const inspect=owner=>claimedColumns(base,3387,-1267,3387,-1267,owner);
  assert(inspect().has(target),'raw district still claims the test column');
  const at=performance.now();
  assert.equal(inspect(world).has(target),false);
  const ms=performance.now()-at;
  assert.deepEqual(snapshot(),before);
  assert.equal(world.edits.size,0);
  // Controlled discrepancy off the queried column. No edit is made to the profile.
  const [x,y,z,id]=tree.cells.find(([a,b,c])=>a!==3387&&world.get(a,b,c)===BLOCK.AIR);
  const get=world.get;
  try {
    world.get=function(a,b,c){return a===x&&b===y&&c===z?id:get.call(this,a,b,c)};
    assert(inspect(world).has(target),'one visible cell must keep the entire tree');
  } finally { delete world.get; }
  assert.deepEqual(snapshot(),before);
  t.diagnostic(JSON.stringify({seed,gen,origin:tree.origin,target,treeSha256:hash(tree.cells),before:hash(before),
    cells:before.length,terrain:before.filter(Boolean),raw:true,live:false,visibleHoldout:true,ms,total:performance.now()-start}));
});
