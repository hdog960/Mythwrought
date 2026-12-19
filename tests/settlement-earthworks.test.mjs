import assert from 'node:assert/strict';
import test from 'node:test';
import { planSettlementEarthworks, settlementEarthworksColumn } from '../src/civilization/settlement-earthworks.mjs';

const region = { minX: -120, maxX: 120, minZ: -120, maxZ: 120 };
const readColumn = (x, z) => ({ topY: 11 + (Math.floor(Math.abs(x)/3)%4===0 ? 1 : Math.floor(Math.abs(x)/3)%4===2 ? -1 : 0), cap: 272, subsoil: 278, biome: 'snow' });
const readCell = (x, y, z) => {
  const {topY, cap, subsoil} = readColumn(x,z);
  return y > topY ? 0 : y === topY ? cap : subsoil;
};
const input = { seed: 309, generator: 'mythwrought-world-ascension-v120',
  site: 'civ:surface-v1:309:0:0', biome: 'snow', center: [0,0], region,
  lotSize: [8,8], readColumn, readCell, permits: () => true };

for (const classification of ['village','town','city']) test(classification + ' real cells support roads and parcels', () => {
  const plan = planSettlementEarthworks({...input, classification});
  assert.equal(plan.ok,true,plan.reason);
  assert.ok(plan.metrics.fillCells && plan.metrics.cutCells);
  const read = settlementEarthworksColumn(plan, {seed:input.seed,generator:input.generator});
  const top = ([x,z]) => {
    const column=read(x,z);
    const get=y=>column?.get(y) ?? readCell(x,y,z);
    let y=16;
    while (get(y)===0) y--;
    assert.equal(get(y),272);
    assert.notEqual(get(y-1),0);
    assert.equal(get(y+1),0);
    assert.equal(get(y+2),0);
    return y;
  };
  for (const road of plan.roads) for (const point of road.cells) assert.equal(top(point),plan.targetY);
  for (const lot of plan.lots) {
    assert.equal(top(lot.door),plan.targetY);
    const [x,z]=lot.approach[0];
    assert.ok(plan.roads.some(r=>r.cells.some(p=>Math.abs(p[0]-x)+Math.abs(p[1]-z)===1)));
    assert.ok(lot.approach.every(p=>top(p)===plan.targetY));
  }
});

test('order independence, class scaling, off-patch identity and a fail-closed source mask', () => {
  const plans = ['village','town','city'].map(classification=>planSettlementEarthworks({...input,classification}));
  assert.ok(plans.every(p=>p.ok));
  assert.ok(plans[0].lots.length<plans[1].lots.length && plans[1].lots.length<plans[2].lots.length);
  assert.ok(plans[0].roads.length<plans[1].roads.length && plans[1].roads.length<plans[2].roads.length);
  const [plan]=plans;
  const first=settlementEarthworksColumn(plan,input);
  const second=settlementEarthworksColumn(planSettlementEarthworks({...input,classification:'village'}),input);
  assert.equal(first(-100,-100),undefined);
  const values=(reader,[x,z,writes])=>writes.map(([y])=>reader(x,z).get(y));
  assert.deepEqual(plan.changes.map(row=>values(first,row)),
    plan.changes.toReversed().map(row=>values(second,row)).reverse());
  const [x,z]=plan.changes[0];
  const blocked=planSettlementEarthworks({...input,classification:'village',permits:(a,_y,b)=>a!==x||b!==z});
  assert.equal(blocked.ok,false);
  assert.equal(blocked.reason,'protected-cell');
  assert.throws(()=>settlementEarthworksColumn(plan,{...input,seed:0}),/identity/);
});

test('a private profile saves and reopens through the exact source pin', async () => {
  const {createHash}=await import('node:crypto');
  const {saveM2World,openM2World,planM2WorldChoice}=await import('../src/manual-biomes/m2-runtime-bridge.mjs');
  const {fourRegionProfile}=await import('../src/manual-biomes/profile-world.mjs');
  const {BIOME_PROFILE_SUFFIX,bindNewAuthoredTerrainSlot}=await import('../src/manual-biomes/profile-storage.mjs');
  const {saveFingerprint}=await import('../src/persistence.mjs');
  const {worldSlotKey}=await import('../src/seeds.mjs');
  const {openSettlementEarthworksSource}=await import('../src/civilization/settlement-earthworks-preview.mjs');
  const seed=179, generator='mythwrought-world-ascension-v1';
  const geometry={...input,seed,generator,site:'civ:surface-v1:179:0:0',classification:'village'};
  const plan=planSettlementEarthworks({...geometry,
    readColumn:()=>({topY:11,cap:272,subsoil:278,biome:'snow'}),
    readCell:(_x,y)=>y>11?0:y===11?272:278});
  assert.deepEqual(plan.changes,[]);
  const sha=createHash('sha256').update(JSON.stringify(plan)).digest('hex');
  await assert.rejects(openSettlementEarthworksSource(plan,'0'.repeat(64)),/digest/);
  const terrain=await openSettlementEarthworksSource(plan,sha);
  const makeStorage=rows=>{
    const bytes=new Map(rows);
    return {bytes,get length(){return bytes.size;},key:i=>[...bytes.keys()][i]??null,
      getItem:key=>bytes.get(key)??null,setItem:(key,value)=>bytes.set(key,value),removeItem:key=>bytes.delete(key)};
  };
  const raw=JSON.stringify(fourRegionProfile(seed,generator));
  const profile=JSON.stringify({version:1,raw,checksum:saveFingerprint(raw)});
  const key=worldSlotKey(seed)+BIOME_PROFILE_SUFFIX;
  const unmodified=makeStorage([[key,profile],[key+'-journal',profile]]);
  const control=openM2World(unmodified,planM2WorldChoice(String(seed)));
  const trial=makeStorage(unmodified.bytes);
  bindNewAuthoredTerrainSlot(trial,terrain,()=>true);
  const selected=planM2WorldChoice(String(seed));
  assert.throws(()=>openM2World(trial,selected),/source does not match/);
  const warm=openM2World(trial,selected,{authoredTerrain:terrain});
  assert.deepEqual(warm.world.save(),control.world.save());
  assert.equal(saveM2World(trial,warm.world,{select:false}).ok,true);
  const detached=makeStorage(trial.bytes);
  assert.throws(()=>openM2World(detached,selected),/source does not match/);
  const cold=openM2World(detached,selected,{authoredTerrain:terrain});
  assert.equal(cold.source,'primary');
  assert.deepEqual(cold.world.save(),warm.world.save());
  const {withVillagePlacementOwner}=await import('../src/civilization/placement-owner.mjs');
  assert.deepEqual(await withVillagePlacementOwner({storage:detached,isolated:false,
    scope:{site:geometry.site,seed,generator},verifyWriteAuthority(){throw Error('unexpected write authority');},
    locks:{request(){throw Error('unexpected lease');}}},()=>{}),{ok:false,state:'earthworks-preview-only'});
  assert.deepEqual([...unmodified.bytes],[[key,profile],[key+'-journal',profile]]);
});

test('a nonempty Village terrain pin survives a changed stock offer and cold chunk reads', async t => {
  const { createHash } = await import('node:crypto');
  const { openSettlementCatalogOffer } = await import('../src/civilization/settlement-catalog-offer.mjs');
  const { openSettlementEarthworksSource } = await import('../src/civilization/settlement-earthworks-preview.mjs');
  const { openM2World, planM2WorldChoice, saveM2World } = await import('../src/manual-biomes/m2-runtime-bridge.mjs');
  const { BIOME_PROFILE_SUFFIX, bindNewAuthoredTerrainSlot } = await import('../src/manual-biomes/profile-storage.mjs');
  const { fourRegionProfile } = await import('../src/manual-biomes/profile-world.mjs');
  const { authoredTerrainSlotKey, saveFingerprint } = await import('../src/persistence.mjs');
  const { worldSlotKey } = await import('../src/seeds.mjs');
  const { BLOCK, CHUNK_SIZE, chunkWindow } = await import('../src/voxel.mjs');
  const seed = 180, generator = 'mythwrought-world-ascension-v1';
  const site = { id: 'civ:surface-v1:180:4:-2', biome: 'temperate', classification: 'village' };
  const sourceVersion = 'a'.repeat(64);
  const catalogRows = Array.from({ length: 7 }, (_, index) => {
    const canonicalId = 'fixture-' + index;
    return { canonicalId, sourceVersion, category: 'house', size: 'small', biome: site.biome,
      settlements: ['village'], placement: { canonicalId, sourceVersion } };
  });
  const liveOffer = count => openSettlementCatalogOffer({
    catalog: { query: () => catalogRows.slice(0, count), get: id => catalogRows.slice(0, count).find(row => row.canonicalId === id),
      planPlacement: () => assert.fail('The offer must not prepare terrain') },
    site, isGeographicallyEligible: () => true,
  });
  const chosen = count => liveOffer(count).candidates(0, [], 1)[0].canonicalId;
  assert.equal(chosen(6), 'fixture-1');

  // Use deterministic engineering terrain at the stock offer's exact site.
  // This does not approve or modify the already reviewed seed-180 Village.
  const center = [3216, -1104];
  const planInput = { seed, generator, site: site.id, classification: site.classification, biome: site.biome,
    center, region: { minX: 3072, minZ: -1536, maxX: 3840, maxZ: -768 }, lotSize: [8, 8],
    readColumn: (x, z) => ({ ...readColumn(x - center[0], z - center[1]), cap: BLOCK.GRASS, subsoil: BLOCK.DIRT, biome: site.biome }),
    readCell: (x, y, z) => {
      const { topY } = readColumn(x - center[0], z - center[1]);
      return y > topY ? BLOCK.AIR : y === topY ? BLOCK.GRASS : BLOCK.DIRT;
    }, permits: () => true,
  };
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  const plan = planSettlementEarthworks(planInput);
  assert.equal(plan.ok, true, plan.reason);
  assert.ok(plan.metrics.fillCells && plan.metrics.cutCells);
  const planSha256 = digest(JSON.stringify(plan));
  assert.equal(planSha256, 'a3f0dc4108abaa8bfc207040e33465c24d822f4822f2d143386e154e2c96c11f');
  const source = await openSettlementEarthworksSource(plan, planSha256);
  const makeStorage = entries => {
    const rows = new Map(entries);
    return { rows, get length() { return rows.size; }, key: index => [...rows.keys()][index] ?? null,
      getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, value), removeItem: key => rows.delete(key) };
  };
  const profileRaw = JSON.stringify(fourRegionProfile(seed, generator));
  const profileRecord = JSON.stringify({ version: 1, raw: profileRaw, checksum: saveFingerprint(profileRaw) });
  const profileKey = worldSlotKey(seed) + BIOME_PROFILE_SUFFIX;
  const blank = [[profileKey, profileRecord], [profileKey + '-journal', profileRecord]];
  const choice = planM2WorldChoice(String(seed));
  const oldStore = makeStorage(blank);
  const oldWorld = openM2World(oldStore, choice).world;
  assert.equal(saveM2World(oldStore, oldWorld, { select: false }).ok, true);
  const oldBytes = [...oldStore.rows];
  assert.throws(() => bindNewAuthoredTerrainSlot(oldStore, source, () => true), /Existing world data/);
  const trial = makeStorage(blank);
  bindNewAuthoredTerrainSlot(trial, source, () => true);
  const slotBytes = trial.getItem(authoredTerrainSlotKey(seed));
  const warm = openM2World(trial, choice, { authoredTerrain: source }).world;
  assert.equal(saveM2World(trial, warm, { select: false }).ok, true);
  const sample = (world, { cx, cz }) => {
    const cells = [];
    for (let z = cz * CHUNK_SIZE - 1; z <= (cz + 1) * CHUNK_SIZE; z++)
      for (let x = cx * CHUNK_SIZE - 1; x <= (cx + 1) * CHUNK_SIZE; x++)
        for (let y = 9; y <= 14; y++) cells.push(world.get(x, y, z));
    return digest(JSON.stringify(cells));
  };
  const chunks = chunkWindow(...center, 1);
  const before = chunks.map(chunk => sample(warm, chunk));
  assert.notDeepEqual(before, chunks.map(chunk => sample(oldWorld, chunk)));

  assert.equal(chosen(7), 'fixture-6');
  const independent = makeStorage(trial.rows);
  assert.throws(() => openM2World(independent, choice), /source does not match/);
  const rebuilt = planSettlementEarthworks(planInput);
  assert.equal(digest(JSON.stringify(rebuilt)), planSha256);
  const reopenedSource = await openSettlementEarthworksSource(rebuilt, planSha256);
  const cold = openM2World(independent, choice, { authoredTerrain: reopenedSource });
  assert.equal(cold.source, 'primary');
  assert.deepEqual(chunks.toReversed().map(chunk => sample(cold.world, chunk)).reverse(), before);
  assert.equal(independent.getItem(authoredTerrainSlotKey(seed)), slotBytes);
  assert.deepEqual([...independent.rows], [...trial.rows]);
  assert.deepEqual([...oldStore.rows], oldBytes);
  t.diagnostic(JSON.stringify({ planSha256, changedColumns: plan.changes.length, chunks: chunks.length,
    chunkSha256: digest(JSON.stringify(before)), firstOffer: 'fixture-1', updatedOffer: 'fixture-6' }));
});

test('the six exact Snow parcels retain their turns and road sides within the original Village column budget', async t => {
  const { createHash } = await import('node:crypto');
  const { prepareVillageRoad, paveVillageRoad } = await import('../src/civilization/village-road.mjs');
  const { verifyPavedVillageConnections } = await import('../src/civilization/village-connection.mjs');
  const { openSettlementEarthworksSource } = await import('../src/civilization/settlement-earthworks-preview.mjs');
  const { Pack2LiveWorld } = await import('../src/pack2-world.mjs');
  const { VoxelWorld } = await import('../src/voxel.mjs');
  const dimensions = [
    ['r1:house:snow:medium:013', 3, [33,43], 'west', 14],
    ['r1:house:snow:medium:014', 3, [32,48], 'west', 34],
    ['r1:house:snow:small:011', 0, [33,28], 'north', 14],
    ['r1:farm-barn:snow:small:001', 0, [19,23], 'north', 9],
    ['r1:bathhouse:snow:small:001', 0, [19,23], 'north', 9],
    ['r1:stable:snow:small:004', 0, [21,25], 'north', 10],
  ];
  const parcels = dimensions.map(([canonicalId, turns, size, facing, offset], index) => ({
    canonicalId, sourceVersion: String(index).repeat(64), turns, size, frontage: { facing, offset },
  }));
  const column = (x,z) => ({ topY: x === 0 && z === 0 ? 10 : 11, cap: 272, subsoil: 278, biome: 'snow' });
  const read = (x,y,z) => y > column(x,z).topY ? 0 : y === column(x,z).topY ? 272 : 278;
  const plan = planSettlementEarthworks({ ...input, seed:179, site:'civ:surface-v1:179:0:0',
    classification: 'village', lotSize: undefined, parcels, readColumn: column, readCell: read });
  assert.equal(plan.ok, true, plan.reason);
  assert.equal(plan.version, 2);
  assert.ok(plan.changes.length > 0);
  assert.equal(plan.lots.length, 6);
  const road = new Set(plan.roads.flatMap(({ cells }) => cells.map(cell => cell.join(','))));
  const contains = ({ min, max }, [x,z]) => x >= min[0] && x < max[0] && z >= min[1] && z < max[1];
  for (const [index, lot] of plan.lots.entries()) {
    assert.equal(lot.source.canonicalId, parcels[index].canonicalId);
    assert.ok(road.has(lot.approach[0].join(',')));
    assert.deepEqual(lot.approach.at(-1), lot.door);
    for (const cell of lot.approach) assert.ok(plan.lots.every(parcel => !contains(parcel, cell)));
  }
  const pin = createHash('sha256').update(JSON.stringify(plan)).digest('hex');
  const source = await openSettlementEarthworksSource(plan, pin);
  const [lot] = plan.lots;
  const bounds = { min: [lot.min[0], 12, lot.min[1]], max: [lot.max[0], 24, lot.max[1]] };
  assert.equal(source.permitsLot(bounds, lot.source, 3), true);
  assert.equal(source.permitsLot(bounds, lot.source, 0), false);
  assert.equal(source.permitsLot(bounds, { ...lot.source, sourceVersion: 'f'.repeat(64) }, 3), false);
  assert.deepEqual(planSettlementEarthworks({ ...input, classification: 'village', lotSize: undefined,
    parcels: [...parcels.slice(0,-1), parcels[0]] }), { ok: false, reason: 'invalid-input' });
  const world = new Pack2LiveWorld(new class extends VoxelWorld {
    get generationProfile() { return { generator: input.generator }; }
    naturalAndLandmarkBlock(x,y,z) { return source.get(x,y,z-512) ?? read(x,y,z-512); }
    naturalUnderworldCutAt() { return false; }
    shatteredPeaksTerraceTopY() { return undefined; }
    shatteredPeaksDiscoveryReserves() { return false; }
    environmentCaves = new Map();
  }(179));
  const feet = ([x,z]) => [x,plan.targetY+1,z+512];
  const branch = plan.roads.find(road => road.kind === 'branch').cells.map(feet);
  const paving = prepareVillageRoad(world, { site: { classification:'village', biome:'snow' }, routes:[branch],
    reserved:()=>false, retainNaturalApproaches:true });
  assert.ok(paving?.cells.length);
  assert.ok(paveVillageRoad(world, paving.cells));
  assert.deepEqual(verifyPavedVillageConnections(world, plan.lots.map(lot => lot.approach.map(feet))), {ok:true});
  t.diagnostic(JSON.stringify({ planSha256: pin, footprintColumns: plan.metrics.footprintColumns,
    walkedApproaches: plan.lots.length, pavedCells: paving.cells.length }));
});

test('a two-cell shelf feathers through a one-cell transition without touching the outer column', () => {
  const column=(x,z)=>({...readColumn(x,z),topY:z<=-15?13:z===-14?12:11});
  const cell=(x,y,z)=>y>column(x,z).topY?0:y===column(x,z).topY?272:278;
  const plan=planSettlementEarthworks({...input,classification:'village',readColumn:column,readCell:cell});
  assert.equal(plan.ok,true,plan.reason);
  assert.ok(plan.metrics.taperColumns>0);
  const read=settlementEarthworksColumn(plan,input);
  assert.equal(read(8,-14).get(12),0);
  assert.equal(read(8,-15).get(13),0);
  assert.equal(read(8,-16),undefined);
});

test('all class links pave and walk both ways in the stock voxel engine', async t => {
  const {VoxelWorld}=await import('../src/voxel.mjs');
  const {Pack2LiveWorld}=await import('../src/pack2-world.mjs');
  const {prepareVillageRoad,prepareTownRoad,prepareCityRoad,paveVillageRoad}=await import('../src/civilization/village-road.mjs');
  const {verifyPavedVillageConnections}=await import('../src/civilization/village-connection.mjs');
  const source = worldTerrain=>new class extends VoxelWorld {
    get generationProfile(){return {generator:input.generator};}
    naturalAndLandmarkBlock(x,y,z){return worldTerrain(x,y,z);}
    naturalUnderworldCutAt(){return false;}
    shatteredPeaksTerraceTopY(){return undefined;}
    shatteredPeaksDiscoveryReserves(){return false;}
    environmentCaves=new Map();
  }(179);
  for(const [classification,pave] of Object.entries({village:prepareVillageRoad,town:prepareTownRoad,city:prepareCityRoad})){
    const start=performance.now();
    const plan=planSettlementEarthworks({...input,seed:179,site:'civ:surface-v1:179:0:0',classification});
    assert.equal(plan.ok,true,plan.reason);
    const read=settlementEarthworksColumn(plan,{...input,seed:179});
    const control=new Pack2LiveWorld(source((x,y,z)=>readCell(x,y,z-512)));
    const prepared=new Pack2LiveWorld(source((x,y,z)=>read(x,z-512)?.get(y)??readCell(x,y,z-512)));
    const feet=(x,z)=>[x,plan.targetY+1,z+512];
    const [trunk,...branches]=plan.roads;
    const links=[
      ...branches.map(b=>b.cells.filter(([,z])=>z===b.cells[0][1]).map(([x,z])=>feet(x,z))),
    ];
    const main=trunk.cells.filter(([x])=>x===branches[0].cells[0][0]).map(([x,z])=>feet(x,z));
    if(main.length>2) links.push(main);
    const allowed=new Set(plan.changes.flatMap(([x,z,writes])=>writes.map(([y])=>[x,y,z].join(','))));
    let offPatchDifferences=0;
    for(let z=-20;z<=92;z++) for(let x=-6;x<=60;x++) for(let y=7;y<=16;y++)
      if(control.get(x,y,z+512)!==prepared.get(x,y,z+512)&&!allowed.has([x,y,z].join(',')))offPatchDifferences++;
    assert.equal(offPatchDifferences,0);
    const opts={site:{classification,biome:'snow'},routes:links,reserved:()=>false,retainNaturalApproaches:true};
    assert.equal(pave(control,opts),null);
    const paving=pave(prepared,opts);
    assert.ok(paving?.cells.length,classification);
    assert.ok(paveVillageRoad(prepared,paving.cells));
    assert.deepEqual(verifyPavedVillageConnections(prepared,links),{ok:true});
    const approaches=plan.lots.map(lot=>lot.approach.map(([x,z])=>feet(x,z)));
    assert.deepEqual(verifyPavedVillageConnections(prepared,approaches),{ok:true});
    assert.equal(prepared.pack2Cells.size,paving.cells.length);
    assert.equal(control.pack2Cells.size,0);
    t.diagnostic(JSON.stringify({classification,plannedLots:plan.lots.length,walkedApproaches:approaches.length,
      pavedLinks:links.length,pavers:paving.cells.length,...plan.metrics,elapsedMs:Math.round(performance.now()-start),
      offPatchDifferences,planBytes:Buffer.byteLength(JSON.stringify(plan)),workerPeakRssKiB:process.resourceUsage().maxRSS}));
  }
});

test('preview intake refuses a missing owner envelope before reading terrain',async()=>{
  const {prepareSettlementEarthworksPreview}=await import('../src/civilization/settlement-earthworks-preview.mjs');
  assert.deepEqual(prepareSettlementEarthworksPreview({get(){throw Error('unexpected terrain read');}}),
    {ok:false,reason:'cleared-untouched-envelope-required'});
});

test('ordinary woodland does not skip the Enchanted canopy at a dry candidate column', async () => {
  const { readSettlementPlotBearing } = await import('../src/civilization/site-discovery.mjs');
  const { ENVIRONMENT_GROUND } = await import('../src/environment-ground.mjs');
  const { BLOCK, VoxelWorld } = await import('../src/voxel.mjs');
  const world = new class extends VoxelWorld {
    naturalAndLandmarkBlock(x, y, z) {
      if (y === 16) return ENVIRONMENT_GROUND.aetherLeaves;
      return y <= 11 ? BLOCK.DIRT : BLOCK.AIR;
    }
    naturalUnderworldCutAt() { return false; }
    environmentCaves = new Map();
  }(180);
  assert.deepEqual(readSettlementPlotBearing(world, 0, 0, 'enchanted-forest'), { topY: 11, id: BLOCK.DIRT });
  assert.equal(readSettlementPlotBearing(world, 0, 0, 'forest'), null);
  assert.equal(readSettlementPlotBearing(world, 0, 0, 'temperate'), null);
});

test('staged isolated New World commits its complete plan before saving and refuses damaged switches', async t => {
  const { createMountainV8IsolatedWorld } = await import('../src/manual-biomes/mountain-v8-new-world-admission.mjs');
  const { mountainV8Storage } = await import('../src/manual-biomes/mountain-v8-isolated-storage.mjs');
  const { readFourRegionProfile, BIOME_PROFILE_SUFFIX } = await import('../src/manual-biomes/profile-storage.mjs');
  const { openM2World, planM2WorldChoice, saveM2World } = await import('../src/manual-biomes/m2-runtime-bridge.mjs');
  const { readSavedSettlementEarthworks } = await import('../src/civilization/settlement-earthworks-preview.mjs');
  const { withVillagePlacementOwner } = await import('../src/civilization/placement-owner.mjs');
  const { authoredTerrainSlotKey, settlementEarthworksPlanKey } = await import('../src/persistence.mjs');
  const { SELECTED_SEED_KEY, worldSlotKey } = await import('../src/seeds.mjs');
  const { readSettlementPlotBearing, settlementBiomeAt } = await import('../src/civilization/site-discovery.mjs');
  const { Pack2LiveWorld } = await import('../src/pack2-world.mjs');
  const { hasValidatedV6SkyProfile } = await import('../src/sky-v6-adapter.mjs');
  const { BLOCK } = await import('../src/voxel.mjs');
  const seed=1184566856, generator=input.generator, site='civ:surface-v1:1184566856:0:-2';
  const writes=[];
  const rawStorage = (entries=[]) => {
    const rows=new Map(entries);
    return {rows,get length(){return rows.size;},key:index=>[...rows.keys()][index]??null,
      getItem:key=>rows.get(key)??null,setItem(key,value){writes.push(key);rows.set(key,value);},removeItem:key=>rows.delete(key)};
  };
  const storage=rawStorage(), scope=mountainV8Storage(storage);
  scope.setItem(SELECTED_SEED_KEY,'180');
  const planKey=settlementEarthworksPlanKey(seed), descriptorKey=authoredTerrainSlotKey(seed);
  const factory={databases:async()=>[],open(){throw Error('Unexpected database');}};
  let inLease=false, target;
  const locks={async request(name,{mode},run){
    assert.equal(inLease,false);
    inLease=true;
    try{return await run({name,mode});}finally{inLease=false;}
  }};
  const created=await createMountainV8IsolatedWorld(String(seed),{confirmed:true,generator,storage,factory,locks,
    prepareEarthworks(base){
      assert.equal(inLease,true);
      assert.equal(scope.getItem(worldSlotKey(seed)),null);
      assert.equal(scope.getItem(worldSlotKey(seed)+BIOME_PROFILE_SUFFIX),null);
      const center=[423,-1187], [x,z]=center;
      const world=new Pack2LiveWorld(base);
      const bearing=readSettlementPlotBearing(world,x,z,settlementBiomeAt(x,z,seed));
      assert.ok(bearing&&!bearing.water);
      const {topY,id}=bearing, subsoil=world.get(x,topY-1,z);
      // Exercise real admission and persistence. The rest of the compact
      // engineering layout uses a fixture shelf. It grants no site approval.
      const hole=(cx,cz)=>cx===x&&cz===z;
      const column=(cx,cz)=>({topY:topY+(hole(cx,cz)?0:1),cap:id,subsoil,biome:'snow'});
      target=[x,topY+1,z];
      assert.equal(world.get(...target),0);
      const parcels=Array.from({length:6},(_,i)=>({canonicalId:'fixture-'+i,sourceVersion:String(i).repeat(64),
        turns:0,size:[4,4],frontage:{facing:'north',offset:2}}));
      return planSettlementEarthworks({seed,generator,site,biome:'snow',classification:'village',center,parcels,
        region:{minX:396,maxX:479,minZ:-1230,maxZ:-1144},readColumn:column,
        readCell(cx,y,cz){
          if(hole(cx,cz))return world.get(cx,y,cz);
          const surface=column(cx,cz).topY;
          return y>surface?0:y===surface?id:subsoil;
        },permits:()=>true});
    }});
  const profile=readFourRegionProfile(scope,seed).profile;
  const bytes=scope.getItem(planKey);
  assert.equal(profile.version,2);
  assert.equal(profile.settlementEarthworks.site,site);
  assert.equal(created.source,'primary');
  assert.notEqual(created.world.get(...target),0);
  assert.equal(created.world.base.authoredTerrain.planBytes,bytes);
  assert.equal(scope.getItem(SELECTED_SEED_KEY),'180');
  const first=key=>writes.findIndex(name=>name.endsWith(':'+key));
  assert.ok(first(worldSlotKey(seed)+BIOME_PROFILE_SUFFIX)<first(descriptorKey));
  assert.ok(first(descriptorKey)<first(planKey));
  assert.ok(first(planKey)<first(worldSlotKey(seed)));
  const [x,y,z]=target;
  assert.equal(created.world.set(x,y+1,z,BLOCK.STONE),true);
  assert.equal(saveM2World(scope,created.world,{select:false}).ok,true);
  assert.equal(scope.getItem(planKey),bytes);

  const coldScope=mountainV8Storage(rawStorage(storage.rows));
  const coldProfile=readFourRegionProfile(coldScope,seed).profile;
  const authoredTerrain=await readSavedSettlementEarthworks(coldScope,coldProfile);
  const choice=planM2WorldChoice(String(seed));
  const cold=openM2World(coldScope,choice,{authoredTerrain});
  assert.deepEqual(cold.world.save(),created.world.save());
  assert.equal(cold.world.get(...target),created.world.get(...target));
  assert.equal(authoredTerrain.planBytes,bytes);
  assert.equal(hasValidatedV6SkyProfile(cold.world),true);
  assert.deepEqual(await withVillagePlacementOwner({storage:coldScope,isolated:false,scope:{seed,generator,site},
    verifyWriteAuthority:()=>true,locks},()=>assert.fail('Draft terrain cannot grant production write authority')),
  {ok:false,state:'earthworks-preview-only'});
  assert.throws(()=>openM2World(coldScope,choice),/Authored terrain source/);
  coldScope.setItem(planKey,bytes.replace('fixture-0','fixture-X'));
  await assert.rejects(readSavedSettlementEarthworks(coldScope,coldProfile),/missing or mismatched/);
  coldScope.removeItem(planKey);
  coldScope.removeItem(descriptorKey);
  await assert.rejects(readSavedSettlementEarthworks(coldScope,coldProfile),/missing or mismatched/);
  assert.throws(()=>openM2World(coldScope,choice),/requires its saved settlement earthworks plan/);
  assert.equal(coldScope.getItem(SELECTED_SEED_KEY),'180');
  if(process.env.MYTHWROUGHT_SNOW_EARTHWORKS_TEST_WITNESS){
    const {writeFile}=await import('node:fs/promises');
    const witness={seed,storage:[...storage.rows],target,expectedTerrain:created.world.get(...target),
      expectedEdit:created.world.get(x,y+1,z),planSha256:profile.settlementEarthworks.sha256};
    await writeFile(process.env.MYTHWROUGHT_SNOW_EARTHWORKS_TEST_WITNESS,JSON.stringify(witness),{flag:'wx',mode:0o600});
  }
  t.diagnostic(JSON.stringify({planSha256:profile.settlementEarthworks.sha256,planBytes:bytes.length,
    changedColumns:JSON.parse(bytes).changes.length,coldSource:cold.source}));
});

test('an opted-in terrain pin cannot preview a different ordinary region',async()=>{
  const {prepareProceduralSettlementRegion}=await import('../src/civilization/combined-settlement-region.mjs');
  const world={seed:179,base:{generationProfile:{generator:input.generator},authoredTerrain:{
    kind:'settlement-earthworks-preview',sites:[{site:'civ:surface-v1:179:0:0'}],
  }}};
  assert.deepEqual(await prepareProceduralSettlementRegion({getWorld:()=>world,regionX:1,regionZ:0,
    verifyWriteAuthority(){throw Error('unexpected owner claims');}}),{ok:false,state:'earthworks-preview-scope'});
});

test('only whole authenticated S17 trees may be excluded from a bounded Snow footprint',async t=>{
  const {openAdmittedFourRegionWorld,FourRegionWorld}=await import('../src/manual-biomes/profile-world.mjs');
  const {inspectSnowParcelDecoration,openSnowParcelDecoration}=await import('../src/civilization/settlement-snow-decoration.mjs');
  const {readSettlementPlotBearing}=await import('../src/civilization/site-discovery.mjs');
  const {Pack2LiveWorld}=await import('../src/pack2-world.mjs');
  const {chunkCoord}=await import('../src/voxel.mjs');
  const seed=1184566856, generator=input.generator, point=[451,10,-1232];
  const base=openAdmittedFourRegionWorld(seed,generator,{
    allowRotatedStairFallback:false,allowSurveyedFrontierFallback:false,
  });
  const world=new Pack2LiveWorld(base);
  const before=JSON.stringify(base.save());
  const bounds={minX:384,maxX:528,minZ:-1312,maxZ:-1168};
  const chunkOf=([x,,z])=>[chunkCoord(x),chunkCoord(z)].join(',');
  const holdout=new Map();
  for(let cz=chunkCoord(bounds.minZ);cz<=chunkCoord(bounds.maxZ-1);cz++)
    for(let cx=chunkCoord(bounds.minX);cx<=chunkCoord(bounds.maxX-1);cx++){
      base.inspectWholeSnowS17Candidates(cx,cz,tree=>{
        holdout.set([tree.tx,tree.tz].join(','),tree);
      });
    }
  const known=holdout.get('56,-154');
  assert.deepEqual(known.root,[451,6,-1229]);
  assert.equal(known.cells.length,78);
  assert.equal(world.get(...point),407);
  assert.equal(readSettlementPlotBearing(world,point[0],point[2],'snow'),null);
  assert.throws(()=>base.withSnowSettlementGeology(bounds,()=>{
    assert.deepEqual(readSettlementPlotBearing(world,point[0],point[2],'snow'),{topY:6,id:279});
    throw Error('restore stock reading');
  }),/restore stock reading/);
  assert.equal(world.get(...point),407);
  const inside=([x,,z])=>x>=bounds.minX&&x<bounds.maxX&&z>=bounds.minZ&&z<bounds.maxZ;
  const seam=[...holdout.values()].find(({cells,root})=>inside(root)&&cells.every(inside)&&
    new Set(cells.map(chunkOf)).size>1&&cells.every(([x,y,z,id])=>world.get(x,y,z)===id));
  assert.ok(seam,'pre-cutover terrain must include a genuine native tree spanning two chunks');
  const [seamX,,seamZ]=seam.cells.find(cell=>chunkOf(cell)!==chunkOf(seam.root));
  const site='civ:surface-v1:1184566856:0:-2';
  // Minimal footprint for a source regression. No settlement or lot is granted.
  const shape={seed,generator,site,biome:'snow',classification:'village',lots:[],
    roads:[{cells:[[point[0],point[2]],[seamX,seamZ]]}]};
  const knownEmptyOwners=['manual14','pack3','pack5'];
  const inspect=reservedAt=>inspectSnowParcelDecoration(world,shape,bounds,{knownEmptyOwners,reservedAt});
  assert.throws(()=>inspect(()=>undefined),/unknown-reservation/);
  assert.throws(()=>inspect((x,y,z)=>[x,y,z].join(',')===point.join(',')),/\(reserved\)/);
  const snowS17=inspect(()=>false);
  assert.ok(snowS17.candidates.some(tree=>tree.tx===seam.tx&&tree.tz===seam.tz));
  const plan={...shape,snowS17};
  const accept=openSnowParcelDecoration(plan);
  assert.equal(accept(known),false);
  assert.equal(accept(seam),false);
  assert.throws(()=>openSnowParcelDecoration({...plan,snowS17:{...snowS17,rows:[]}}),/Invalid saved Snow decoration mask/);
  assert.throws(()=>accept({...known,cells:[...known.cells].reverse()}),/Unreviewed native Snow candidate/);
  const kept=[...holdout.values()].find(tree=>!snowS17.candidates.some(c=>c.tx===tree.tx&&c.tz===tree.tz)&&
    tree.cells.every(([x,y,z,id])=>world.get(x,y,z)===id));
  assert.ok(kept);
  assert.equal(accept(kept),true);

  const source=Object.freeze({seed,generator,get:()=>undefined,acceptSnowS17Candidate:accept});
  const checked=new Pack2LiveWorld(new FourRegionWorld(seed,base.generationProfile,{authoredTerrain:source}));
  // Query opposite sides of the real chunk seam first, then verify every whole candidate cell.
  assert.equal(checked.get(...seam.cells.find(cell=>chunkOf(cell)===chunkOf(seam.root)).slice(0,3)),0);
  assert.equal(checked.get(...seam.cells.find(cell=>chunkOf(cell)!==chunkOf(seam.root)).slice(0,3)),0);
  for(const tree of [known,seam])for(const [x,y,z] of tree.cells)assert.equal(checked.get(x,y,z),0);
  for(const [x,y,z,id] of kept.cells)assert.equal(checked.get(x,y,z),id);
  assert.deepEqual(readSettlementPlotBearing(checked,point[0],point[2],'snow'),{topY:6,id:279});
  assert.equal(JSON.stringify(base.save()),before);
  assert.equal(JSON.stringify(checked.save()),before);
  t.diagnostic(JSON.stringify({knownCells:known.cells.length,seamCells:seam.cells.length,
    seamChunks:[...new Set(seam.cells.map(chunkOf))],keptCells:kept.cells.length}));
});

test('Frostbound surface source exclusions use an exact whole unreserved snowpine',async t=>{
  const {createHash}=await import('node:crypto');
  const {openAdmittedFourRegionWorld,FourRegionWorld}=await import('../src/manual-biomes/profile-world.mjs');
  const {inspectSnowParcelDecoration,openSnowParcelDecoration}=await import('../src/civilization/settlement-snow-decoration.mjs');
  const {readSettlementPlotBearing}=await import('../src/civilization/site-discovery.mjs');
  const {Pack2LiveWorld}=await import('../src/pack2-world.mjs');
  const seed=1184566856,generator=input.generator,point=[1927,13,2619];
  const base=openAdmittedFourRegionWorld(seed,generator,{
    allowRotatedStairFallback:false,allowSurveyedFrontierFallback:false,
  });
  const world=new Pack2LiveWorld(base),before=JSON.stringify(world.save());
  const bounds={minX:1897,maxX:2057,minZ:2601,maxZ:2737};
  // Read geology before the stock canopy cache has been built for this chunk.
  base.withSnowSettlementGeology(bounds,()=>{
    assert.equal(world.get(...point),0);
    assert.deepEqual(readSettlementPlotBearing(world,1927,2619,'snow'),{topY:9,id:272});
  });
  assert.equal(world.get(...point),406);
  const tree=base.inspectFrostboundSurfaceCandidate(120,163);
  assert.deepEqual(tree.root,[1928,9,2616]);
  assert.equal(tree.cells.length,81);
  const digest=createHash('sha256').update(JSON.stringify(tree.cells.map(([x,y,z,id])=>[[x,y,z].join(','),id]))).digest('hex');
  assert.equal(digest,'ea5489eb22c8f32b266f3741cf36c16dbf5296cd1eff6d65d9f631b88455a2dc');
  const shape={seed,generator,site:'civ:surface-v1:1184566856:2:3',biome:'snow',classification:'village',lots:[],
    roads:[{cells:[[1927,2619]]}]};
  const knownEmptyOwners=['manual14','pack3','pack5'];
  const inspect=reservedAt=>inspectSnowParcelDecoration(world,shape,bounds,{knownEmptyOwners,reservedAt});
  assert.throws(()=>inspect(()=>undefined),/unknown-reservation/);
  assert.throws(()=>inspect((x,y,z)=>x===1928&&y===9&&z===2616),/\(reserved\)/);
  const snowS17=inspect(()=>false);
  assert.equal(snowS17.version,2);
  assert.deepEqual(snowS17.candidates,[{source:'frostbound-surface',...tree}]);
  const plan={...shape,snowS17};
  const acceptSnowS17Candidate=openSnowParcelDecoration(plan);
  const acceptFrostboundSurfaceCandidate=openSnowParcelDecoration(plan,'frostbound-surface');
  assert.equal(acceptFrostboundSurfaceCandidate(tree),false);
  assert.throws(()=>acceptSnowS17Candidate(tree),/Unreviewed native Snow candidate/);
  assert.throws(()=>acceptFrostboundSurfaceCandidate({...tree,cells:tree.cells.slice(1)}),/Unreviewed native Snow candidate/);
  const legacy={...shape,snowS17:{...snowS17,version:1,candidates:[]}};
  assert.equal(openSnowParcelDecoration(legacy,'frostbound-surface'),undefined);
  // The ancient/upper lattice is excluded by the source owner itself.
  assert.equal(base.inspectFrostboundSurfaceCandidate(116,168),undefined);
  const control=base.inspectFrostboundSurfaceCandidate(121,163)??base.inspectFrostboundSurfaceCandidate(120,164);
  assert.ok(control);
  const authoredTerrain=Object.freeze({seed,generator,get:()=>undefined,
    acceptSnowS17Candidate,acceptFrostboundSurfaceCandidate});
  const checked=new Pack2LiveWorld(new FourRegionWorld(seed,base.generationProfile,{authoredTerrain}));
  for(const [x,y,z,id] of [...control.cells].reverse())assert.equal(checked.get(x,y,z),id);
  for(const [x,y,z] of [...tree.cells].reverse())assert.equal(checked.get(x,y,z),0);
  assert.deepEqual(readSettlementPlotBearing(checked,1927,2619,'snow'),{topY:9,id:272});
  assert.equal(JSON.stringify(world.save()),before);
  assert.equal(JSON.stringify(checked.save()),before);
  t.diagnostic(JSON.stringify({root:tree.root,excluded:tree.cells.length,neighborRetained:control.cells.length,digest}));
});
