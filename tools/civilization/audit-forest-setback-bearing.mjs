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
const [priorPath, widerPath, out] = process.argv.slice(2);
assert.ok(priorPath && widerPath && out, 'Provide the original layout report, wider report and a fresh output path');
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
const { catalog, qualifiedVersions } = await openOrdinaryDesertProduction({ assets:new URL('http://localhost/assets/civilization/'),
 async fetcher(url) {
  const path=new URL(url).pathname.slice('/assets/civilization/'.length);
  catalogReads.push(path);
  return new Response(await readFile(new URL(path,assets)));
 }});
assert.equal(qualifiedVersions,194);
const known = new Map();
function classifyColumn(x,z) {
 const key=x+','+z;
 if (known.has(key)) return known.get(key);
 let failure;
 if(settlementBiomeAt(x,z,seed)!==site.biome) failure='different-biome';
 else {
  const bearing=readSettlementPlotBearing(world,x,z,site.biome);
  if(bearing?.water) failure='water';
  else if(!bearing) {
   const terrace=world.base.shatteredPeaksTerraceTopY(x,z);
   for(let y=Math.max(WORLD_MAX_Y,terrace??WORLD_MAX_Y);y>=2;y--) {
    const id=world.get(x,y,z);
    if(id===BLOCK.AIR) continue;
    const protectedAtTop=settlementCellProtected(world,x,y,z);
    if(!protectedAtTop&&(id===ENVIRONMENT_GROUND.aetherLeaves||id===ENVIRONMENT_GROUND.moonLeaves)) continue;
    const protectedWithinBearingEnvelope=Array.from({length:5},(_,i)=>y+i-2)
      .some(y=>settlementCellProtected(world,x,y,z));
    failure=protectedWithinBearingEnvelope?'protected-bearing-envelope':'native-bearing-unavailable';
    break;
   }
   failure??='no-native-solid';
  }
 }
 known.set(key,failure??null);
 return failure;
}
const [house, barn, , , secondHouse]=source.strongestRefusedLayout.plots;
assert.ok([house,barn,secondHouse].every(row=>row.turns===0));
const mediumId='r1:house:enchanted-forest:medium:002';
const medium = wider.strongestRefusedLayout.plots.find(({canonicalId})=>canonicalId===mediumId);
assert.equal(medium.turns,0);
const samples = [[house,house.canonicalId],[barn,barn.canonicalId],[secondHouse,secondHouse.canonicalId],
 [medium,mediumId],[secondHouse,mediumId]];
const deltas=[-6,-3,0,3,6], classification = 'village';
const rows = [];
for(const [anchor,id] of samples) {
 const row=catalog.get(id);
 assert.ok(row?.settlements.includes(classification));
 if (anchor.canonicalId===id) assert.equal(row.sourceVersion,anchor.sourceVersion);
 const {[0]:x0,[2]:z0}=anchor.origin;
 const {dimensions:[w,,d],foundations,setbacks}=row.placement;
 assert.ok(row.placement.orientations.includes(0));
 const contacts=new Set(foundations.map(([x,z])=>x+','+z));
 const poses=[];
 for(const dz of deltas) for(const dx of deltas) {
  const counts={},[x,z]=[x0+dx,z0+dz];
  for(let fz=-setbacks;fz<d+setbacks;fz++)for(let fx=-setbacks;fx<w+setbacks;fx++) {
   const failure = classifyColumn(x+fx,z+fz);
   if(!failure) continue;
   const location=fx<0||fx>=w||fz<0||fz>=d?'setback':contacts.has(fx+','+fz)?'foundation':'other-footprint';
   const column = counts[location]??={};
   column[failure]=(column[failure]??0)+1;
  }
  poses.push({origin:[x,z],counts});
 }
 rows.push({id,sourceVersion:row.sourceVersion,anchor:anchor.origin,anchorId:anchor.canonicalId,turns:0,
   footprint:[w,d],setbacks,foundations:contacts.size,poses});
}
assert.equal(JSON.stringify(world.save()),worldBefore);
assert.equal(JSON.stringify([...values]),storeBefore);
assert.ok(catalogReads.every(path=>!/[a-f0-9]{64}\.json\.gz$/.test(path)));
const report={scope:'Undisturbed native bearing columns at exact captured Forest site anchors and adjacent phases',
  seed,generator,site:site.id,baselineReportSha256:priorHash,widerReportSha256:widerHash,rows,columns:known.size,
  rendererOrClearanceChecked:false,originalGeometryReads:0,ms:Math.round(performance.now()-started)};
await writeFile(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
for(const row of rows){
 const rejected=row.poses.filter(({counts})=>Object.keys(counts).length);
 const setbackOnly=rejected.filter(({counts})=>counts.setback&&!counts.foundation&&!counts['other-footprint']);
 const reasons={};
 for(const {counts} of rejected)for(const [location,failures] of Object.entries(counts))for(const [failure,count] of Object.entries(failures)) {
  const bucket=reasons[location]??={};bucket[failure]=(bucket[failure]??0)+count;
 }
 console.log(JSON.stringify({id:row.id,anchor:row.anchor,poses:row.poses.length,rejected:rejected.length,setbackOnly:setbackOnly.length,reasons}));
}
console.log(JSON.stringify({columns:known.size,ms:report.ms,output:out}));
