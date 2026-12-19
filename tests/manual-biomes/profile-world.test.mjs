import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {VoxelWorld,BLOCK,terrainHeight,meshChunk,chunkCoord} from '../../src/voxel.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {saveWorldSafe,saveFingerprint,SAVE_BACKUP_SUFFIX,SAVE_JOURNAL_SUFFIX} from '../../src/persistence.mjs';
import {WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR,WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR,
  WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR}
  from '../../src/environment-ground.mjs';
import {aetherwildsMiningFamily} from '../../src/world-ascension/aetherwilds-local-harvest.mjs';
import {validAetherwildsWildlife} from '../../src/world-ascension/aetherwilds-native-wildlife.mjs';
import {mountClosedV41Entrance} from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import {createForgottenDepthsLiveEncounter} from '../../src/age-of-integration/forgotten-depths-live-encounter.mjs';
import {createForgottenDepthsAmbushDoors} from '../../src/age-of-integration/forgotten-depths-ambush-doors.mjs';
import {bossArena,environmentalCells} from '../../src/forgotten-depths/bosses.mjs';
import {createDungeonBossBattle,dungeonBossProfile} from '../../src/forgotten-depths/dungeon-boss-combat.mjs';
import {candidateForRegion} from '../../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../../src/forgotten-depths/interior.mjs';
import {compileEncounters} from '../../src/forgotten-depths/encounters.mjs';
import {createLiveMobSession} from '../../src/mobs/live-game.mjs';
import {SURFACE_BIOME_REGIONS,surfaceBiomeHeight} from '../../src/surface-regions/regions.mjs';
import {FourRegionWorld,fourRegionProfile,validateFourRegionProfile,
  canAdmitCombinedRandomSeed,restoreFourRegionWorld,surveyCombinedRandomSeed} from '../../src/manual-biomes/profile-world.mjs';
import {loadFourRegionWorld,saveFourRegionWorld,readFourRegionProfile,
  exportFourRegionWorld,inspectFourRegionExport,activateFourRegionProfile,
  BIOME_PROFILE_SUFFIX,worldStorageKeySeed} from '../../src/manual-biomes/profile-storage.mjs';
import {createMountainV8IsolatedWorld,initializeFirstMountainV8World} from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import {mountainV8Storage,V8_ACTIVE_KEY,V8_STORAGE_PREFIX} from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {pack5SidecarKey} from '../../src/pack5-integration/sidecar-storage.mjs';
import {worldSlotKey,SELECTED_SEED_KEY} from '../../src/seeds.mjs';

class LocalStorage{
  data=new Map();
  get length(){return this.data.size;}
  key(i){return [...this.data.keys()][i]??null;}
  getItem(k){return this.data.has(String(k))?this.data.get(String(k)):null;}
  setItem(k,v){this.data.set(String(k),String(v));}
  removeItem(k){this.data.delete(String(k));}
}
const key=(x,y,z)=>x+','+y+','+z;
const center=(region,seed=179)=>{
  const x=region.x,z=region.z,oldTop=terrainHeight(x,z,seed);
  return {x,z,oldTop,top:Math.max(oldTop,surfaceBiomeHeight(x,z,seed))};
};

test('rotated original stairs admit seed 181 in its own profile',async()=>{
  const seed=181;
  const storage=new LocalStorage();
  const historical=new VoxelWorld(179);
  historical.set(451,9,449,BLOCK.STONE);
  assert.equal(saveWorldSafe(storage,historical,{select:false}).ok,true);
  const historicalBytes=storage.getItem(worldSlotKey(179));
  const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
  const options={confirmed:true,storage,factory,generator:WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR};
  await assert.rejects(createMountainV8IsolatedWorld(String(seed),options),/No complete generated Underworld route/);
  const scoped=mountainV8Storage(storage);
  assert.equal(scoped.getItem(worldSlotKey(seed)),null);
  assert.equal(readFourRegionProfile(scoped,seed),null);
  const {base:generated}=await createMountainV8IsolatedWorld(String(seed),{...options,allowRotatedStairFallback:true});
  const profile=readFourRegionProfile(scoped,seed).profile;
  assert.equal(profile.generator,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR);
  const site=generated.generatedDungeonSite;
  assert.deepEqual(site.connection,[393,-173,380]);
  assert.deepEqual(site.socket,[457,-173,380]);
  assert.equal(site.graphDigest,'fd1:82607a89532faf29');
  assert.ok(generated.generatedUnderworldCutKeys().next().value);
  const reopened=restoreFourRegionWorld(generated.save(),profile);
  assert.deepEqual(reopened.generatedDungeonSite,site);
  assert.deepEqual(reopened.lowestUnderworldLanding,generated.lowestUnderworldLanding);
  assert.deepEqual(reopened.save(),generated.save());
  assert.equal(storage.getItem(worldSlotKey(179)),historicalBytes);
  const selectedBytes=scoped.getItem(worldSlotKey(seed));
  await assert.rejects(createMountainV8IsolatedWorld(String(seed),{...options,allowRotatedStairFallback:true}),
    /Additional local seed ownership/);
  assert.equal(scoped.getItem(worldSlotKey(seed)),selectedBytes);

  const existingPath=await createMountainV8IsolatedWorld('20',{...options,allowRotatedStairFallback:true});
  assert.equal(existingPath.base.generationProfile.generator,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR);
  assert.equal(readFourRegionProfile(scoped,20).profile.generator,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR);
});

test('random admission shares rotated stairs with the first Alpha world',async()=>{
  const seed=181,generator=WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  const options={allowRotatedStairFallback:true};
  assert.equal(canAdmitCombinedRandomSeed(seed,generator),false);
  const storage=new LocalStorage();
  const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
  let beforeSelection;
  const created=await initializeFirstMountainV8World({storage,factory,generator,...options,
    chooseSeed:()=>canAdmitCombinedRandomSeed(seed,generator,options)?seed:null,
    beforeSelection(scope,chosen,resolvedGenerator){
      assert.equal(scope.getItem(SELECTED_SEED_KEY),null);
      beforeSelection={chosen,resolvedGenerator};
    }});
  assert.deepEqual(created,{created:true,seed});
  assert.deepEqual(beforeSelection,{chosen:seed,resolvedGenerator:WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR});
  const scope=mountainV8Storage(storage);
  assert.equal(scope.getItem(SELECTED_SEED_KEY),String(seed));
  assert.equal(readFourRegionProfile(scope,seed).profile.generator,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR);
  assert.deepEqual(JSON.parse(scope.getItem(worldSlotKey(seed))),{schema:1,seed,edits:[]});
});

for(const [seed, connection, socket, graph] of [
  [-1828312652,[378,-140,131],[502,-140,131],'fd1:da7f1924fead837e'],
  [-1777979795,[-146,-130,-405],[-82,-130,-405],'fd1:369b3eceba77bea9'],
]){
  test('rotated dungeon admission preserves exact terrain and socket for '+seed,async()=>{
    const storage=new LocalStorage();
    const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
    const {base}=await createMountainV8IsolatedWorld(String(seed),{confirmed:true,storage,factory,
      generator:WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true});
    const profile=readFourRegionProfile(mountainV8Storage(storage),seed).profile;
    assert.equal(profile.generator,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR);
    const site=base.generatedDungeonSite;
    assert.deepEqual([site.connection,site.socket,site.graphDigest],[connection,socket,graph]);
    assert.equal(base.get(...site.socket),BLOCK.DEEPSTONE);
    assert.equal(base.edits.size,0);
    const recovered=restoreFourRegionWorld(base.save(),profile);
    assert.deepEqual(recovered.generatedDungeonSite,site);
    assert.deepEqual([...recovered.generatedUnderworldCutKeys()],[...base.generatedUnderworldCutKeys()]);
    assert.deepEqual(recovered.save(),base.save());
  });
}

test('ordinary surveyed Frontier admission preserves the original lower world',async()=>{
  const seed=27206,generator=WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR;
  const storage=new LocalStorage();
  const historical=new VoxelWorld(179);
  historical.set(451,9,449,BLOCK.STONE);
  assert.equal(saveWorldSafe(storage,historical,{select:false}).ok,true);
  const historicalBytes=storage.getItem(worldSlotKey(179));
  const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
  const options={allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true};
  const admission=surveyCombinedRandomSeed(seed,generator,options);
  assert.deepEqual(admission,{seed,generator});
  assert.equal(storage.getItem(worldSlotKey(seed)),null);
  const {base:surveyed}=await createMountainV8IsolatedWorld(String(seed),{
    confirmed:true,storage,factory,generator,...options,admission,
  });
  const historicSource=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR));
  assert.equal(surveyed.generationProfile.generator,generator);
  assert.ok(surveyed.celestialFrontierGate&&surveyed.celestialFrontierRavine);
  assert.deepEqual(surveyed.generatedDungeonSite,historicSource.generatedDungeonSite);
  assert.deepEqual(surveyed.lowestUnderworldLanding,historicSource.lowestUnderworldLanding);
  assert.deepEqual([...surveyed.generatedUnderworldCutKeys()],[...historicSource.generatedUnderworldCutKeys()]);
  const scope=mountainV8Storage(storage),profile=readFourRegionProfile(scope,seed).profile;
  const reopened=restoreFourRegionWorld(surveyed.save(),profile);
  assert.deepEqual(reopened.upperSourceProfile,surveyed.upperSourceProfile);
  assert.deepEqual(reopened.celestialFrontierGate,surveyed.celestialFrontierGate);
  assert.deepEqual(reopened.celestialFrontierRavine,surveyed.celestialFrontierRavine);
  assert.deepEqual(reopened.save(),historicSource.save());
  assert.equal(storage.getItem(worldSlotKey(179)),historicalBytes);
});

test('ordinary surveyed Frontier admission keeps the rotated lower route when native admission refuses',async()=>{
  const seed=181,generator=WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR;
  const options={allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true};
  const storage=new LocalStorage();
  const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
  assert.equal(canAdmitCombinedRandomSeed(seed,generator),false);
  assert.equal(canAdmitCombinedRandomSeed(seed,generator,options),true);
  const admission=surveyCombinedRandomSeed(seed,generator,options);
  const result=await initializeFirstMountainV8World({storage,factory,generator,...options,chooseSeed:()=>({seed,admission})});
  assert.deepEqual(result,{created:true,seed});
  const scope=mountainV8Storage(storage);
  assert.equal(readFourRegionProfile(scope,seed).profile.generator,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR);
  assert.deepEqual(JSON.parse(scope.getItem(worldSlotKey(seed))),{schema:1,seed,edits:[]});
});

test('original surveyed Frontier and Aetherwilds share a new profile with exact source sites',async()=>{
  const seed=-757,generator=WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR;
  const originalAetherwilds=WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR;
  const aetherwilds=new FourRegionWorld(seed,fourRegionProfile(seed,originalAetherwilds));
  const frontier=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR));
  const storage=new LocalStorage();
  const historical=new VoxelWorld(179);
  historical.set(451,9,449,BLOCK.STONE);
  assert.equal(saveWorldSafe(storage,historical,{select:false}).ok,true);
  const historicalBytes=storage.getItem(worldSlotKey(179));
  const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
  const {base:combined}=await createMountainV8IsolatedWorld(String(seed),{confirmed:true,storage,factory,generator});
  assert.ok(frontier.celestialFrontierGate&&frontier.celestialFrontierRavine&&aetherwilds.aetherwildsGatewaySite);
  assert.deepEqual(combined.celestialFrontierGate,frontier.celestialFrontierGate);
  assert.deepEqual(combined.celestialFrontierRavine,frontier.celestialFrontierRavine);
  assert.deepEqual(combined.aetherwildsGatewaySite,aetherwilds.aetherwildsGatewaySite);
  assert.deepEqual(combined.generatedDungeonSite,aetherwilds.generatedDungeonSite);
  assert.deepEqual(combined.lowestUnderworldLanding,aetherwilds.lowestUnderworldLanding);
  assert.deepEqual([...combined.generatedUnderworldCutKeys()],[...aetherwilds.generatedUnderworldCutKeys()]);
  const {origin:{x,y,z}}=aetherwilds.aetherwildsGatewaySite;
  for(let dx=-9;dx<=9;dx++)for(let dy=-3;dy<=9;dy++)for(let dz=-9;dz<=9;dz++)
    assert.equal(combined.get(x+dx,y+dy,z+dz),aetherwilds.get(x+dx,y+dy,z+dz));
  for(const cell of [[776,41,1513],[83,37,727],[1249,-54,1061],[-282,-56,31],[-794,-55,544]]){
    const family=aetherwildsMiningFamily(seed,cell,originalAetherwilds);
    assert.ok(family);
    assert.equal(aetherwildsMiningFamily(seed,cell,generator),family);
  }
  const record=new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v743-prismatic-dreadmire-stock.json',import.meta.url);
  const {savedWildlife}=JSON.parse(await readFile(record,'utf8'));
  assert.ok(validAetherwildsWildlife(savedWildlife,seed,originalAetherwilds));
  assert.ok(validAetherwildsWildlife(savedWildlife,seed,generator));
  const scope=mountainV8Storage(storage),profile=readFourRegionProfile(scope,seed).profile;
  assert.equal(profile.generator,generator);
  const reopened=restoreFourRegionWorld(combined.save(),profile);
  assert.deepEqual(reopened.celestialFrontierGate,frontier.celestialFrontierGate);
  assert.deepEqual(reopened.celestialFrontierRavine,frontier.celestialFrontierRavine);
  assert.deepEqual(reopened.aetherwildsGatewaySite,aetherwilds.aetherwildsGatewaySite);
  assert.deepEqual(reopened.save(),aetherwilds.save());
  assert.deepEqual(new Pack2LiveWorld(reopened).pack2Snapshot(),new Pack2LiveWorld(aetherwilds).pack2Snapshot());
  assert.equal(storage.getItem(worldSlotKey(179)),historicalBytes);
});

test('V8 admission distinguishes opposite signed seeds in original storage namespaces',async()=>{
  const storage=new LocalStorage();
  const negativeKey=V8_STORAGE_PREFIX+pack5SidecarKey(-2026)+'.backup';
  storage.setItem(negativeKey,'retained negative Pack 5 backup');
  storage.setItem('mythwrought:unknown-owner:2027','unclassified ownership');
  const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
  const options={confirmed:true,storage,factory};
  assert.equal(worldStorageKeySeed(worldSlotKey(-2026)+'-backup'),-2026);
  assert.equal(worldStorageKeySeed(pack5SidecarKey(2026)+'.journal'),2026);
  const opened=await createMountainV8IsolatedWorld('2026',options);
  assert.equal(opened.world.seed,2026);
  assert.equal(storage.getItem(negativeKey),'retained negative Pack 5 backup');
  await assert.rejects(createMountainV8IsolatedWorld('-2026',options),/Additional local seed ownership/);
  await assert.rejects(createMountainV8IsolatedWorld('2027',options),/Additional local seed ownership/);
});

test('initial world admission preserves an ordinary selection made during the audit',async()=>{
  const storage=new LocalStorage();
  const historical=new VoxelWorld(7);
  historical.set(451,9,449,BLOCK.STONE);
  assert.equal(saveWorldSafe(storage,historical,{select:false}).ok,true);
  const original=storage.getItem(worldSlotKey(7));
  const factory={databases:async()=>{
    storage.setItem(SELECTED_SEED_KEY,'7');
    return [];
  },open:()=>assert.fail('Unexpected database open')};
  const result=await initializeFirstMountainV8World({storage,factory,chooseSeed:()=>2026,
    generator:'mythwrought-world-ascension-v41'});
  assert.deepEqual(result,{created:false,reason:'existing-world'});
  assert.equal(storage.getItem(SELECTED_SEED_KEY),'7');
  assert.equal(storage.getItem(worldSlotKey(7)),original);
  assert.equal(storage.getItem(V8_ACTIVE_KEY),null);
  assert.equal(mountainV8Storage(storage).getItem(SELECTED_SEED_KEY),null);
});

test('M0: legacy seed 179/7/2201 gets identical voxels and schema-1 bytes without profile',()=>{
  for(const seed of [179,7,2201]){
    const storage=new LocalStorage(),legacy=new VoxelWorld(seed);
    const original=JSON.stringify(legacy.save());
    assert.equal(loadFourRegionWorld(storage,seed).mode,'legacy');
    assert.equal(JSON.stringify(loadFourRegionWorld(storage,seed).world.save()),original);
    for(const r of SURFACE_BIOME_REGIONS)for(const y of [-3,0,2,5,10,19]){
      assert.equal(loadFourRegionWorld(storage,seed).world.get(r.x,y,r.z),
        legacy.get(r.x,y,r.z),r.name+' untouched');
    }
    const r=SURFACE_BIOME_REGIONS[0],c=center(r,seed);
    assert.equal(legacy.set(c.x,c.oldTop,c.z,BLOCK.STONE),true);
    assert.equal(saveWorldSafe(storage,legacy).ok,true);
    const bytes=storage.getItem(worldSlotKey(seed));
    const restored=loadFourRegionWorld(storage,seed);
    assert.equal(restored.mode,'legacy');
    assert.equal(storage.getItem(worldSlotKey(seed)),bytes);
    assert.equal(JSON.stringify(restored.world.save()),JSON.stringify(legacy.save()));
    assert.equal(readFourRegionProfile(storage,seed),null);
    assert.throws(()=>activateFourRegionProfile(storage,seed,{explicitNewWorld:true}),
      /Existing seed\/save/);
  }
});

test('M1: generator identity rejects unrecognized versions/fields/seeds',()=>{
  const p=fourRegionProfile(179);
  assert.deepEqual(validateFourRegionProfile(p,179),p);
  for(const malformed of [{...p,generator:'next'}, {...p,version:2},
    {...p,seed:7}, {...p,extra:1}])
    assert.throws(()=>validateFourRegionProfile(malformed,179));
});

test('M1: all four physical baseline surfaces are authoritative in one world',()=>{
  const world=new FourRegionWorld(179),legacy=new VoxelWorld(179);
  assert.equal(world instanceof VoxelWorld,true);
  for(const r of SURFACE_BIOME_REGIONS){
    const {x,z,top,oldTop}=center(r);
    assert.equal(world.get(x,top,z),r.surface,r.name+' biome top');
    assert.equal(world.naturalAndLandmarkBlock(x,top,z),r.surface);
    assert.equal(world.get(x,top+1,z),BLOCK.AIR,r.name+' first headroom');
    assert.equal(world.get(x,top+2,z),BLOCK.AIR,r.name+' second headroom');
    assert.notEqual(world.get(x,top-1,z),BLOCK.AIR,r.name+' supported');
    assert.equal(world.get(x,-30,z),legacy.get(x,-30,z),'deep caves unchanged');
    assert.ok(top>=oldTop,'no lowering of legacy floor');
    assert.equal(world.set(x,top,z,r.surface),true,'placing natural biome block');
    assert.equal(world.edits.has(key(x,top,z)),false,'natural biome no-op is not an edit');
    assert.equal(world.biomeCellCount,0,'no-op must not inflate biome count');
  }
  assert.ok(world.cachedBiomeColumns<=world.maxCachedColumns);
  assert.equal(world.save().schema,1);
});

test('M1: mining raised shelf + legacy-equivalent edits persist across profile restore',()=>{
  const world=new FourRegionWorld(179),r=SURFACE_BIOME_REGIONS[2],c=center(r);
  assert.ok(c.top>c.oldTop,'exercise genuinely raised mountain shelf, not a flat dune');
  const oldId=new VoxelWorld(179).get(c.x,c.oldTop,c.z);
  assert.notEqual(world.get(c.x,c.oldTop,c.z),oldId,
    'selected center must differ from legacy baseline for this regression');
  assert.equal(world.set(c.x,c.oldTop,c.z,oldId),true);
  assert.equal(world.get(c.x,c.oldTop,c.z),oldId);
  assert.ok(world.edits.has(key(c.x,c.oldTop,c.z)),
    'old legacy baseline is a real PROFILE edit, not a natural no-op');
  assert.equal(world.set(c.x,c.top,c.z,BLOCK.AIR),true);
  assert.equal(world.get(c.x,c.top,c.z),BLOCK.AIR);
  // Cached neighbor read must never resurrect the excavated position.
  world.get(c.x+1,c.top,c.z);
  const payload=world.save();
  assert.equal(payload.schema,1);
  const revived=restoreFourRegionWorld(payload,world.profile);
  assert.deepEqual(revived.save(),payload,'schema-1 profiled roundtrip exactly');
  assert.equal(revived.get(c.x,c.oldTop,c.z),oldId);
  assert.equal(revived.get(c.x,c.top,c.z),BLOCK.AIR);
  assert.equal(revived.set(c.x,c.oldTop,c.z,
    revived.naturalAndLandmarkBlock(c.x,c.oldTop,c.z)),true);
  assert.equal(revived.edits.has(key(c.x,c.oldTop,c.z)),false);
});

test('M1: explicit fresh-only profile activation and reload of edited raised terrain',()=>{
  const storage=new LocalStorage();
  assert.equal(loadFourRegionWorld(storage,179).mode,'legacy');
  assert.throws(()=>activateFourRegionProfile(storage,179),/Explicit NEW/);
  const created=loadFourRegionWorld(storage,179,{enableNew:true});
  assert.equal(created.mode,'four-regions');
  assert.equal(created.created,true);
  const world=created.world;
  const r=SURFACE_BIOME_REGIONS[2],c=center(r);
  assert.equal(world.get(c.x,c.top,c.z),r.surface);
  world.set(c.x,c.top,c.z,BLOCK.AIR);
  world.set(c.x,c.oldTop,c.z,BLOCK.WOOD);
  const expected=JSON.stringify(world.save());
  const status=saveFourRegionWorld(storage,world);
  assert.equal(status.ok,true);
  assert.equal(storage.getItem(worldSlotKey(179)),expected);
  const loaded=loadFourRegionWorld(storage,179);
  assert.equal(loaded.mode,'four-regions');
  assert.equal(JSON.stringify(loaded.world.save()),expected);
  assert.equal(loaded.world.get(c.x,c.top,c.z),BLOCK.AIR);
  assert.equal(loaded.world.get(c.x,c.oldTop,c.z),BLOCK.WOOD);
  assert.throws(()=>loadFourRegionWorld(storage,179,{enableNew:true}),/existing profile/);
  assert.equal(readFourRegionProfile(storage,179).profile.generator,world.profile.generator);
});

test('M1: persisted legacy-equivalent edit is not stripped by profile-aware loader',()=>{
  const storage=new LocalStorage(),world=activateFourRegionProfile(storage,179,{explicitNewWorld:true});
  const r=SURFACE_BIOME_REGIONS[3],c=center(r),legacy=new VoxelWorld(179);
  const oldId=legacy.get(c.x,c.oldTop,c.z);
  assert.notEqual(world.get(c.x,c.oldTop,c.z),oldId);
  world.set(c.x,c.oldTop,c.z,oldId);
  assert.equal(saveFourRegionWorld(storage,world).ok,true);
  const saved=storage.getItem(worldSlotKey(179));
  assert.equal(loadFourRegionWorld(storage,179).world.edits.has(key(c.x,c.oldTop,c.z)),true);
  assert.equal(storage.getItem(worldSlotKey(179)),saved,'no storage rewriting during load');
});

test('M1: profile identity can recover from a valid journal but never silently become legacy',()=>{
  const storage=new LocalStorage();
  activateFourRegionProfile(storage,179,{explicitNewWorld:true});
  const keyBase=worldSlotKey(179)+BIOME_PROFILE_SUFFIX;
  const validJournal=storage.getItem(keyBase+'-journal');
  storage.setItem(keyBase,'damaged primary');
  assert.equal(readFourRegionProfile(storage,179).source,'journal');
  assert.equal(loadFourRegionWorld(storage,179).recovered,true);
  storage.setItem(keyBase+'-journal','damaged journal');
  assert.throws(()=>loadFourRegionWorld(storage,179),/Damaged biome profile/);
  storage.setItem(keyBase+'-journal',validJournal);
  assert.equal(loadFourRegionWorld(storage,179).mode,'four-regions');
});

test('full Underworld admission reaches the alternate stair without changing the prior generator',async()=>{
  const seed=27051,routeCell=[364,-174,135];
  const raw=new LocalStorage();
  const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
  const generator=WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR;
  await assert.rejects(createMountainV8IsolatedWorld('42',{confirmed:true,storage:raw,factory,generator}),
    /No complete generated Underworld route/);
  assert.equal(raw.length,0,'Refused topology must not claim the saved seed or selection');
  const created=await initializeFirstMountainV8World({storage:raw,factory,chooseSeed:()=>seed,
    generator:chosen=>{assert.equal(chosen,seed);return generator;}});
  assert.deepEqual(created,{created:true,seed});
  const storage=mountainV8Storage(raw);
  const current=loadFourRegionWorld(storage,seed).world;
  assert.equal(current.generationProfile.generator,generator);
  assert.deepEqual(current.lowestUnderworldLanding,[367,-170,143]);
  assert.equal(current.get(...routeCell),BLOCK.AIR);
  assert.equal(current.naturalUnderworldCutAt(...routeCell),true);
  const previous=new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR));
  assert.equal(previous.lowestUnderworldLanding,null);
  assert.equal(previous.get(...routeCell),BLOCK.DEEPSTONE);
  assert.deepEqual(current.save(),previous.save(),'The two profiles own different terrain with no added player edits');
});

test('generated dungeon profile mounts its native site without changing the exact previous profile',()=>{
  const seed=27051,storage=new LocalStorage(),socket=[424,-136,139];
  const previous=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR)));
  assert.equal(mountClosedV41Entrance(previous,storage),previous);
  assert.equal(previous.get(...socket),BLOCK.DEEPSTONE);
  const generator=WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
  const image=previous.save();
  const current=new Pack2LiveWorld(restoreFourRegionWorld(image,fourRegionProfile(seed,generator)));
  const mounted=mountClosedV41Entrance(current,storage);
  assert.equal(mounted.forgottenDepthsSource.graph,'fd1:45e73d4cd889a3fc');
  assert.deepEqual(mounted.forgottenDepthsSource.socket,socket);
  assert.equal(mounted.forgottenDepthsLayout.binding.identity.sourceVersion,'fd-v47-generated-site-r1');
  assert.equal(mounted.get(...socket),BLOCK.AIR);
  assert.equal(mounted.set(...socket,BLOCK.STONE),false);
  const {graph,geometry,furnishing,binding}=mounted.forgottenDepthsLayout;
  const state={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(field=>[field,[]])),
    discovered:graph.rooms.filter(room=>!room.secret).map(room=>room.id)};
  let player=null,session;
  const runtime=createForgottenDepthsLiveEncounter({world:mounted,
    owner:{read:()=>({dungeon:state}),isEncounterTerminal:()=>false},readPlayer:()=>player,
    readSession:()=>session,resident:()=>true,isCurrent:()=>true});
  const encounterRows=compileEncounters(graph,geometry,furnishing,binding).rows;
  assert.ok(encounterRows.length>0);
  for(const row of encounterRows)for(const member of row.members){
    const actorId=graph.dungeonId+'/'+graph.digest+'/'+member.id;
    assert.equal(runtime.authority.profile(actorId,member.speciesId)?.id,member.speciesId);
  }
  const prefix='fd:v1:27051:0:0/fd1:45e73d4cd889a3fc/encounter:r0.5:member:';
  assert.equal(runtime.world,mounted);
  assert.equal(runtime.candidate(prefix+'0')?.profile.id,'fd-species:vault-keeper');
  assert.equal(runtime.authority.profile(prefix+'0','fd-species:vault-keeper')?.id,'fd-species:vault-keeper');
  assert.equal(runtime.authority.profile(prefix+'1','fd-species:dungeon-mimic')?.id,'fd-species:dungeon-mimic');
  assert.equal(runtime.authority.profile(prefix+'0','fd-species:dungeon-mimic'),null);
  assert.equal(runtime.authority.authorize({id:prefix+'0',modelId:'fd-species:vault-keeper'}),false);
  const room=geometry.rooms.find(room=>room.id==='r0.5');
  player={x:room.x+.5,feet:room.y+1,z:room.z+.5,onGround:true};
  session=createLiveMobSession({world:mounted,seed,storage,resident:()=>true,biomeAt:()=>null,skyAt:()=>null,
    caveAt:()=>({underground:true}),playerAt:()=>[player.x,player.feet,player.z],encounterAuthority:runtime.authority,
    sourceRevision:runtime.readRevision,persistEncounterActors:false});
  try{
    assert.equal(runtime.admit(),prefix+'0');
    assert.ok(session.drawEntities().some(actor=>actor.id===prefix+'1'&&actor.species.id==='fd-species:dungeon-mimic'));
    assert.equal(runtime.admit(),null,'Keep the original admission id unique');
  }finally{session.dispose();}
  assert.deepEqual(mounted.save(),image);
  assert.equal(storage.length,0);
  const reopened=restoreFourRegionWorld(image,fourRegionProfile(seed,generator));
  assert.equal(reopened.generatedDungeonSite,current.base.generatedDungeonSite,'Reuse the exact immutable native entrance survey');
  assert.deepEqual(reopened.save(),image);
});

test('generated Shattered Oracle uses the original arena, player damage and encounter lease',()=>{
  const seed=27051,storage=new LocalStorage(),generator=WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const world=mountClosedV41Entrance(new Pack2LiveWorld(base),storage);
  const {graph,geometry,furnishing,binding}=world.forgottenDepthsLayout;
  const {plan}=bossArena(graph,geometry,furnishing,binding);
  assert.equal(plan.type.id,'shattered-oracle');
  assert.equal(dungeonBossProfile(plan.type.id,WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR),null);

  const state={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(field=>[field,[]])),
    discovered:graph.rooms.filter(room=>!room.secret).map(room=>room.id)};
  const [x,feet,z]=plan.center;
  const player={x:x+3,feet,z:z+3,onGround:true};
  const owner={read:()=>({dungeon:state}),isEncounterTerminal:()=>false};
  let session;
  const runtime=createForgottenDepthsLiveEncounter({world,owner,readPlayer:()=>player,readSession:()=>session,
    resident:()=>true,isCurrent:()=>true});
  session=createLiveMobSession({world,seed,storage,resident:()=>true,biomeAt:()=>null,skyAt:()=>null,
    caveAt:()=>({underground:true}),playerAt:()=>[player.x,player.feet,player.z],encounterAuthority:runtime.authority,
    sourceRevision:runtime.readRevision,persistEncounterActors:false});
  try{
    assert.equal(runtime.admit(),null,'Closed progression cannot admit the boss');
    state.openDoors=graph.edges.filter(edge=>edge.kind==='stair').map(edge=>edge.id);
    world.forgottenDepthsLayout.projectOpenDoors(state.openDoors);
    assert.equal(runtime.admit(),plan.actorId);
    assert.ok(session.drawEntities().some(actor=>actor.id===plan.actorId&&actor.species.id===plan.type.id));
    session.advance(1/30);
    assert.equal(session.dungeonBossStatus().ability,'fracture-field');
    assert.ok(session.dungeonBossPicture().vertices.length>0);
    for(let tick=0;tick<plan.patterns[0].warning;tick++)session.advance(1/30);
    assert.equal(session.dungeonBossStatus().lastPulse.hit,true);
    assert.equal(session.status().health,100-runtime.boss.profile.combat.damage);
    assert.equal(runtime.admit(),null,'A live member cannot admit twice');
    assert.equal(storage.length,0);
  }finally{session.dispose();}
});

test('generated alcove admits the original Crypt Stalker only after its scoped actor receipt',async()=>{
  const seed=27070,storage=new LocalStorage(),generator=WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const world=mountClosedV41Entrance(new Pack2LiveWorld(base),storage);
  const {graph,binding,ambushes,roomAt}=world.forgottenDepthsLayout;
  const spec=ambushes.find(({socket,approach})=>{
    const distance=Math.hypot(...socket.center.map((n,i)=>n-approach[i]-(i===1?0:.5)));
    return distance>=2&&distance<=8;
  });
  assert.ok(spec,'The v48 catacombs need an original alcove in working reach');
  const [x,feet,z]=spec.approach;
  const player={x:x+.5,feet,z:z+.5,onGround:true};
  assert.equal(roomAt(player).id,spec.roomId);
  const dungeon={schema:1,...binding.identity,...Object.fromEntries(Object.keys(binding.catalog).map(field=>[field,[]])),
    discovered:[spec.roomId]};
  let session,door,admission,defeated=false,submitted;
  const owner=createForgottenDepthsAmbushDoors({world,readPlayer:()=>player,readAmbush:()=>spec,
    readEncounterEngine:()=>session?.engine,resident:()=>true,isCurrent:()=>true,notify:()=>{}});
  const ports={read:()=>({dungeon}),isEncounterTerminal:()=>defeated,
    readAdmittedDeception:id=>owner.readActor(dungeon,door?[door]:[],admission?[admission]:[],id),
    requestDeceptionActor:id=>{owner.requestActor(dungeon,door?[door]:[],admission?[admission]:[],id,
      async (source,attemptId,evidence)=>{submitted={source,attemptId,evidence,expectedRevision:1};return true;});}};
  const runtime=createForgottenDepthsLiveEncounter({world,owner:ports,readPlayer:()=>player,
    readSession:()=>session,resident:()=>true,isCurrent:()=>true});
  const actorId=`${graph.dungeonId}/${graph.digest}/encounter:${spec.id}:member:0`;
  session=createLiveMobSession({world,seed,storage,resident:()=>true,biomeAt:()=>null,skyAt:()=>null,
    caveAt:()=>({underground:true}),playerAt:()=>[player.x,player.feet,player.z],encounterAuthority:runtime.authority,
    sourceRevision:runtime.readRevision,persistEncounterActors:false});
  try{
    assert.equal(runtime.candidate(actorId)?.profile.id,'fd-species:crypt-stalker');
    runtime.admit();
    assert.equal(submitted,undefined);
    assert.equal(session.engine.get(actorId),undefined);
    owner.begin(dungeon,[]);
    for(let tick=0;tick<spec.warning;tick++) owner.step(dungeon,async(source,attemptId,evidence)=>{
      door=owner.settle({source,attemptId,evidence,expectedRevision:0},dungeon,[]);
      return Boolean(door);
    });
    assert.ok(door);
    world.forgottenDepthsLayout.projectAmbushDoors([spec.id]);
    runtime.admit();
    assert.equal(submitted?.source,owner.actorSource);
    assert.equal(session.engine.get(actorId),undefined,'An offered admission cannot spawn before commit');
    assert.equal(owner.settleActor({...submitted,evidence:'foreign'},dungeon,[door],[]),null);
    admission=owner.settleActor(submitted,dungeon,[door],[]);
    assert.ok(admission);
    assert.ok(owner.validateAdmissions([door],[admission]));
    assert.equal(owner.validateAdmissions([door],[admission,admission]),false);
    assert.equal(owner.verifiedAdmissions([admission],{receipts:[]}),false);
    const actorEntry={request:{...submitted,sourceRevision:graph.digest},claim:`${graph.dungeonId}/${graph.digest}/${spec.id}:actor`,
      outcome:JSON.stringify({kind:'dungeon-ambush-actor-admitted',record:admission})};
    const doorEntry={request:{source:owner.source}};
    assert.equal(owner.verifiedAdmissions([admission],{receipts:[doorEntry,actorEntry]}),true);
    assert.equal(owner.verifiedAdmissions([admission],{receipts:[doorEntry,{...actorEntry,claim:actorEntry.claim+':foreign'}]}),false);
    assert.equal(owner.settleActor(submitted,dungeon,[door],[admission]),null);
    assert.equal(runtime.admit(),actorId);
    assert.ok(session.drawEntities().some(actor=>actor.id===actorId&&actor.species.id==='fd-species:crypt-stalker'));
    assert.equal(runtime.admit(),null);
    defeated=true;
    assert.equal(runtime.authority.authorize({id:actorId,modelId:spec.speciesId,center:spec.socket.center,
      revision:runtime.readRevision()}),false);
  }finally{session.dispose();}
  assert.deepEqual(world.save(),base.save());
});

test('generated dungeon admits all six original native boss profiles and keeps historical scope',()=>{
  const generator=WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
  for(const [seed,id,historical] of [
    [27051,'shattered-oracle',false], [27052,'hollow-sovereign',false], [27055,'bone-architect',true],
    [27070,'iron-colossus',false], [27077,'forbidden-archivist',true], [27083,'drowned-monarch',false],
  ]){
    const candidate=candidateForRegion(seed,0,0);
    const graph=buildGraph(candidate),geometry=buildDungeonGeometry(candidate,graph);
    const furnishing=furnishDungeon(geometry,{architectureVersion:6});
    const binding=graphStateBinding(graph,{profile:generator,sourceVersion:'fd-v47-generated-site-r1'});
    const {plan}=bossArena(graph,geometry,furnishing,binding);
    assert.equal(plan.type.id,id);
    const profile=dungeonBossProfile(id,generator);
    assert.equal(profile.body.radius,plan.type.radius);
    assert.equal(profile.body.height,plan.type.height);
    assert.equal(profile.render.model,id);
    assert.equal(Boolean(dungeonBossProfile(id,WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR)),historical);
    const view=furnishing.view();
    const world={get:(...cell)=>view.materialAt(...cell)??BLOCK.DEEPSTONE};
    assert.ok(plan.support.every(cell=>[BLOCK.STONE,BLOCK.DEEPSTONE].includes(world.get(...cell))));
    const battle=createDungeonBossBattle({plan,world,resident:()=>true,readRevision:()=>graph.digest});
    const actor={id:plan.actorId,species:profile,encounter:true,health:profile.combat.health};
    for(const [phase,fraction] of [1,.5,.25].entries()){
      actor.health=profile.combat.health*fraction;
      const pattern=plan.patterns[phase];
      const strike=environmentalCells(plan,pattern,world.get).find(([,y])=>y===plan.center[1]);
      assert.ok(strike,pattern.name);
      const player=[strike[0]+.5,strike[1],strike[2]+.5];
      assert.equal(battle.step(actor,player),null);
      assert.equal(battle.status().ability,pattern.name);
      assert.ok(battle.picture()?.vertices.length);
      for(let tick=1;tick<pattern.warning;tick++)assert.equal(battle.step(actor,player),null);
      assert.equal(battle.step(actor,player),plan.actorId);
      assert.equal(battle.status().lastPulse.hit,true);
    }
  }
  assert.equal(dungeonBossProfile('unknown-boss',generator),null);
});

test('a grounded Oracle approach uses its original room floor in the live boss arena',()=>{
  const seed=27051,generator=WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const world=mountClosedV41Entrance(new Pack2LiveWorld(base),new LocalStorage());
  const {graph,geometry,furnishing,binding,roomAt}=world.forgottenDepthsLayout;
  const {plan}=bossArena(graph,geometry,furnishing,binding);
  const species=dungeonBossProfile(plan.type.id,generator);
  const actor={id:plan.actorId,species,encounter:true,health:species.combat.health};
  const resident=()=>true;
  const battle=createDungeonBossBattle({plan,world,resident,readRevision:()=>graph.digest});
  const approach=[472.5,-208.00000994768374,169.5];
  assert.deepEqual(roomAt({x:approach[0],feet:approach[1],z:approach[2],onGround:true}),{id:'r6.7',cell:[472,-208,169]});
  assert.equal(battle.step(actor,approach,false),null);
  assert.equal(battle.status().mode,'ready');
  assert.equal(battle.picture(),null);
  assert.equal(battle.step(actor,[472.5,-208.015,169.5],true),null);
  assert.equal(battle.status().mode,'ready');
  assert.equal(battle.step(actor,approach,true),null);
  assert.equal(battle.status().ability,'fracture-field');
  assert.equal(battle.status().mode,'warning');
  assert.ok(battle.picture()?.vertices.length);
  const unresident=createDungeonBossBattle({plan,world,
    resident:([x,y,z])=>x!==472||y!==-208||z!==169,readRevision:()=>graph.digest});
  assert.equal(unresident.step(actor,approach,true),null);
  assert.equal(unresident.status().mode,'ready');
  assert.equal(unresident.picture(),null);
});

test('extended dungeon admission connects two previously refused native worlds',()=>{
  const generator=WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  for(const [seed,graphId,connection,socket,boss] of [
    [27070,'fd1:0701de8335bcb132',[647,-149,124],[771,-149,124],'iron-colossus'],
    [27193,'fd1:f264a80017c0f541',[372,-158,127],[496,-158,127],'drowned-monarch'],
  ]){
    const storage=new LocalStorage();
    const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
    const before=base.save(), site=base.generatedDungeonSite;
    assert.deepEqual(site.connection,connection);
    assert.deepEqual(site.socket,socket);
    assert.equal(base.get(...socket),BLOCK.DEEPSTONE);
    const world=mountClosedV41Entrance(new Pack2LiveWorld(base),storage);
    assert.equal(world.forgottenDepthsSource.graph,graphId);
    assert.equal(world.forgottenDepthsLayout.binding.identity.sourceVersion,'fd-v48-generated-site-r1');
    assert.equal(world.get(...socket),BLOCK.AIR);
    assert.equal(world.set(...socket,BLOCK.STONE),false);
    const runtime=createForgottenDepthsLiveEncounter({world,owner:{isEncounterTerminal:()=>false},
      readPlayer:()=>null,readSession:()=>null,isCurrent:()=>true});
    assert.equal(runtime.boss.profile.id,boss);
    assert.deepEqual(world.save(),before);
    assert.equal(storage.length,0);
  }
});

test('current profiled save opens exact paired bytes and keeps original recovery precedence',async()=>{
  const raw=new LocalStorage(),seed=19;
  const factory={databases:async()=>[],open:()=>assert.fail('Unexpected database open')};
  const {base}=await createMountainV8IsolatedWorld(String(seed),{
    confirmed:true,storage:raw,factory,generator:WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR
  });
  const storage=mountainV8Storage(raw),primary=worldSlotKey(seed);
  const journal=primary+SAVE_JOURNAL_SUFFIX,backup=primary+SAVE_BACKUP_SUFFIX;
  assert.equal(base.set(450,256,450,BLOCK.WOOD),true);
  assert.ok(saveFourRegionWorld(storage,base).ok);
  const first=storage.getItem(primary);
  assert.equal(base.set(451,256,450,BLOCK.STONE),true);
  assert.ok(saveFourRegionWorld(storage,base).ok);
  const second=storage.getItem(primary);
  const healthy=loadFourRegionWorld({getItem(name){
    assert.notEqual(name,backup,'exact paired save does not read fallback storage');
    return storage.getItem(name);
  }},seed);
  assert.equal(healthy.source,'primary');
  assert.equal(healthy.recovered,false);
  assert.equal(JSON.stringify(healthy.world.save()),second);

  storage.setItem(primary,first);
  const newer=loadFourRegionWorld(storage,seed);
  assert.equal(newer.source,'journal');
  assert.equal(newer.recovered,true);
  assert.equal(JSON.stringify(newer.world.save()),second);
  assert.equal(storage.getItem(primary),first);

  const invalid=JSON.stringify({...JSON.parse(second),unexpected:true});
  storage.setItem(primary,invalid);
  storage.setItem(journal,JSON.stringify({version:1,seed,checksum:saveFingerprint(invalid),raw:invalid}));
  assert.throws(()=>loadFourRegionWorld(storage,seed),/Unexpected biome world save fields/);
  assert.equal(storage.getItem(primary),invalid);

  storage.setItem(primary,'damaged primary');
  storage.setItem(journal,'damaged journal');
  const recovered=loadFourRegionWorld(storage,seed);
  assert.equal(recovered.source,'backup');
  assert.equal(recovered.recovered,true);
  assert.equal(JSON.stringify(recovered.world.save()),first);
  assert.equal(storage.getItem(primary),'damaged primary');
});

test('M1: existing seed-sidecars, old selection or explored-map history forbid activation',()=>{
  for(const [k,v] of [['mythwrought-v002-world-179-pack5-live-v1','{}'],
    [SELECTED_SEED_KEY,'179'],['mythwrought-exploration-v1-179','{}']]){
    const storage=new LocalStorage();storage.setItem(k,v);
    assert.throws(()=>activateFourRegionProfile(storage,179,{explicitNewWorld:true}),
      /fresh|Existing world sidecar|Previously selected/);
    assert.equal(storage.getItem(k),v,'do not change old user data');
  }
});

test('M1: signed 32-bit seed and malformed edit/rotation payloads fail closed',()=>{
  const p=fourRegionProfile(-77);
  assert.throws(()=>fourRegionProfile(2**38));
  const payload={schema:1,seed:-77,edits:[[512,5,0,3],[512,5,0,3]]};
  assert.throws(()=>restoreFourRegionWorld(payload,p),/Duplicate|noncanonical/);
  assert.throws(()=>restoreFourRegionWorld({schema:1,seed:2,edits:[]},p));
  assert.throws(()=>restoreFourRegionWorld({schema:1,seed:-77,edits:[],rotations:[[1,1,1,1]]},p));
});

test('M1: explicit export inspection recreates exact biome profile; no storage import side effects',()=>{
  const storage=new LocalStorage(),world=activateFourRegionProfile(storage,179,
    {explicitNewWorld:true});
  const c=center(SURFACE_BIOME_REGIONS[1]);
  world.set(c.x,c.top,c.z,BLOCK.AIR);
  const raw=exportFourRegionWorld(world),copy=inspectFourRegionExport(raw);
  assert.deepEqual(copy.profile,world.profile);
  assert.deepEqual(copy.save(),world.save());
  assert.throws(()=>inspectFourRegionExport(JSON.stringify({...JSON.parse(raw),version:2})));
  assert.equal(storage.getItem(worldSlotKey(179)),null);
});

test('M1: Pack2 wrapper accepts a true VoxelWorld subclass without new pack or schema IDs',()=>{
  const base=new FourRegionWorld(179),pack=new Pack2LiveWorld(base);
  const c=center(SURFACE_BIOME_REGIONS[0]),original=pack.get(c.x,c.top,c.z);
  assert.equal(original,SURFACE_BIOME_REGIONS[0].surface);
  assert.equal(pack.set(c.x,c.top,c.z,BLOCK.AIR),true);
  assert.equal(pack.get(c.x,c.top,c.z),BLOCK.AIR);
  assert.equal(pack.save().schema,1);
  assert.equal(pack.base.generationProfile.generator,base.profile.generator);
});

test('M1: genuine mesher accepts editable profile and unchanged separate legacy world',()=>{
  const profile=new FourRegionWorld(179),legacy=new VoxelWorld(179);
  const r=SURFACE_BIOME_REGIONS[0],c=center(r);
  const a=meshChunk(profile,chunkCoord(c.x),chunkCoord(c.z));
  const b=meshChunk(legacy,chunkCoord(c.x),chunkCoord(c.z));
  assert.ok(a&&b);
  profile.set(c.x,c.top,c.z,BLOCK.AIR);
  assert.ok(meshChunk(profile,chunkCoord(c.x),chunkCoord(c.z)));
  assert.equal(profile.get(c.x,c.top,c.z),BLOCK.AIR);
  assert.equal(legacy.get(c.x,c.top,c.z),new VoxelWorld(179).get(c.x,c.top,c.z),
    'legacy terrain never changes when biome world is edited');
});
