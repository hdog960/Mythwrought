import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { applyBlockAction, inspectBlockTarget } from '../../src/blocks.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createCandidateScene } from '../../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../../src/nonblock/staged-habitats.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { stepPlayer, waterImmersion } from '../../src/physics.mjs';
import { BLOCK, collides, raycast } from '../../src/voxel.mjs';
import { isAetherwildsRecipeOre } from '../../src/world-ascension/aetherwilds-ore.mjs';

const [output, planPath, spawnPath] = process.argv.slice(2);
assert.ok(output && planPath && spawnPath, 'Pass a fresh output and the original expedition and stock-spawn reports');
const plan = JSON.parse(await readFile(planPath, 'utf8'));
const stockBytes = await readFile(spawnPath);
const entrance = JSON.parse(spawnPath.endsWith('.gz') ? gunzipSync(stockBytes) : stockBytes);
const {seed, generator} = plan;
assert.deepEqual([entrance.seed, entrance.generator, entrance.gateway], [seed, generator, plan.site.id]);
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
assert.ok(entrance.nativeForward.ok && entrance.nativeBackward.ok && entrance.originalRelicRay);
assert.equal(sha(entrance.route), entrance.routeSha256);
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const live = new Pack2LiveWorld(base);
const initial = live.save(), pack2 = live.pack2Snapshot();
const storage = { getItem:()=>null, setItem(){throw Error('The native explorer cannot persist');} };
const world = mountClosedV41Entrance(live, storage);
assert.deepEqual(base.aetherwildsGatewaySite, plan.site);
const scenes = new Map();
const occupied = (...cell) => Boolean(world.getPack2State(...cell));
const scenery = {storage, voxelPick: (eye,direction,max)=>raycast(world,eye,direction,max),
  blockAt(...cell){const block=world.get(...cell);return block!==BLOCK.AIR&&block!==76;},
  editedAt:(...cell)=>world.edits.has(cell.join(','))||occupied(...cell)};
let scene;
function selectScene(x,feet,z){
  const cx=Math.floor(x/16), cz=Math.floor(z/16), caveSection=Math.floor(feet/8);
  const key=[cx,cz,caveSection].join(',');
  if(!scenes.has(key))scenes.set(key,createCandidateScene(seed,generator,
    planEnvironmentalScenery(base,cx,cz,{occupied,caveSection}),scenery));
  scene=scenes.get(key);
}
world.stagedNonblockCollision = body => scene?.bodyIntersects(body) ?? false;
const controller = {
  collides(world,x,feet,z){selectScene(x,feet,z);return collides(world,x,feet,z);},
  stepPlayer(world,player,input,seconds){
    selectScene(player.x,player.feet,player.z);
    return stepPlayer(world,player,input,seconds);
  },
};
const start=entrance.route.at(-1);
const offsets=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const position=([x,feet,z])=>({x,feet,z});
const edge=(a,b)=>[a.join(','),b.join(',')].sort().join('/');
// Recheck the route after each original ore edit changes the mounted terrain.
function routeBetween(from,to,accepts=point=>point.join(',')===to.join(',')){
  const allowed=new Map(),excluded=new Set(),rejected=[];
  function usable(point){
    const key=point.join(',');
    if(!allowed.has(key)){
      const [x,feet,z]=point, body={x:x+.5,feet,z:z+.5};
      selectScene(body.x,feet,body.z);
      allowed.set(key,!collides(world,body.x,feet,body.z)&&collides(world,body.x,feet-.002,body.z)&&!waterImmersion(world,body));
    }
    return allowed.get(key);
  }
  assert.ok(usable(from)&&(!to||usable(to)),JSON.stringify({from,to}));
  for(let attempt=0;attempt<20;attempt++){
    const rows=[{point:from,prior:null}],visited=new Set([from.join(',')]);
    let route;
    for(const row of rows){
      const [x,y,z]=row.point;
      if(accepts(row.point)){
        route=[];
        for(let current=row;current;current=current.prior)route.unshift(current.point);
        break;
      }
      for(const [dx,dz] of offsets)for(const dy of [0,1,-1]){
        const point=[x+dx,y+dy,z+dz],id=point.join(',');
        if(Math.abs(point[0]-plan.site.origin.x)>16||Math.abs(point[2]-plan.site.origin.z)>16||
          Math.abs(point[1]-plan.site.origin.y)>12||visited.has(id)||excluded.has(edge(row.point,point))||!usable(point))continue;
        visited.add(id);
        rows.push({point,prior:row});
      }
    }
    assert.ok(route,JSON.stringify({from,to,rejected}));
    const forward=traverseRetainedDescent(world,route.map(position),controller);
    const reversed=route.toReversed();
    const reverse=traverseRetainedDescent(world,reversed.map(position),controller);
    if(forward.ok&&reverse.ok)return {from,to:route.at(-1),route,sha256:sha(route),forward,reverse};
    const [failed,order]=forward.ok?[reverse,reversed]:[forward,route];
    assert.ok(failed.reached>0,JSON.stringify({from,to,failed}));
    const pair=edge(order[failed.reached-1],order[failed.reached]);
    excluded.add(pair);
    rejected.push({pair,reason:failed.reason});
  }
  assert.fail(JSON.stringify({from,to,rejected}));
}
const legs=[];
let current=start;
const aimOffsets=[.5,.25,.75];
const bodyOffsets=[[0,0],[.14,0],[-.14,0],[0,.14],[0,-.14],[.1,.1],[.1,-.1],[-.1,.1],[-.1,-.1]];
function runLeg(to,accepts){
  const result=routeBetween(current,to,accepts);
  legs.push(result);
  current=result.to;
  return result;
}
function miningRay(player,cell,aim){
  const eye=[player.x,player.feet+1.55,player.z],delta=aim.map((value,i)=>value-eye[i]);
  const distance=Math.hypot(...delta);
  if(distance>6.4)return null;
  const direction=delta.map(value=>value/distance);
  const target=inspectBlockTarget(world,eye,direction,BLOCK.STONE,player);
  const material=base.aetherwildsGatewayMaterial(target.block)?.symbol;
  if(!target.canMine||target.hit.join(',')!==cell.join(',')||!isAetherwildsRecipeOre(plan.site,cell,material))return null;
  selectScene(player.x,player.feet,player.z);
  if(scene.pick(eye,direction,target.distance))return null;
  return {eye,direction,player,aim,material,distance:target.distance};
}
function miningAim([x,feet,z],cell){
  const player={x:x+.5,feet,z:z+.5,onGround:true};
  // Check a ray inside the material from the actual stop tolerance, including
  // small differences in feet height as the collision controller settles.
  const eyes=bodyOffsets.flatMap(([dx,dz])=>[-.01,.01].map(dy=>({x:player.x+dx,feet:feet+dy,z:player.z+dz,onGround:true})));
  for(const dx of aimOffsets)for(const dy of aimOffsets)for(const dz of aimOffsets){
    const aim=[cell[0]+dx,cell[1]+dy,cell[2]+dz];
    const witness=miningRay(player,cell,aim);
    if(witness&&eyes.every(eye=>miningRay(eye,cell,aim)))return witness;
  }
  return null;
}
// Use the same original materials from the first reachable stock Survival stances.
for(const [label,cell,originalStance] of plan.ore){
  const leg=runLeg(null,point=>Boolean(miningAim(point,cell)));
  const witness=miningAim(leg.to,cell);
  assert.ok(witness);
  const edited=applyBlockAction(world,witness.eye,witness.direction,'mine',BLOCK.STONE,witness.player,()=>{});
  assert.ok(edited.ok,edited.reason);
  assert.deepEqual(edited.cell,cell);
  assert.equal(world.get(...cell),BLOCK.AIR);
  leg.ore={label,cell,aim:witness.aim,material:witness.material,rayDistance:witness.distance,originalStance};
  scenes.clear();
  console.log(JSON.stringify({label,cell,from:leg.to,positions:leg.route.length}));
}
runLeg(start);
runLeg(plan.rod.from);
const mined=plan.ore.map(([,cell])=>[...cell,BLOCK.AIR]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
assert.deepEqual(live.save(),{...initial,edits:mined});
assert.deepEqual(live.pack2Snapshot(),pack2);
const result={scope:'Original mounted Verdant gateway, stock native walk and five simulated ordinary recipe edits without persisting',
  seed,generator,site:plan.site,start,stockDigest:entrance.routeSha256,legs,mined,aimTolerance:{horizontal:.14,vertical:.01},
  originalPack2Exact:true};
await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start,positions:legs.reduce((total,{route})=>total+route.length,0),rod:current}));
