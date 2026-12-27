// Compare the signed source coordinates with the mounted world, including
// physical overlays that mask the raw world value. Drawn frames are a separate gate.
import assert from 'node:assert/strict';
import {physicalRegionAt} from '../../src/world-height.mjs';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {readOrdinaryPlacementReceipts} from '../../tests/helpers/civ-ordinary-service-ledger.mjs';
import {forestRows} from './shop-cohort-native.mjs';
import {bankPins,sha} from './shop-cohort-roles.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';

const same=assert.deepStrictEqual;
function request(job){
  const {input,role,pins,plot,scope,expected}=job,forge=role==='blacksmith';
  const row=forestRows[forge?0:1],source=JSON.parse(input.sourceBytes),pair=JSON.parse(input.pairBytes);
  same([role,plot.canonicalId,plot.sourceVersion,plot.turns,source.id,sha(input.sourceBytes)],
    [row.occupation,row.canonicalId,row.sourceVersion,0,row.producerId??row.canonicalId,row.sourceVersion]);
  same([sha(input.pairBytes),sha(input.nativeBytes),sha(pair.placement),sha(pair.paving)],
    [pins.pair,pins.native,...expected],'Changed retained source stages');
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const {stage}=openVillagePlacementStage(pair.paving,scope),{plots,staged}=stage;
  same(plots,[plot]);same(bankPins(staged),job.banks);
  const local=forge?originalModuleStaticPlacements(source,row.sourceVersion).map(q=>q.at):
    source.voxels.map(({x,y,z})=>[x,y,z]);
  const sourceAt=local.map(at=>at.map((v,i)=>v+plot.origin[i])),road=stage.road.map(r=>r.at);
  same(road,job.road);
  const cells=[...sourceAt,...road],seen=new Set(cells.map(p=>p.join()));
  assert.equal(seen.size,cells.length,'Duplicate source cell or paver');
  // Assembly-owned doors need not be source voxels. Include every other edited
  // cell as well, even for explicit air, terrain footings and cleared approach.
  const add=at=>{if(!seen.has(at.join())){seen.add(at.join());cells.push(at);}};
  const manual=JSON.parse(staged.manual14[0]);
  const fittings=manual.state?manual.state.pages.flatMap(p=>p.changes):manual.entries;
  for(const r of fittings)add(r.at);
  for(const r of JSON.parse(staged.pack3[0])?.entries??[])add(r.at);
  for(const r of JSON.parse(staged.pack5[0]).entries)add(r.slice(0,3));
  for(const r of JSON.parse(staged.pack2[0]).cells)add(r.slice(0,3));
  for(const r of JSON.parse(staged.base[0]).edits)add(r.slice(0,3));
  return {cells,n:local.length,pavers:stage.road,scope,paving:pair.paving,banks:job.banks,
    receipt:{placementSha256:expected[0],pavedStageSha256:expected[1],plots}};
}

function geometry(q,receipt,storage,rows){
  same(receipt,q.receipt,'Different retained A placement receipt');
  const banks=bankPins(storage);
  same(banks,q.banks,'Changed A construction bank');
  const leaves=new Map(JSON.parse(storage.pack2[0]).cells.map(([x,y,z,id,state])=>{
    assert.equal(id,state.id);return [[x,y,z].join(),state];
  }));
  assert.equal(rows.length,q.cells.length,'Incomplete Forest readback');
  const records=rows.map(([at,owner,raw,block,m,p3,p5],i)=>{
    same(at,q.cells[i]);
    assert.equal(owner,physicalRegionAt(...at).key,'Wrong physical mesh owner');
    assert(Number.isSafeInteger(raw)&&Number.isSafeInteger(block));
    assert.equal(block,m?.numericId??p3?.id??raw,'Changed effective block');
    const p2=leaves.get(at.join())??null;
    if(p2)assert.equal(raw,p2.id,'Pack 2 physical ID differs from signed bank');
    if(m)same(m.at,at);
    if(p3)same(p3.at,at);
    if(i<q.n)assert(block!==0||p5,'Empty source cell');
    return {at,owner,raw,block,pack2:p2,manual14:m&&[m.asset,m.numericId,m.sourcePack,m.orientation,m.variant??null,
      m.supportAt??null,m.supports],pack3:p3&&[p3.asset,p3.id,p3.yaw,p3.authoredRoof??null],
      pack5:p5&&[p5.symbolicId,p5.rotation,p5.variant,p5.anchor]};
  });
  const source=records.slice(0,q.n),road=records.slice(q.n,q.n+q.pavers.length);
  for(const [i,p] of road.entries())same([p.at,p.raw,p.block,p.pack2],[q.pavers[i].at,71,71,q.pavers[i].state]);
  return {receipt,banks,owners:[...new Set(source.map(r=>r.owner))].sort(),source,road,extras:records.slice(q.n+road.length)};
}

export async function forestGeometry(job){
  const q=request(job);
  return inspectSavedVillageStage(q.paving,(world,storage)=>{
    if(storage.pack3[0]!==null)assert(world.pack3Runtime,'Missing authored Pack 3 layer');
    for(const [x,y,z,,state] of JSON.parse(storage.pack2[0]).cells)same(world.getPack2State(x,y,z),state);
    const rows=q.cells.map(at=>{
      const m=world.manual14Layer.get(at),p3=world.pack3Runtime?.get(at),p5=world.pack5Layer.cell(at),raw=world.get(...at);
      return [at,physicalRegionAt(...at).key,raw,m?.numericId??p3?.id??raw,m??null,p3??null,p5??null];
    });
    return geometry(q,q.receipt,storage,rows);
  },{allowCompactPack1:true});
}

export async function readForestGeometry(page,job){
  const q=request(job),receipt=await readOrdinaryPlacementReceipts(page,q.scope);
  // Send only coordinates and storage scope. No anticipated owner, block, anchor,
  // orientation or occupancy is sent to the installed app. Pack 2 state comes
  // from the saved bank, checked against both real block hooks above.
  const {banks,rows}=await page.evaluate(async ({cells,seed,generator,fenced})=>{
    const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
    const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const t=window.__mythwroughtTest,p=t.fourBiomeProfile();
    if(p.seed!==seed||p.generator!==generator)throw Error('Different mounted Forest A world');
    const banks=readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3:true,includeConstructionFence:fenced});
    const rows=t.frontierFormationResidency(cells).map(({cell:at,key,value})=>{
      const m=t.manual14Block(...at);
      return [at,key,value,t.block(...at),m&&{at:m.at,asset:m.asset,numericId:m.numericId,sourcePack:m.sourcePack,
        orientation:m.orientation,variant:m.variant,supportAt:m.supportAt,supports:m.supports},t.pack3Block(...at),t.pack5Block(...at)];
    });
    return {banks,rows};
  },{cells:q.cells,seed:q.scope.seed,generator:q.scope.generator,fenced:Object.hasOwn(q.banks,'constructionFence')});
  return geometry(q,receipt,banks,rows);
}

export function assertForestGeometry(expected,observed){
  for(const k of ['source','road','extras']){
    assert(expected[k].length&&observed[k].length===expected[k].length,'Wrong Forest '+k+' size');
    for(const [i,r] of expected[k].entries())same(observed[k][i],r,'Changed Forest '+k+' at '+r.at.join());
  }
  same(observed,expected,'Different Forest A geometry or owners');
  return sha(expected);
}
