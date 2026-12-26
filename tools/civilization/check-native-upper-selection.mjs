// Offline regression only. Real pinned original, Builder and stock selectors.
// The flat array, claims and reservation are test controls. There is no lot receipt.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { intrinsicHearthContract } from './qualify-residential-building-family.mjs';
import { openSurvey, nativeUpperSelection } from './upper-resident-alignment.mjs';
import { createPrestigeOwnerIndex } from './prestige-owner-claims.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { supportsOrdinaryInstitutionHillSite } from '../../src/civilization/ordinary-theater-hill.mjs';
import { originalRegionalTownBaths } from '../../src/civilization/ordinary-town-baths.mjs';
const start = performance.now(), withinDeadline = () => performance.now() - start < 90000;
const builder = process.argv[2], load = p => import(pathToFileURL(resolve(builder,p)));
const { createHearthFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
const { createPlacementContract, planBuildingPlacement } = await load('src/building-pool/unified/placement.mjs');
const id = 'r1:bathhouse:desert:large:004', version = '41879c6c6e48491125ae73b34e9af9f1cabdb2fbc5f7801e699edf9369820360';
const seed = 2131249359, x = 4322, z = -399;
const { args: { overlay } } = await openSurvey(builder,id,version,9,seed,withinDeadline);
const contract = intrinsicHearthContract(overlay.original,version,0,createHearthFixtureContract,createPlacementContract);
const contractSha256 = createHash('sha256').update(JSON.stringify(contract)).digest('hex');
assert.equal(contractSha256,'e94119a5efb25c26e2e02837d1d54b5a7f378a050592ff9d8a49dd7b650e80d6');
assert.deepEqual(contract.entrances,[{at:[56,1,2],facing:'north',road:true}]);
assert.equal(contract.foundations.length,4713);
const site = { biome:'desert', classification:'town' };
assert(!Object.values(originalRegionalTownBaths).flat().some(r => r.canonicalId === id));
assert(!supportsOrdinaryInstitutionHillSite(site,contract));
console.log('Pinned historical contract',contractSha256,'Town receiver unavailable as expected');
// Same dispatch gates, independent genuine registered Town contract.
const rime = originalRegionalTownBaths.snow.find(r=>r.canonicalId === 'r1:bathhouse:snow:large:003');
const { sources, inherited } = await openPinnedBuilderSources(builder);
const { blueprint } = await readPinnedBlueprint(inherited,sources.get(rime.canonicalId));
const snow = intrinsicHearthContract(blueprint,rime.sourceVersion,0,createHearthFixtureContract,createPlacementContract);
assert.equal(createHash('sha256').update(JSON.stringify(snow)).digest('hex'),rime.placementContractSha256);
assert(supportsOrdinaryInstitutionHillSite({classification:'town',biome:'snow'},snow));
assert(!supportsOrdinaryInstitutionHillSite(site,snow));
console.log('Registered Rimevault contract verified, Snow only',rime.placementContractSha256);
const size = 114, stride = size+1;
const terrain = {size,stride,startX:x-2,startZ:z-18,top:new Int16Array(size*size).fill(8),
  missing:new Uint32Array(stride*stride)};
const district = { trees:[] };
const base = { generationProfile:{ generator:'mythwrought-world-ascension-v120' }, edits:new Map(),
  surfaceLandmarkReserved:()=>false, liveDistrictAt:()=>district, environmentCaves:new Map(),
  naturalUnderworldCutAt:()=>false, shatteredPeaksDiscoveryReserves:()=>false };
const world = { seed, base, edits:base.edits, get:(a,y,b) => y <= 8 ? 3 : 0 };
function index(reservations=[]) {
  return createPrestigeOwnerIndex({queueRevision:1,ownerSnapshot:{schema:'mythwrought.local-claim-snapshot.v1',
    queueRevision:1,claims:[],unknown:[],reservations}}).forSeed(seed);
}
let valid = true, rechecks = 0;
function screen(extra = {}, info = site) {
  return nativeUpperSelection(world,info,contract,overlay,{owners:index(),queueRevision:1,contractSha256,
    current:()=>valid,withinDeadline,isReserved:()=>false,recheck:()=>rechecks++,...extra});
}
const gate = screen(), t = performance.now();
const ranked = gate.hills(terrain);
assert(ranked.poses.length,JSON.stringify(ranked));
const parcel = ranked.poses[0];
assert.deepEqual(parcel.center,[x+54,9,z+30]);
console.log('Synthetic stock nominations',ranked.upper,'ms',Math.round(performance.now()-t));
function scan(ox,oz,acceptPlacement) {
  const it = scanHearthPlot(world,site,contract,planBuildingPlacement,'town',{
    centers:[[ox+54,9,oz+30]],radius:1,stride:1,tradeApproach:true,
    bearingColumnAt:()=>({topY:8,water:false}),
    screenFoundation:(a,b)=>a===ox && b===oz ? undefined : 'outside-control',
    acceptPlacement,
  });
  let result;
  do { result = it.next(); } while (!result.done);
  return result.value;
}
const positive = scan(x,z,c => gate.beforeMount(c,world,parcel) ?? true);
assert(positive.candidate,JSON.stringify(positive.refusals));
assert.equal(gate.stats.last.peak.bytes,878400);
const negative = scan(x-2,z-1,c => gate.beforeMount(c,world) ?? true);
assert.equal(negative.candidate,null);
assert.equal(negative.refusals['source-upper-budget'],1);
assert.equal(gate.stats.first.detail.bytes,915000);
assert.equal(gate.stats.direct,1);
console.log('Stock scan and direct composition', JSON.stringify(gate.stats));
const c = positive.candidate;
const held = {owner:'test',stage:'reserved',seed,version,origin:[x+500,0,z],dimensions:[1,1,1],turns:0,road:[c.approaches[0].at(-1)]};
assert.equal(screen({owners:index([held])}).beforeMount(c,world),'owner-overlap');
assert.equal(screen({owners:index([{...held,origin:[x+30,0,z+35]}])}).hills(terrain).poses.length,0);
assert.equal(screen({isReserved:()=>true}).hills(terrain).poses.length,0);
assert.equal(screen({isReserved:()=>true}).beforeMount(c,world),'reserved-approach');
assert.throws(()=>screen({}, {...site,biome:'snow'}),/scope/);
assert.throws(()=>screen({contractSha256:version}),/contract/);
assert.throws(()=>screen({queueRevision:2}));
assert.throws(()=>screen({owners:undefined}),/Invalid owner snapshot/);
assert.throws(()=>screen({withinDeadline:()=>false}).hills(terrain),/Expired/);
assert.throws(()=>gate.beforeMount({...c,approaches:[]},world),/approach/);
assert.throws(()=>gate.beforeMount({...c,plan:{...c.plan,origin:[x,10,z]}},world,parcel),/grade/);
// Force a terrain-only overage in the same owner without overlapping a
// single authored cell. The real mesher must charge the extra cube faces.
const used = new Set(overlay.staticPlacements.map(r=>r.at.join()));
const additions = new Set();
for (let a=4352; a<4368 && additions.size<12; a+=2)
  for (let b=-368; b<-352 && additions.size<12; b+=2)
    if (!used.has([a-x,25,b-z].join())) additions.add([a,34,b].join());
assert.equal(additions.size,12);
const extra = {...world, get:(a,y,b) => additions.has([a,y,b].join()) ? 3 : world.get(a,y,b)};
assert.equal(gate.beforeMount(c,extra,parcel),'terrain-upper-budget');
console.log('Same plan plus 12 disjoint fixture cubes rejected by direct terrain composition');
base.surfaceLandmarkReserved = () => true;
assert.equal(screen().hills(terrain).poses.length,0);
assert.equal(gate.beforeMount(c,world,parcel),'occupied-upper-cell');
assert.equal(rechecks,1);
valid = false;
assert.throws(()=>gate.checkCurrent(),/Expired/);
console.log('PASS protected terrain, footprint and road, owner revision, contract, biome, grade, approach, deadline, stale state. Total ms',Math.round(performance.now()-start));
