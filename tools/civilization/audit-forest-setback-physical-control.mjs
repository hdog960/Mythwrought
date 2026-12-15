import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { ENVIRONMENT_GROUND, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../../src/environment-ground.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt,
  settlementCellProtected } from '../../src/civilization/site-discovery.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { BLOCK } from '../../src/voxel.mjs';
const [priorPath, widerPath, microgridPath, out] = process.argv.slice(2);
const beforeBytes = await readFile(priorPath);
const priorHash = createHash('sha256').update(beforeBytes).digest('hex');
assert.equal(priorHash, '3ee07718647c82bb83ed0d29d043a4476b72d6c4741077fe0b753e48185c74c7');
const [source] = JSON.parse(beforeBytes).rows;
const widerBytes = await readFile(widerPath);
const widerHash = createHash('sha256').update(widerBytes).digest('hex');
assert.equal(widerHash,'34e0c49ebe1dcbae584ab131d31fdd1a33b4a9920331cfc74efdd36c84d68ae4');
const [wider] = JSON.parse(widerBytes).rows;
const { seed, generator, site } = source;
assert.equal(generator, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR);
const started = performance.now();
const values=new Map(), storage={get length(){return values.size;},key:index=>[...values.keys()][index]??null,
 getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};
const {world}=await createMountainV8CandidateWorld(String(seed),{confirmed:true,generator,storage,
 factory:{databases:async()=>[],open(){throw Error('Native bearing sample opens no optional database');}},
 locks:{request:(name,{mode},run)=>run({name,mode})},allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true});
assert.equal(world.base.generationProfile.generator,generator);
assert.deepEqual(discoverProceduralSettlementSite(world,-3,1),site);
mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
const worldBefore = JSON.stringify(world.save()), storeBefore = JSON.stringify([...values]);
assert.equal(world.save().edits.length, 0);
const assets = new URL('../../assets/civilization/',import.meta.url), catalogReads=[];
const { catalog, qualifiedVersions, buildHearthsDoorSuccessor } = await openOrdinaryDesertProduction({ assets:new URL('http://localhost/assets/civilization/'),
 async fetcher(url) {
  const path=new URL(url).pathname.slice('/assets/civilization/'.length);
  catalogReads.push(path);
  return new Response(await readFile(new URL(path,assets)));
 }});
assert.equal(qualifiedVersions,194);

import { gunzipSync } from 'node:zlib';
import { createHearthRoofScreen } from '../../src/civilization/hearth-materializer.mjs';
import { settlementRegionContains } from '../../src/civilization/site-discovery.mjs';

const microgridInput = await readFile(microgridPath);
const microgridBytes = microgridPath.endsWith('.gz') ? gunzipSync(microgridInput) : microgridInput;
const microgridSha256 = createHash('sha256').update(microgridBytes).digest('hex');
assert.equal(microgridSha256, '5c399129a5e3582703a86b37556c0b1b64546e7c36294e6df6d492516606debb');
const microgrid = JSON.parse(microgridBytes);
assert.deepEqual([microgrid.baselineReportSha256,microgrid.widerReportSha256,microgrid.seed,microgrid.generator,microgrid.site],
  [priorHash,widerHash,seed,generator,site.id]);

const productUrl = new URL('../../src/civilization/village-plot.mjs', import.meta.url);
const productText = (await readFile(productUrl,'utf8')).replace(/\r\n/g,'\n');
const productSha256 = createHash('sha256').update(productText).digest('hex');
assert.equal(productSha256,'0371a998c446be6e04c931dad56e2ccb62c160f74cbf23a474bcb7a18c451330');
const sourceText = productText.replace(/(from\s+)(['"])(\.[^'"]+)\2/g,(_m,a,b,c)=>a+b+new URL(c,productUrl).href+b)
  + '\nexport { createPlotPlanner };';
const file = source => 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
// Use the exact owner for both observations and isolate one off-footprint prerequisite.
const option = 'clearance = createPlotClearanceCache(world), adaptEntranceTerrain = false,';
const gate = "if (surface?.kind !== surfaceKind) return { ok: false, reason: 'plot-surface' };";
assert.equal(sourceText.split(option).length,2);
assert.equal(sourceText.split(gate).length,2);
const controlText = sourceText.replace(option,option+' expectedSetbackMisses,').replace(gate,`
        if (surface?.kind !== surfaceKind) {
          const inFootprint = px >= x && px < x + width && pz >= z && pz < z + depth;
          if (!inFootprint && expectedSetbackMisses?.has(px + ',' + pz) &&
              settlementBiomeAt(px,pz,world.seed) === site.biome) continue;
          return { ok: false, reason: 'plot-surface' };
        }`);
const {createPlotPlanner: original} = await import(file(sourceText));
const {createPlotPlanner: control} = await import(file(controlText));

function protectedBearingEnvelope(x,z) {
 const terrace=world.base.shatteredPeaksTerraceTopY(x,z);
 for(let y=Math.max(WORLD_MAX_Y,terrace??WORLD_MAX_Y);y>=2;y--) {
  const id=world.get(x,y,z);
  if(id===BLOCK.AIR) continue;
  if(!settlementCellProtected(world,x,y,z)&&(id===ENVIRONMENT_GROUND.aetherLeaves||id===ENVIRONMENT_GROUND.moonLeaves)) continue;
  return [-2,-1,0,1,2].some(delta=>settlementCellProtected(world,x,y+delta,z));
 }
 return true;
}
const isReserved = (x,z) => !settlementRegionContains(-3,1,x,z);
const roof = createHearthRoofScreen(catalog,buildHearthsDoorSuccessor);
const rows = [];
for(const sample of microgrid.rows) {
 const wanted = sample.poses.filter(({counts})=>counts.setback&&!counts.foundation&&!counts['other-footprint']);
 if(!wanted.length) continue;
 const {id,sourceVersion,turns,footprint:[w,d],setbacks}=sample;
 const entry = catalog.get(id);
 assert.equal(entry.sourceVersion,sourceVersion);
 await roof.preparePlot(entry,site);
 const planPlacement = (_shape,pose,terrain)=>catalog.planPlacement(id,{settlement:site.classification,version:sourceVersion,...pose},terrain);
 for(const {origin:[x,z],counts} of wanted) {
  const expectedSetbackMisses = new Set();
  for(let dz=-setbacks;dz<d+setbacks;dz++)for(let dx=-setbacks;dx<w+setbacks;dx++) {
   const px=x+dx,pz=z+dz;
   assert.equal(isReserved(px,pz),false);
   assert.equal(settlementBiomeAt(px,pz,seed),site.biome);
   const bearing=readSettlementPlotBearing(world,px,pz,site.biome);
   assert.ok(!bearing?.water);
   if(bearing)continue;
   assert.ok(dx<0||dx>=w||dz<0||dz>=d,'The original foundation rectangle has a missing column');
   assert.equal(protectedBearingEnvelope(px,pz),false);
   expectedSetbackMisses.add(px+','+pz);
  }
  assert.equal(expectedSetbackMisses.size,counts.setback['native-bearing-unavailable']);
  const measured=[];
  const options={isReserved,supportApproach:true,detourApproach:true,
    screenPose(pose){
      const decision=roof.screenPose(entry,pose);
      measured.push({pose,decision});
      return decision;
    }};
  const current = original(world,site,entry.placement,planPlacement,site.classification,options)(x,z,turns);
  assert.deepEqual(current,{ok:false,reason:'plot-surface'});
  assert.deepEqual(measured,[]);
  const compared = control(world,site,entry.placement,planPlacement,site.classification,{...options,expectedSetbackMisses})(x,z,turns);
  rows.push({id,sourceVersion,turns,origin:[x,z],expectedSetbackMisses:[...expectedSetbackMisses],
    baseline:current,compared,existingRoofDecisions:measured});
 }
}
assert.equal(rows.length,13);
assert.equal(JSON.stringify(world.save()),worldBefore);
assert.equal(JSON.stringify([...values]),storeBefore);
const refusalCounts = {};
for(const row of rows) if(!row.compared.ok) refusalCounts[row.compared.reason]=(refusalCounts[row.compared.reason]??0)+1;
const report = { scope:'Read-only exact stock plot and authored footprint versus the setback bearing prerequisite',
  seed,generator,site:site.id, productSha256,microgridSha256,baselineReportSha256:priorHash,widerReportSha256:widerHash,
  tested:rows.length,accepted:rows.filter(({compared})=>compared.ok).length,refusalCounts,rows,
  originalGeometryReads:catalogReads.filter(path=>/[a-f0-9]{64}\.json\.gz$/.test(path)).length,
  ms:Math.round(performance.now()-started)};
await writeFile(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({tested:report.tested,accepted:report.accepted,refusalCounts,originalGeometryReads:report.originalGeometryReads,
  ms:report.ms, positives:rows.filter(({compared})=>compared.ok).map(({id,compared})=>({id,origin:compared.candidate.plan.origin}))}));
