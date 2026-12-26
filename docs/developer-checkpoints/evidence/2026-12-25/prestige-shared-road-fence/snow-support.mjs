// Read-only source + physical controls. No town is edited or admitted.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {openPinnedBuilderSources,authenticatePinnedBlueprint} from './tools/civilization/pinned-builder-sources.mjs';
import {originalModuleStaticPlacements} from './src/civilization/settlement-materializer.mjs';
import {resolveHearthCell} from './src/civilization/hearth-materializer.mjs';
import {createPack5ConstructionLayer} from './src/pack5-integration/construction-layer.mjs';
import {BLOCK} from './src/voxel.mjs';
import {biome130Block} from './src/biome130-registry.mjs';
import {getPack5Surface} from './src/block-packs/pack-5/architectural-surfaces.mjs';
const start=performance.now();
const id='r3:watchtower:snow:large:2', version='4cbe55a481e480009f4dc2ed16a4980b249b1f169e1539d886b1a1f7701218e3';
const frozen=await openPinnedBuilderSources(process.env.BUILDER),original=frozen.sources.get(id);
const b=await frozen.inherited.inspectBlueprint(id,version);
assert.equal(authenticatePinnedBlueprint(b,original),version);
const native=JSON.parse(readFileSync(process.argv[2])),failure=native.results[0].mountedRefusals[0];
assert.equal(native.site.id,'civ:surface-v1:180:-3:-7');
assert.equal(native.results[0].sourceVersion,version);
assert.equal(failure.reason,'Missing world attachment');
assert.equal(failure.turns,0);
const placements=originalModuleStaticPlacements(b,version), byAt=new Map(placements.map(r=>[r.at.join(),r]));
assert.equal(byAt.size,placements.length);
const surface='pack5:081', variant='moonwoven-glaze-sandstone-backed';
const tiles=placements.filter(r=>r.asset===surface);
assert(tiles.every(r=>r.orientation==='north'&&r.variant===variant));
const below=([x,y,z])=>[x,y-1,z];
const support={},spans=[],bases=[],openings=[],insets=[],deck=new Set();
for(const {at,role} of tiles) {
  const lower=byAt.get(below(at).join());
  const key=role+' on '+(lower?.asset??'empty')+(lower?.role?' '+lower.role:'');
  support[key]=(support[key]??0)+1;
  const [x,y,z]=at;
  if(role==='floor')assert.equal(lower?.asset,'builtin:stone');
  if(role==='regional-inset')insets.push(at);
  if(role!=='roof')continue;
  assert.equal(y,19);
  deck.add(at.join());
  if(!lower){spans.push(at);continue;}
  const gaps=[];
  for(let h=2;h<19;h++){
    const r=byAt.get([x,h,z].join());
    if(!r){gaps.push(h);continue;}
    assert.equal(r.asset,'pack1:002');
    assert.deepEqual(resolveHearthCell(r).collisionBoxes,[[0,0,0,1,1,1]]);
  }
  assert.equal(byAt.get([x,1,z].join())?.role,'floor');
  if(gaps.length)openings.push({at,gaps}); else bases.push(at);
}
const path=bases.slice(),distance=new Map(bases.map(p=>[p.join(),0]));
for(const p of path){
 const [x,y,z]=p;
 for(const q of [[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]])if(deck.has(q.join())&&!distance.has(q.join())){
  path.push(q);distance.set(q.join(),distance.get(p.join())+1);
 }
}
assert.deepEqual([spans.length,openings.length,bases.length,distance.size],[969,4,91,1064]);
const first=tiles.find(r=>r.role==='floor');
assert.deepEqual(first.at,[3,1,0]);
const control=(id,anchor)=>{
 const support=below(anchor).join();
 const world={seed:180,get:(...p)=>p.join()===support?id:BLOCK.AIR};
 const layer=createPack5ConstructionLayer(world);
 const result=layer.place(surface,anchor,0,variant);
 return {layer,result:{ok:result.ok,reason:result.reason}};
};
const actualFloor=control(BLOCK.STONE,first.at).result,emptyDeck=control(BLOCK.AIR,spans[0]).result;
const backing=control(biome130Block('biome130:006').blockId,below(insets[0]));
const stack=backing.layer.place(surface,insets[0],0,variant);
assert(backing.result.ok);
for(const r of [actualFloor,emptyDeck,stack])assert.equal(r.reason,'Missing world attachment');
const thickness=Object.fromEntries(['moonwoven-glaze','sunburst-encaustic'].map(v=>[v,getPack5Surface(surface,v).parts[0].collisionBoxes[0][4]]));
const report={id,version,builder:frozen.builderHead,sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,site:native.site.id,origin:failure.origin,
  rows:placements.length,surface,variant,support,firstStructuralRow:first.at,firstWorld:first.at.map((v,i)=>v+failure.origin[i]),
  insets,geometryOnly:{fullWallColumnsToFloor:bases.length,interrupted:openings,connectedDeckCells:distance.size,maximumGridDistance:Math.max(...distance.values()),spanAuthority:false},
  physicalControlsOnly:{builtinStone:actualFloor,emptyDeck,windSandstone:backing.result,stackedInset:{ok:stack.ok,reason:stack.reason},thinTopHeights:thickness},
  sourceAfter:createHash('sha256').update(JSON.stringify(b)).digest('hex'),ms:+(performance.now()-start).toFixed(3)};
assert.equal(report.sourceAfter,version);
console.log(JSON.stringify(report,null,2));
