import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {M8_MOUNTAIN_GENERATOR,VEILREACH_GENERATOR,
  M7_ENVIRONMENT_GENERATOR,usesMountainV8Terrain} from '../src/environment-ground.mjs';

const main=readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');
const browser=readFileSync(new URL('../scripts/ci/manual-biomes-m2-live-webgl2.mjs',import.meta.url),'utf8');
const workflow=readFileSync(new URL('../.github/workflows/manual-four-biomes-m2-live.yml',import.meta.url),'utf8');
test('M2 live: legacy startup path remains in place; profiled seeds opt into authoritative loader',()=>{
  assert.match(main,/const storedProfile=readFourRegionProfile\(localStorage,seed\)\?\.profile;\s*if\(storedProfile\)\{/);
  assert.match(main,/if\(usesMountainV8Terrain\(storedProfile\.generator\)!==isolatedMountain\)/);
  assert.equal(usesMountainV8Terrain(M8_MOUNTAIN_GENERATOR),true);
  assert.equal(usesMountainV8Terrain(VEILREACH_GENERATOR),true);
  assert.equal(usesMountainV8Terrain(M7_ENVIRONMENT_GENERATOR),false);
  assert.equal(usesMountainV8Terrain(undefined),false);
  assert.match(main,/if\(isolatedMountain\)throw Error\('No isolated Mountain V8 world for this seed'\)/);
  assert.match(main,/openM2World\(localStorage,planM2WorldChoice\(String\(seed\)\),\{authoredTerrain\}\)/);
  assert.match(main,/const result=loadWorldSafe\(localStorage,seed\)/);
  assert.match(main,/loadPack2LiveWorld\(localStorage,result\.world\)/);
  assert.doesNotMatch(main,/createSurfaceBiomeWorldView\(/);
});
test('M2 live: separate new-world selection requires explicit confirmation and unused seed',()=>{
  assert.match(main,/createFourBiomeButton\.id='createFourBiomeWorld'/);
  assert.match(main,/if\(next===world\.seed\)throw Error/);
  assert.match(main,/window\.confirm\('CREATE A NEW FOUR-BIOME WORLD/);
  assert.match(main,/planM2WorldChoice\(seedInput\.value,M2_WORLD_MODE\.CREATE_FOUR,\{confirmed:true\}\)/);
  assert.match(main,/saveM2World\(localStorage,loaded\.world\)/);
  assert.match(main,/new unused seed/);
});
test('M2 live: saves and seed switching use profiled baseline without changing legacy save path',()=>{
  assert.match(main,/if\(world\.base instanceof FourRegionWorld\)\{\s*const result=relicRuntime\?\.saveOreWorld\(world\)\?\?saveM2World\(localStorage,world\)/);
  const oreSave=main.slice(main.indexOf('function saveOreWorld('),main.indexOf('const oreHost='));
  assert.match(oreSave,/if\(!savingOre\|\|candidate!==relicWorld\)return null/);
  assert.match(oreSave,/saveM2World\(view,relicWorld,\{includeReadback:true\}\)/);
  assert.match(main,/const overlay=savePack2LiveWorld\(localStorage,world\);/);
  assert.match(main,/const result=saveWorldSafe\(localStorage,world\);/);
  assert.match(main,/const result=candidate\.base instanceof FourRegionWorld\?/);
});
test('M2 live: exports include profile, and unsafe import/vault/mirror restore refuse',()=>{
  assert.match(main,/JSON\.parse\(exportM2World\(world\)\)/);
  assert.match(main,/if\(profiled\)inspectM2WorldExport\(data,\{authoredTerrain:world\.base\.authoredTerrain\}\)/);
  assert.match(main,/const examined=inspectM2WorldExport\(rawImport\)/);
  assert.match(main,/readFourRegionProfile\(localStorage,imported\.seed\)/);
  assert.match(main,/prepareSnapshotRestore\(snapshot\.raw,snapshot\.seed\)/);
  assert.match(main,/prepareSnapshotRestore\(snap\.raw,seed\)/);
  assert.match(main,/readFourRegionProfile\(localStorage,seed\)\?\.profile/);
  assert.match(main,/JSON\.stringify\(profile\)!==JSON\.stringify\(restored\.base\.generationProfile\)/);
  assert.match(main,/if\(profile\)throw Error\('A legacy snapshot cannot replace a seed/);
});
test('M2 live: authentic browser script captures all four with independent sizes and real saves',()=>{
  assert.match(browser,/chromium\.launch/);
  assert.match(browser,/page\.goto\(url/);
  assert.match(browser,/page\.screenshot/);
  assert.match(browser,/page\.reload/);
  assert.match(browser,/fourBiomeProfile/);
  assert.match(browser,/editBiomeCell/);
  assert.match(browser,/\[667,375\]/);
  assert.match(browser,/\[844,390\]/);
  assert.match(browser,/\[932,430\]/);
  assert.match(workflow,/ubuntu-24\.04/);
  assert.match(workflow,/manual-biomes-m2-live-webgl2\.mjs/);
});
