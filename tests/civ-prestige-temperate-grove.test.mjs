import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { BLOCK } from '../src/voxel.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages } from '../src/civilization/placement-stage.mjs';
import { SettlementLayoutRefusal } from '../src/civilization/settlement-fit.mjs';
import { inspectTemperateGrove, inspectTemperateGroveBatch, inspectTerrainPreparationCell } from '../src/civilization/terrain-preparation-protection.mjs';
import { prepareVillageRoad } from '../src/civilization/village-road.mjs';
import { preparePrestigeSettlement, prestigeProposalKind } from '../src/civilization/settlement-prestige.mjs';
import { prepareHillsideReceiver } from '../src/civilization/settlement-hillside.mjs';
import { inspectPrestigeParcelTerrain, preflightPrestigeParcels } from '../src/civilization/settlement-prestige-preflight.mjs';
import { endpointConflict } from '../src/civilization/prestige-road-detour.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
const hash = value => sha(JSON.stringify(value));
const seed = -1828312652, site = { id:'civ:surface-v1:-1828312652:3:-2', classification:'village',
  biome:'temperate', center:[2724,4,-1102] };
const scope = {seed, site:site.id, generator:'mythwrought-world-ascension-v120'};
function archived(directory,pairPin,bankPin,box,ownerCount) {
  const asset = name => readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-20/'+directory+'/'+name,import.meta.url));
  const raw = asset('pair.json'), native = JSON.parse(asset('native.json'));
  assert.equal(sha(raw),pairPin);
  assert.equal(native.pairSha256,sha(raw));
  const {placement,paving,scope,proposal} = JSON.parse(raw), {seed} = scope;
  const {site} = JSON.parse(asset('acquisition.json'));
  assert.equal(hash(site),native.siteSha256);
  assert.equal(site.id,scope.site);
  assert.ok(consecutiveVillageRoadStages(placement,paving,scope));
  const before = openVillagePlacementStage(paving,scope).stage.staged;
  assert.equal(hash(before),bankPin);
  const held = new Set(), reserve = ([x,,z]) => held.add(x+','+z);
  JSON.parse(before.base[0]).edits.forEach(reserve);
  JSON.parse(before.pack2[0]).cells.forEach(reserve);
  for (const bank of ['manual14','pack5','pack3']) {
    if (before[bank].every(v => v === null)) continue;
    for (const row of JSON.parse(before[bank][0]).entries) reserve(row.at);
  }
  proposal.approach.forEach(reserve);
  proposal.road.route.forEach(reserve);
  assert.equal(held.size,ownerCount);
  const [left,right,front,back] = box;
  const reservedAt = (x,y,z) => held.has(x+','+z) || x>=left && x<right && z>=front && z<back;
  const storage = draftVillagePlacementStorage(seed,before);
  const {world,source} = openM2World(storage,planM2WorldChoice(String(seed)));
  assert.equal(source,'primary');
  assert.equal(world.base.generationProfile.generator,scope.generator);
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const image = () => hash([world.save(),world.pack2Snapshot(),world.manual14Layer.snapshot(),
    world.pack5Layer.snapshot(),world.pack3Runtime.serialize()]);
  const original = image();
  const unchanged = () => {
    assert.equal(image(),original);
    assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before);
  };
  return {world,storage,site,reservedAt,before,unchanged};
}

test('Willowfield roundwood is a whole seeded tree, never a generic terrain cut', t => {
  const {world,site,reservedAt,unchanged} = archived('alderglass-catalog/site-2',
    'c474d966990ede6e0b2503e16de6f795ba575fffd928dc667830997c21477a42',
    '4fcc84d1897003d0f9079e149a4e7f04b4b6bee40e783c43bb137c63cbc7c5db',[-2600,-2555,-431,-388],1105);
  const trunk = [-2552,5,-462], probe = () => inspectTemperateGrove(world,site,trunk,reservedAt);
  assert.equal(world.get(...trunk),BLOCK.WOOD);
  assert.equal(inspectTerrainPreparationCell(world,trunk,'cut',{reservedAt}).reason,'district-feature');
  const result = probe();
  assert.ok(result.ok,JSON.stringify(result));
  assert.deepEqual(result.record.origin,[-2552,4,-462]);
  assert.equal(result.record.variant,'roundwood');
  assert.equal(result.record.cells.length,58);
  assert.equal(hash(result.record.cells),'29d404ecbe90481bc8d8001b46524cebe7be22354632525e7c2eae0e04cbdd16');
  const leaf = result.record.cells.find(c => c[3]===BLOCK.LEAVES).slice(0,3);
  const get = world.get.bind(world);
  for (const id of [BLOCK.AIR,BLOCK.STONE]) {
    const changed = t.mock.method(world,'get',(...at)=>at.join()===leaf.join()?id:get(...at));
    assert.equal(probe().reason,'protected-grove-source');
    changed.mock.restore();
  }
  unchanged();
});

test('named Meadowacre Archwood cannot authorize a grove removal', () => {
  const {world,site,reservedAt,unchanged} = archived('thimbleglass-catalog/site-2',
    'edd748423fb80ac7aa77f7e27733ef3bf42a8b94dbc58e1ed0864515b6cfe90b',
    '2f2af543c6855840d1b196bc1fd4ca65a434e888512f3c2384476f08a30a5f6b',[-1086,-1057,-382,-351],416);
  const at = [-1040,12,-402], district = world.base.liveDistrictAt(at[0],at[2]);
  assert.ok(district.archwood.cells.some(row => row.slice(0,3).join()===at.join() && world.get(...at)===row[3]));
  assert.equal(inspectTemperateGrove(world,site,at,reservedAt).reason,'unverified-grove-owner');
  unchanged();
});

test('one source-bound Temperate tree on the Cloverstead snapshot', async t => {
  const inputs = archived('thimbleglass-catalog/site-1',
    '2dafb4d8c2ed71d012a600a1e297a41fca66757acd537db8b404d87fbfb3fe26',
    'e8e10d1ac6b5c6f339bea4f97149d19665c904f5e329d6c7add35651c21d407d',[2734,2763,-1126,-1095],417);
  const {world,storage,reservedAt,before,unchanged} = inputs;
  const leaf = [2728,11,-1091], trunk = [2728,6,-1089];
  const probe = () => inspectTemperateGrove(world,site,leaf,reservedAt);
  await t.test('exact whole source, ordinary cuts unchanged, protected retained road stays refused', () => {
    const result = probe();
    assert.equal(result.ok,true,result.reason);
    assert.equal(result.record.cells.length,53);
    assert.equal(hash(result.record.cells),'b86f9c6171d044e57a58d679377f8c43429dc7fe018105a49638ab0fe609a524');
    assert.equal(inspectTerrainPreparationCell(world,leaf,'cut',{reservedAt}).reason,'district-feature');
    assert.equal(endpointConflict(world,site,[2747,7,-1129],true,reservedAt).reason,'protected-road-endpoint');
    assert.equal(inspectTemperateGrove(world,site,leaf,(x,y,z)=>x===2728&&z===-1089||reservedAt(x,y,z)).reason,'reserved');
    assert.equal(inspectTemperateGrove(world,{...site,biome:'snow'},leaf,reservedAt).ok,false);
    assert.equal(inspectTemperateGrove(world,{...site,id:site.id+'x'},leaf,reservedAt).ok,false);
    assert.equal(inspectTemperateGrove(world,site,leaf,()=>undefined).ok,false);
    unchanged();
  });
  await t.test('foreign sources, edits, ambiguity and diagonal water refuse before a write', t => {
    const district = world.base.liveDistrictAt(2728,-1091);
    const tree = district.trees.find(row => row.origin.join() === '2728,5,-1089');
    const view = overrides => new Proxy(world.base,{get(base,key) {
      if (Object.hasOwn(overrides,key)) return overrides[key];
      return typeof base[key] === 'function' ? base[key].bind(base) : base[key];
    }});
    for (const extra of [{trees:[...district.trees,tree]},{court:{cells:[trunk]}},
        {trees:[{...tree,cells:tree.cells.slice(1)}]}]) {
      const fake = {...district,...extra};
      const proxy = new Proxy(world,{get:(w,k) => k==='base'?view({liveDistrictAt:()=>fake}):w[k]});
      assert.equal(inspectTemperateGrove(proxy,site,leaf,reservedAt).ok,false);
    }
    const get = world.get.bind(world);
    const water = t.mock.method(world,'get',(x,y,z)=>x===2727&&y===5&&z===-1092 ? 76 : get(x,y,z));
    assert.equal(probe().reason,'protected-grove-water');
    water.mock.restore();
    const has = world.edits.has.bind(world.edits);
    const edit = t.mock.method(world.edits,'has',key=>key===trunk.join()||has(key));
    assert.equal(probe().reason,'saved-edit');
    edit.mock.restore();
    unchanged();
  });

  // Controlled two-cell load on real terrain, not a Hedgerill pose or a catalog claim.
  // Use the unmodified frozen Builder placement engine and a real native short road.
  if (!process.env.MYTHWROUGHT_BUILDER) {
    await t.test('detached native transaction', {skip:'Set MYTHWROUGHT_BUILDER to the pinned Builder checkout'});
    return;
  }
  const path = resolve(process.env.MYTHWROUGHT_BUILDER,'src/building-pool/unified/placement.mjs');
  assert.equal(sha(readFileSync(path)),'7ce2e2292fda0378a7b41e5a7ee38b7afdea91f0eb53d7126c40b0aea3931412');
  const {createPlacementContract,planBuildingPlacement} = await import(pathToFileURL(path));
  const id = 'control:grove', placements = [0,1].map(z=>({at:[0,0,z],role:'foundation',asset:'live:stone'}));
  const blueprint = {id,biome:'temperate',footprint:{width:1,depth:2,height:3},placements,walkable:[[0,1,0],[0,1,1]]};
  const original = { canonicalId:id,sourceVersion:hash(blueprint) };
  const placement = createPlacementContract({...original,dimensions:[1,3,2],orientations:[0],foundations:[[0,0],[0,1]],
    entrances:[{at:[0,1,0],facing:'north',road:true}],surfaceKinds:['temperate'],maxSurfaceRise:1,
    maxFoundationDepth:1,maxFoundationCells:2,setbacks:0});
  const catalog = {get:key=>key===id?{...original,biome:'temperate',settlements:['village'],placement}:null,
    loadBlueprint:key=>key===id?blueprint:null,planPlacement:(key,pose,ports)=>planBuildingPlacement(placement,pose,ports)};
  const buildHearthsDoorSuccessor = original => ({original,staticPlacements:placements,doors:[]});
  const route = [[2728,5,-1093],[2728,5,-1094],[2728,5,-1095]];
  const road = prepareVillageRoad(world,{site,route,reserved:(x,z)=>reservedAt(x,0,z)});
  assert.ok(road?.cells.length);
  const proposal = {kind:prestigeProposalKind,scope,beforeSha256:hash(before),original,
    pose:{origin:[2728,6,-1090],turns:0},approach:[[2728,6,-1091],[2728,5,-1092],route[0]],
    road:{route,cells:road.cells},temperateTreeAt:trunk};
  const run = (props={},overrides={}) => preparePrestigeSettlement({...inputs,catalog,buildHearthsDoorSuccessor,
    proposal:{...proposal,...props},...overrides});
  await t.test('three complete Cloverstead trees stage as one placement and paving or none',async t=>{
    // Small test-only load, same original doorway and road, three real seeded roots.
    const load = [[11,0,0],[11,0,1],[0,0,1],[11,0,12]].map(at=>({...placements[0],at}));
    const bp = {...blueprint,footprint:{width:12,height:3,depth:13},placements:load,walkable:[[11,1,0],[11,1,1]]};
    const version = {canonicalId:id,sourceVersion:hash(bp)};
    const contract = createPlacementContract({...version,dimensions:[12,3,13],orientations:[0],
      foundations:load.map(({at:[x,,z]})=>[x,z]),entrances:[{at:[11,1,0],facing:'north',road:true}],
      surfaceKinds:['temperate'],maxSurfaceRise:2,maxFoundationDepth:2,maxFoundationCells:4,setbacks:0});
    const request = { ...proposal,original:version,pose:{origin:[2717,6,-1090],turns:0},
      temperateTreeContacts:[[2728,6,-1089],[2717,6,-1089],[2728,6,-1078]] };
    delete request.temperateTreeAt;
    const withContract = placement=>({get:key=>key===id?{...catalog.get(id),...version,placement}:null,
      loadBlueprint:key=>key===id?bp:null,planPlacement:(_,pose,ports)=>planBuildingPlacement(placement,pose,ports)});
    const stage = overrides=>preparePrestigeSettlement({...inputs,proposal:request,catalog:withContract(contract),
      buildHearthsDoorSuccessor:original=>({original,staticPlacements:load,doors:[]}),...overrides});
    const accepted = await stage();
    assert.ok(accepted.ok,JSON.stringify(accepted).slice(0,300));
    const record = JSON.parse(accepted.planBytes), grove=record.temperateTree;
    assert.deepEqual(grove.trees.map(row=>row.at),request.temperateTreeContacts);
    assert.deepEqual(grove.trees.map(row=>row.count),[53,58,65]);
    assert.equal(new Set(grove.cells.map(c=>c.slice(0,3).join())).size,176);
    assert.ok(consecutiveVillageRoadStages(accepted.placement,accepted.paving,scope));
    const placed = openVillagePlacementStage(accepted.placement,scope).stage;
    const paved = openVillagePlacementStage(accepted.paving,scope).stage;
    assert.deepEqual(placed.before,before);
    assert.deepEqual(paved.before,placed.staged);
    assert.deepEqual(paved.road,road.cells);
    const edits = new Map(JSON.parse(paved.staged.base[0]).edits.map(([x,y,z,id])=>[[x,y,z].join(),id]));
    const stone = new Set(request.temperateTreeContacts.map(at=>at.join()));
    for (const {x,z,fromY,toYExclusive} of record.foundation)
      for(let y=fromY;y<toYExclusive;y++) stone.add([x,y,z].join());
    for (const [x,y,z,id] of grove.cells) {
      const key = [x,y,z].join();
      assert.equal(world.get(x,y,z),id);
      assert.equal(edits.get(key),stone.has(key)?BLOCK.STONE:BLOCK.AIR);
    }
    unchanged();
    t.diagnostic(JSON.stringify({plan:accepted.planSha256,placement:sha(accepted.placement),paving:sha(accepted.paving),
      before:hash(before),after:hash(paved.staged),treeCells:grove.cells.length,pavers:paved.road.length}));
    const shallow = await stage({catalog:withContract(createPlacementContract({...contract,maxFoundationDepth:1}))});
    assert.equal(shallow.state,'foundation-depth');
    assert.equal(shallow.placement,undefined);
    // The 226-cell cap is per transaction, even for unrelated complete owners.
    const over = inspectTemperateGroveBatch(world,site,[trunk,[2728,7,-1034]],reservedAt);
    assert.equal(over.reason,'grove-budget',JSON.stringify(over.at));
    assert.equal(over.record,undefined);
    // A stale member of the last tree invalidates the entire issued plan.
    const last = grove.cells.at(-1).slice(0,3);
    const denied = await stage({expectedPlanBytes:accepted.planBytes,
      reservedAt:(x,y,z)=>[x,y,z].join()===last.join()||reservedAt(x,y,z)});
    assert.equal(denied.state,'reserved');
    assert.equal(denied.placement,undefined);
    assert.equal(denied.paving,undefined);
    unchanged();
    // Force a native write failure after the first two complete trees.
    let clears=0;
    const set=Pack2LiveWorld.prototype.set;
    t.mock.method(Pack2LiveWorld.prototype,'set',function(x,y,z,id,...rest) {
      assert.notEqual(this,world);
      if (id===BLOCK.AIR && ++clears===112) return false;
      return set.call(this,x,y,z,id,...rest);
    });
    const rejected=await stage({expectedPlanBytes:accepted.planBytes});
    assert.equal(clears,112);
    assert.match(rejected.reason,/Grove removal refused/);
    assert.equal(rejected.placement,undefined);
    assert.equal(rejected.paving,undefined);
    unchanged();
  });
  await t.test('automatic grove discovery uses one refused contact only and leaves staging opt-in', async t=>{
    const row = catalog.get(id);
    const inputs = {world,site,catalog,blueprint,canonicalId:id,reservedAt,pose:proposal.pose,
      approach:proposal.approach,deferredRoad:proposal.road,prestige:true,preflight:true};
    const check = overrides => inspectPrestigeParcelTerrain({...inputs,...overrides});
    const first = check();
    assert.deepEqual(first.projected,prepareHillsideReceiver(inputs));
    assert.deepEqual(first.projected.inspection.conflicts[0].writeAt,trunk);
    const found = first.treeProjection;
    assert.ok(found,JSON.stringify(first.projected.inspection.conflicts.slice(0,3)));
    assert.equal(hash(found.temperateTree.cells),'b86f9c6171d044e57a58d679377f8c43429dc7fe018105a49638ab0fe609a524');
    assert.deepEqual(found.temperateTree.at,trunk);
    const explicit = check({temperateTreeAt:trunk});
    assert.deepEqual(explicit,{projected:prepareHillsideReceiver({...inputs,temperateTreeAt:trunk})});
    assert.deepEqual(explicit.projected.inspection,found);
    assert.equal(check({temperateTreeAt:leaf}).projected.reason,'unrelated-grove');
    assert.equal(check({temperateTreeAt:leaf}).treeProjection,undefined);
    for (const [a,b] of [[2728,-1095],[2728,-1091],[2728,-1089]]) {
      const denied = {...inputs,reservedAt:(x,y,z)=>x===a&&z===b||reservedAt(x,y,z)};
      assert.deepEqual(check(denied),{projected:prepareHillsideReceiver(denied)});
    }
    // The entrance moves back one block, putting the trunk in the first
    // exterior body column only. The road and all other controls are fixed.
    const lane = check({pose:{origin:[2728,6,-1088],turns:0}, approach:[trunk,[2728,6,-1090],...proposal.approach]});
    assert.deepEqual(lane.projected.inspection.conflicts[0].writeAt,trunk);
    assert.ok(!lane.projected.inspection.mountCells.some(p=>p.join()===trunk.join()));
    assert.deepEqual(lane.treeProjection?.temperateTree.at,trunk);
    // High canopy is charged to the normal cut-depth guard before its
    // source can be inspected. Retry only the actual occupied voxel.
    const tall = createPlacementContract({...placement,dimensions:[1,6,1],foundations:[[0,0]]});
    const top = [2728,11,-1090];
    const roof = check({blueprint:{...blueprint,footprint:{width:1,height:6,depth:1},walkable:[[0,1,0]],
        placements:[placements[0],{at:[0,5,0],role:'roof'}]},
      catalog:{get:()=>({...row,placement:tall}),planPlacement:(key,pose,ports)=>planBuildingPlacement(tall,pose,ports)}});
    assert.equal(roof.projected.inspection.conflicts[0].reason,'prestige-cut-depth');
    assert.deepEqual(roof.treeProjection?.temperateTree.at,top);
    // One controlled footprint spans the two recorded real roots. Its
    // second obstruction cannot be traded for clearing just the first tree.
    assert.equal(world.get(2695,8,-1089),BLOCK.WOOD);
    const wide = createPlacementContract({...placement,dimensions:[34,3,2],foundations:[[33,0],[33,1]],
      entrances:[{at:[33,1,0],facing:'north',road:true}]});
    const second = { ...inputs, pose:{origin:[2695,6,-1090],turns:0},
      blueprint:{...blueprint,footprint:{...blueprint.footprint,width:34},walkable:[[33,1,0],[33,1,1]],
        placements:[...placements.map(p=>({...p,at:[33,0,p.at[2]]})),{at:[0,2,1],role:'support'}]},
      catalog:{get:()=>({...row,placement:wide}),planPlacement:(key,pose,ports)=>planBuildingPlacement(wide,pose,ports)} };
    const both = prepareHillsideReceiver(second);
    assert.deepEqual(both.inspection.conflicts[0].writeAt,trunk);
    assert.ok(both.inspection.conflicts.some(c=>c.writeAt?.join()==='2695,8,-1089'));
    assert.deepEqual(check(second),{projected:both});
    // A clean control projection uses the same two cells with the entire
    // source omitted from get() only. No public stage, edits or profile.
    const shape = new Set(found.temperateTree.cells.map(a=>a.slice(0,3).join()));
    const read = world.get.bind(world);
    const clear = t.mock.method(world,'get',(x,y,z)=>shape.has([x,y,z].join())?BLOCK.AIR:read(x,y,z));
    const plain = prepareHillsideReceiver(inputs);
    assert.equal(plain.ok,true);
    assert.equal(JSON.stringify(check()),JSON.stringify({projected:plain}));
    clear.mock.restore();
    // Public preflight still rejects the synthetic control source.
    const rejected = await preflightPrestigeParcels({...inputs,storage,original,beforeSha256:proposal.beforeSha256,
      reviewedParcels:[{id:'control',pose:proposal.pose,approach:proposal.approach,road:proposal.road,roadAnchor:route.at(-1)}]});
    assert.equal(rejected.state,'exact-placement-contract-required');
    unchanged();
  });
  await t.test('explicit multi-tree contacts require whole distinct trees and an actual occupied load',t=>{
    // Existing two Cloverstead roots, original three-point road. A control
    // floor high enough to hit both trunks leaves this entrance too high.
    const contacts = [[2728,8,-1089],[2695,8,-1089]];
    const at = [[33,0,0],[33,0,1],[0,0,1]];
    const plan = createPlacementContract({...placement,dimensions:[34,3,2],foundations:at.map(([x,,z])=>[x,z]),
      entrances:[{at:[33,1,0],facing:'north',road:true}],maxFoundationDepth:3,maxSurfaceRise:3,maxFoundationCells:8});
    const bp = {...blueprint,footprint:{width:34,height:3,depth:2},walkable:[[33,1,0],[33,1,1]],
      placements:at.map(p=>({...placements[0],at:p}))};
    const input = {world,site,blueprint:bp,canonicalId:id,reservedAt,pose:{origin:[2695,8,-1090],turns:0},
      approach:proposal.approach,deferredRoad:proposal.road,temperateTreeContacts:contacts,
      catalog:{get:()=>({...catalog.get(id),placement:plan}),planPlacement:(key,pose,ports)=>planBuildingPlacement(plan,pose,ports)}};
    const inspect = overrides=>inspectPrestigeParcelTerrain({...input,...overrides}).projected;
    const both = inspect(), record = both.inspection?.temperateTree;
    assert.ok(record,both.reason);
    assert.equal(record.cells.length,118);
    assert.deepEqual(record.trees.map(t=>t.at),contacts);
    assert.equal(both.ok,false);
    assert.ok(both.inspection.conflicts.some(c=>c.kind==='approach'));
    assert.equal(inspect({temperateTreeContacts:[contacts[0],contacts[0]]}).reason,'duplicate-grove');
    assert.equal(inspect({temperateTreeAt:trunk}).reason,'unsupported-grove-receiver');
    assert.equal(inspect({temperateTreeContacts:[contacts[0],leaf]}).reason,'unrelated-grove');
    assert.equal(inspect({temperateTreeContacts:[...contacts,...contacts]}).reason,'unsupported-grove-receiver');
    unchanged();
  });
  await t.test('an incomplete or reserved last owner cannot yield a partial removal',async t=>{
    const contacts = [[2728,8,-1089],[2695,8,-1089]];
    const set = t.mock.method(Pack2LiveWorld.prototype,'set',()=>assert.fail('unexpected write'));
    const other = world.base.liveDistrictAt(2695,-1089).trees.find(tree=>tree.origin.join()==='2695,7,-1089');
    const tip = other.cells.find(row=>row[3]===BLOCK.LEAVES).slice(0,3);
    const denied = inspectTemperateGroveBatch(world,site,contacts,(x,y,z)=>[x,y,z].join()===tip.join()||reservedAt(x,y,z));
    assert.equal(denied.reason,'reserved');
    assert.deepEqual(denied.at,tip);
    assert.equal(denied.record,undefined);
    const get = world.get.bind(world);
    const changed = t.mock.method(world,'get',(...at)=>at.join()===tip.join()?BLOCK.AIR:get(...at));
    const incomplete = inspectTemperateGroveBatch(world,site,contacts,reservedAt);
    changed.mock.restore();
    assert.equal(incomplete.reason,'protected-grove-source');
    assert.equal(incomplete.record,undefined);
    assert.equal(set.mock.callCount(),0);
    unchanged();
  });
  await t.test('default, unrelated canopy, stale banks and modified replay fail closed', async () => {
    assert.equal((await run({temperateTreeAt:undefined})).ok,false);
    assert.equal((await run({temperateTreeAt:leaf})).state,'unrelated-grove');
    assert.equal((await run({},{reservedAt:(x,y,z)=>x===2728&&z===-1095 || reservedAt(x,y,z)})).state,'protected-road-endpoint');
    assert.equal((await run({beforeSha256:'0'.repeat(64)})).state,'wrong-prestige-before-image');
    const foreign = {...catalog,loadBlueprint:()=>({...blueprint,id:'other'})};
    assert.equal((await run({},{catalog:foreign})).state,'wrong-prestige-source');
    const changedPlan = {...catalog,planPlacement:(...args)=>({...catalog.planPlacement(...args),sourceVersion:'f'.repeat(64)})};
    assert.equal((await run({},{catalog:changedPlan})).state,'different-grove-placement');
    const result = await run({},{expectedPlanBytes:'{}'});
    assert.equal(result.state,'different-prestige-replay',JSON.stringify(result).slice(0,230));
    unchanged();
  });
  await t.test('the draft rechecks owners before clearing a single cell',async t=>{
    let stale = false, writes = 0;
    const set = Pack2LiveWorld.prototype.set;
    t.mock.method(Pack2LiveWorld.prototype,'set',function(...args) {
      writes++;
      return set.apply(this,args);
    });
    const result = await run({},{
      buildHearthsDoorSuccessor(original) { stale = true; return buildHearthsDoorSuccessor(original); },
      reservedAt:(x,y,z)=>stale && x===2728 && y===11 && z===-1091 || reservedAt(x,y,z),
    });
    assert.match(result.reason,/stale-hillside/);
    assert.equal(writes,0);
    unchanged();
  });
  await t.test('injected post-clearance failure discards the entire placement draft',async t=>{
    let removed = 0;
    const set = Pack2LiveWorld.prototype.set;
    t.mock.method(Pack2LiveWorld.prototype,'set',function(x,y,z,id,...rest) {
      assert.notEqual(this,world);
      if(id===BLOCK.AIR) removed++;
      if(id===BLOCK.STONE && x===2728 && z===-1090) throw new SettlementLayoutRefusal('injected-mount-failure');
      return set.call(this,x,y,z,id,...rest);
    });
    const result = await run();
    assert.equal(result.reason,'injected-mount-failure',JSON.stringify(result).slice(0,240));
    assert.equal(removed,53);
    unchanged();
  });
  await t.test('a late road reservation discards the mounted draft and its tree edits',async t=>{
    let mounted = false;
    const set = Pack2LiveWorld.prototype.set;
    t.mock.method(Pack2LiveWorld.prototype,'set',function(x,y,z,id,...rest) {
      assert.notEqual(this,world);
      const ok = set.call(this,x,y,z,id,...rest);
      if (ok && x===2728 && y===6 && z===-1090 && id===BLOCK.STONE) mounted=true;
      return ok;
    });
    const result = await run({},{reservedAt:(x,y,z)=>mounted && x===2728 && z===-1094 || reservedAt(x,y,z)});
    assert.ok(mounted);
    assert.match(result.reason,/Hillside deferred road refused/);
    assert.equal(result.placement,undefined);
    assert.equal(result.paving,undefined);
    unchanged();
  });
  await t.test('issued detached placement and paving reopen, original six banks remain pristine',async()=>{
    const result = await run();
    assert.equal(result.ok,true,JSON.stringify(result).slice(0,240));
    const record = JSON.parse(result.planBytes);
    assert.equal(record.temperateTree.cells.length,53);
    assert.equal(record.cuts.length,0);
    const truncated = structuredClone(record);
    truncated.temperateTree.cells.pop();
    assert.equal((await run({},{expectedPlanBytes:JSON.stringify(truncated)})).state,'different-prestige-replay');
    assert.ok(consecutiveVillageRoadStages(result.placement,result.paving,scope));
    const staged = openVillagePlacementStage(result.placement,scope).stage;
    assert.deepEqual(staged.before,before);
    const edits = new Map(JSON.parse(staged.staged.base[0]).edits.map(([x,y,z,id])=>[[x,y,z].join(),id]));
    for (const [x,y,z] of record.temperateTree.cells)
      assert.equal(edits.get([x,y,z].join()),[x,y,z].join()===trunk.join()?BLOCK.STONE:BLOCK.AIR);
    unchanged();
  });
});
