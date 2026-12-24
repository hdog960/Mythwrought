import assert from 'node:assert/strict';
import test from 'node:test';
import {surfaceGroundTurnExchange,surfaceGroundPrioritySignature} from '../src/world-height-stream.mjs';

// Stock camera planes and selected keys captured at the Mossglass doorway.
// GPU donor fields below are controlled inputs, not a replay of the browser.
const planes=[{"p":[0.8521559238433838,-0.06802298873662949,0.9976837635040283,2688.5526123046875],"m":[0.8521559238433838,0.06802298873662949,0.9976837635040283,2688.5526123046875]},{"p":[-0.8521559238433838,-0.06802298873662949,0.9976837635040283,-1879.8551025390625],"m":[0.8521559238433838,0.06802298873662949,0.9976837635040283,2688.5526123046875]},{"p":[0,-1.4412168487906456,0.904058150947094,382.3375701904297],"m":[0,1.4412168487906456,1.0913093760609627,426.3599395751953]},{"p":[0,1.3051708713173866,1.0913093760609627,426.3599395751953],"m":[0,1.4412168487906456,1.0913093760609627,426.3599395751953]}];
const selected=["-168,-26","-168,-27","-169,-26","-167,-26","-168,-25","-169,-27","-167,-27","-169,-25","-167,-25","sky:-168,-26,0","sky:-169,-26,0","sky:-167,-26,0","sky:-169,-25,0","sky:-167,-25,0","sky:-169,-27,0","-168,-28","-170,-26","-166,-26","-168,-24","-169,-28","-167,-28","-170,-27","-166,-27","-170,-25","-166,-25"];

const player={x:-2680.5,feet:10,z:-404.5,onGround:true,vX:0,vZ:0};
const missing=['-166,-24','-167,-24'];
const ground=[...selected.filter(k=>!k.startsWith('sky:')), ...missing].map(key=>{
 const [cx,cz]=key.split(',').map(Number),x=cx*16,z=cz*16;
 return {cx,cz,key,section:0,bounds:[x,-3,z,x+16,20,z+16],padded:[x-1,-4,z-1,x+17,21,z+17]};
}).filter(c=>Math.max(Math.abs(c.cx+168),Math.abs(c.cz+26))>1);
function fixture({waterCount=0, edits=new Map([['-2656,8,-384',1],['-2672,8,-384',1]])}={}){
 const world={get(){throw Error('must not read voxels');},edits,pack2Cells:new Map(),manual14Layer:{entriesInSection(){return [];}}};
 const wanted=new Set(selected),chunks=new Map(selected.map(key=>[key,{count:6,waterCount,visualBounds:ground.find(c=>c.key===key)?.bounds}]));
 return {wanted,chunks,step:(p=planes,o=player)=>surfaceGroundTurnExchange(world,ground,p,o,chunks,wanted)};
}
test('captured frontage admits both omitted authored ground owners on two bounded stock cadence steps',()=>{
 const {wanted,chunks,step}=fixture(), retired=[];
 for(const key of missing){
  const swap=step();assert.equal(swap.next.key,key);retired.push(swap.retire);
  assert.ok(wanted.delete(swap.retire));chunks.delete(swap.retire);
  wanted.add(key);chunks.set(key,{});
  assert.equal(wanted.size,25);assert.equal(chunks.size,25);
 }
 assert.deepEqual(retired,['-166,-27','-170,-27']);
 assert.ok(wanted.has('-168,-24'));assert.ok(wanted.has('-168,-26'));
 assert.deepEqual(selected.filter(k=>k.startsWith('sky:')), [...wanted].filter(k=>k.startsWith('sky:')));
 assert.equal(step(),null);
});
test('refuses absent planes, movement, wet donors, unknown/visible uploaded bounds, and AIR-only target edits',()=>{
 const tagged=new Map([['-2656,8,-384',1],['-2672,8,-384',1]]);
 for(const c of ground.filter(c=>selected.includes(c.key)))tagged.set([c.cx*16,8,c.cz*16].join(','),1);
 assert.equal(fixture({edits:tagged}).step(),null);
 const f=fixture();assert.equal(surfaceGroundTurnExchange({},ground,null,player,f.chunks,f.wanted),null);
 assert.equal(f.step(planes,{...player,vX:.01}),null);
 assert.equal(fixture({waterCount:1}).step(),null);
 assert.equal(fixture({edits:new Map([['-2656,8,-384',0],['-2672,8,-384',0]])}).step(),null);
 for(const value of f.chunks.values())value.visualBounds=undefined;
 assert.equal(f.step(),null);
 for(const value of f.chunks.values())value.visualBounds=ground.find(c=>c.key===missing[0]).bounds;
 assert.equal(f.step(),null);
});

test('grounded authored building requests a bounded visible physical ground replan, never air-only or while airborne',()=>{
 const make=edits=>({get(){throw Error('must not read voxels');},edits,pack2Cells:new Map(),manual14Layer:{entriesInSection(){return [];}}});
 const center='-2680,8,-405', first='-2656,8,-384', second='-2672,8,-384';
 const wanted=new Set(selected),world=make(new Map([[center,1],[first,1],[second,1]]));
 const signature=surfaceGroundPrioritySignature(world,ground,planes,player,wanted);
 assert.deepEqual(signature.split(';').sort(),missing.map(k=>'ground:'+k).sort());
 assert.equal(surfaceGroundPrioritySignature(world,ground,planes,{...player,onGround:false},wanted),'');
 assert.equal(surfaceGroundPrioritySignature(world,ground,null,player,wanted),'');
 assert.equal(surfaceGroundPrioritySignature(make(new Map([[center,0],[first,1],[second,1]])),ground,planes,player,wanted),'');
 assert.equal(surfaceGroundPrioritySignature(make(new Map([[center,1],[first,0],[second,0]])),ground,planes,player,wanted),'');
 assert.equal(surfaceGroundPrioritySignature(world,ground,planes,player,new Set([...wanted,...missing])),'');
});
