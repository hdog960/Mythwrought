import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {VoxelWorld,BLOCK,collides,raycast} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {createCandidateScene} from '../src/nonblock/candidate-scene.mjs';
import {bindHighpassLadders,highpassFunctionalSpec} from '../src/civilization/highpass-source-ladder.mjs';
import {bindApprovedLighthousePlot} from '../src/civilization/lighthouse-signal-binding.mjs';
import {createLighthouseSignal} from '../src/civilization/lighthouse-signal.mjs';
const raw=readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-22/highpass-functional-proposed/source.json',import.meta.url)),b=JSON.parse(raw);
const sha=x=>createHash('sha256').update(x).digest('hex'),origin=[0,100,0],scope={seed:179,site:'civ:surface-v1:179:0:0'};
const plot={canonicalId:b.id,sourceVersion:highpassFunctionalSpec.sourceVersion,origin,turns:0},role={role:'lighthouse-signal',canonicalId:b.id,sourceVersion:plot.sourceVersion};
const at=p=>p.map((n,i)=>n+origin[i]),map={'live:wood':BLOCK.WOOD,'live:stone':BLOCK.STONE,'live:crystal':BLOCK.CRYSTAL};
const makeWorld=()=>{const world=new VoxelWorld(179);for(const c of b.placements){const q=map[c.asset];if(q!==undefined)assert(world.set(...at(c.at),q));}return world;};
const makeStorage=()=>{const cells=new Map();return {getItem:k=>cells.get(k)??null,setItem:(k,v)=>cells.set(k,v),removeItem:k=>cells.delete(k)};};
const mountFor=()=>bindApprovedLighthousePlot(scope,plot,role,highpassFunctionalSpec);
function sceneFor(world,storage,current=()=>true){
  const owner=bindHighpassLadders({world,plot,mount:mountFor(),isCurrent:current});assert(owner);
  const scene=createCandidateScene(world.seed,'highpass-focused',owner.layout,{storage,blockAt:(...c)=>world.get(...c)!==BLOCK.AIR,editedAt:(...c)=>world.edits.has(c.join(',')),ownedAttachment:owner.allowsEditedAttachment,voxelPick:(...args)=>raycast(world,...args)});
  world.stagedNonblockClimb=scene.climbableAt;return {scene,owner};
}
const player=()=>({x:7.7,z:7.5,feet:102.1,yaw:0,pitch:0,vX:0,vY:0,vZ:0,onGround:false,coyote:0,jumpBuffer:0});
test('exact approved successor, same footprint portals and preserved shaft support',()=>{
  assert.equal(sha(raw),highpassFunctionalSpec.sourceVersion);assert.deepEqual(b.footprint,{width:15,height:24,depth:15});
  assert.deepEqual(b.portals[0].at,[7,1,2]);assert(!b.placements.some(c=>['7,1,1','7,2,1'].includes(c.at.join(','))));
  assert.equal(b.placements.find(c=>c.at.join(',')==='7,22,5').asset,'live:crystal');
  assert.equal(b.architecturalIdentity.alphaFunctionalProposal.sourceOwnedLadders.length,8);
  for(let y=2;y<=16;y++){assert.equal(b.placements.find(c=>c.at.join(',')===[8,y,7].join(',')).asset,'live:wood');assert(!b.placements.some(c=>c.at.join(',')===[7,y,7].join(',')));}
});
test('stock ladder on actual authored live-cell subset climbs onto original walkable landing and activates real crystal',()=>{
  const world=makeWorld(),storage=makeStorage(),{scene}=sceneFor(world,storage),p=player();assert.equal(scene.visible().length,8);
  for(let n=0;n<500&&p.feet<112.01;n++){stepPlayer(world,p,{forward:1},1/90);assert(!collides(world,p.x,p.feet,p.z));}
  assert(p.feet>=112.01);
  p.yaw=-Math.PI/2;for(let n=0;n<90&&p.z<8.43;n++)stepPlayer(world,p,{strafe:1},1/90);for(let n=0;n<15;n++)stepPlayer(world,p,{},1/90);
  assert(p.onGround&&!scene.climbableAt(p));assert(Math.abs(p.feet-112)<.002&&Math.abs(p.z-8.5)<.15);
  const signal=createLighthouseSignal({world,verifiedMount:mountFor(),isCurrent:()=>true});assert(signal.activate(p));
  assert.deepEqual(signal.observe({x:7.5,y:122.5,z:-8},1000),{site:scope.site,distance:14,bearing:180});
  for(let n=0;n<90&&p.z>7.55;n++)stepPlayer(world,p,{strafe:-1},1/90);
  for(let n=0;n<500&&p.feet>102.2;n++){stepPlayer(world,p,{forward:-1},1/90);assert(!collides(world,p.x,p.feet,p.z));}
  assert(p.feet<=102.2&&p.feet>=101.9);
  world.set(...at([7,22,5]),BLOCK.AIR);assert.equal(signal.observe({x:7.5,y:122.5,z:-8},2000),null);
});
test('source-owned ladders recover from genuine saved terrain and existing sidecar; no foreign support exemption',()=>{
  const world=makeWorld(),storage=makeStorage();let {scene,owner}=sceneFor(world,storage);
  const existing=scene.visible()[0];assert.equal(scene.visible().length,8);
  assert(!owner.allowsEditedAttachment({...existing,sceneId:'scene36:rope-ladder'},existing.supports[0],'support'));
  assert(!owner.allowsEditedAttachment(existing,[999,99,999],'support'));
  const saved=world.save(),restored=VoxelWorld.restore(saved);({scene}=sceneFor(restored,storage));assert.equal(scene.visible().length,8);assert(scene.climbableAt(player()));
  assert(restored.set(...existing.supports[0],BLOCK.STONE));assert.equal(scene.visible().length,7);
  assert.equal(bindHighpassLadders({world,plot:{...plot,sourceVersion:'0'.repeat(64)},mount:mountFor(),isCurrent:()=>true}),null);
  const stopped=sceneFor(world,storage,()=>true).scene;assert.equal(stopped.visible().length,8);
  const rayFrom=[7.3,102.19,7.5],rayDir=[1,0,0],hit=stopped.pick(rayFrom,rayDir);assert(hit);
  assert(stopped.breakHit(hit,rayFrom,rayDir));assert.equal(stopped.visible().length,7);
  const afterTombstone=sceneFor(VoxelWorld.restore(saved),storage).scene;assert.equal(afterTombstone.visible().length,7);
});

test('exact Highpass recessed passage preserves authentic footing and rejects real changed source/owner/clearance',async()=>{
  const {highpassAuthoredPassage,previewHighpassPassage,highpassRecessCellBlocks}=await import('../src/civilization/highpass-passage.mjs');
  const contract={canonicalId:b.id,sourceVersion:plot.sourceVersion,dimensions:[15,24,15],entrances:[{at:[7,1,2],facing:'north',road:true}],
    foundations:b.placements.filter(c=>c.role==='foundation').map(c=>[c.at[0],c.at[2]])};
  const proof=highpassAuthoredPassage(b,contract,0);assert(proof);
  const actualRecess=b.placements.filter(({at})=>at[0]===7&&at[2]<2);
  assert(actualRecess.some(c=>c.at.join(',')==='7,0,1')&&actualRecess.some(c=>c.at.join(',')==='7,3,1'));
  assert.equal(actualRecess.some(c=>highpassRecessCellBlocks(proof,c.at)),false,'Existing Y0 foundation and Y3 lintel must not trigger occupied-recess');
  assert.equal(actualRecess.some(c=>highpassRecessCellBlocks(null,c.at)),true,'No generic waiver for an unproved source');
  for(const y of [1,2])assert(highpassRecessCellBlocks(proof,[7,y,1]));
  assert.equal(highpassAuthoredPassage(b,{...contract,sourceVersion:'0'.repeat(64)},0),null);
  assert.equal(highpassAuthoredPassage(b,contract,1),null);
  const missing=structuredClone(b);missing.placements=missing.placements.filter(c=>c.at.join(',')!=='7,0,1');
  assert.equal(highpassAuthoredPassage(missing,contract,0),null);
  const blocked=structuredClone(b);blocked.placements.push({...b.placements.find(c=>c.at.join(',')==='7,0,1'),at:[7,2,1]});
  assert.equal(highpassAuthoredPassage(blocked,contract,0),null);
  const wrongRecess={...contract,entrances:[{at:[7,1,1],facing:'north',road:true}]};
  assert.equal(highpassAuthoredPassage(b,wrongRecess,0),null);
  const world=new VoxelWorld(179);for(let z=-3;z<=0;z++)world.set(7,100,z,BLOCK.STONE);
  const floorCells=proof.floors.map(at),threshold=[7,101,2],lane=[[7,101,1],[7,101,0],[7,101,-1],[7,101,-2],[7,101,-3]];
  const input={world,reservedAt:()=>false,authoredFloorCells:floorCells,lane,threshold,facing:'north'};
  const view=previewHighpassPassage(input);assert(view);assert.equal(view.get(7,100,1),BLOCK.STONE);assert.equal(world.get(7,100,1),BLOCK.AIR);
  assert.equal(previewHighpassPassage({...input,reservedAt:(x,y,z)=>z===1}),null);
  assert.equal(previewHighpassPassage({...input,reservedAt:(x,y,z)=>z===1&&y===102}),null);
  world.set(7,102,1,BLOCK.STONE);assert.equal(previewHighpassPassage(input),null);
  world.set(7,102,1,BLOCK.AIR);world.set(7,100,0,BLOCK.AIR);assert.equal(previewHighpassPassage(input),null);
});

test('Highpass creator-approved exact successor occupies the same frozen Alpha slot only',async()=>{
  const {alphaBuildingDisposition,frozenAlphaBuildingDisposition}=await import('../src/civilization/alpha-building-scope.mjs');
  const previous=b.architecturalIdentity.alphaFunctionalProposal.predecessorSha256;
  assert.equal(frozenAlphaBuildingDisposition(b.id,previous),'alpha');
  assert.equal(alphaBuildingDisposition(b.id,plot.sourceVersion),'alpha');
  assert.equal(alphaBuildingDisposition(b.id,previous),undefined);
  assert.equal(alphaBuildingDisposition(b.id,'0'.repeat(64)),undefined);
  assert.equal(alphaBuildingDisposition('r1:lighthouse:mountain:small:003',plot.sourceVersion),undefined);
});
