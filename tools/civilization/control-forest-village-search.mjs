// Opt-in read-only #550 archive controls. Pass the extracted handoff directory.
// No installation or fresh placement. Reservation inputs below are negative test controls only.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {rankForestVillageSites,forestVillageSiteFlag} from './forest-village-search.mjs';
import {createMountainV8CandidateWorld} from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {inspectPrimarySettlementSite,discoverProceduralSettlementSite,readSettlementPlotBearing} from '../../src/civilization/site-discovery.mjs';
import {scanVillageBearingTerrain,screenIndexedFoundation,rankExactVillageFoundationCenters} from '../../src/civilization/settlement-foundation-centers.mjs';
import {inspectExactTradePlotApproaches} from '../../src/civilization/village-plot.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {hash,bufferedBiome,lotOwners} from './fresh-prestige-lots.mjs';
import {digest,nativeOwnerGeometry,createPrestigeOwnerIndex} from './prestige-owner-claims.mjs';
const dir=process.argv[2],start=performance.now();
function get(name,pin){
  const b=readFileSync(join(dir,name));assert.equal(digest(b),pin);return JSON.parse(b);
}
const contract=get('Starfern-550-contract.json','4bd8f72c8be9ad29d7c290d1be5f9189b5d55e27376f99fdf873e60b1e81191b');
const pair=get('native.json.r2-tailor-enchanted-forest-small-02.general-store.json','d2bb5271ff1a79d047bc5be3971cac89d864e42ddda737253eae420eaeab12ad');
const report=get('native.json','6b767521e7979b3bfcd575af794a540670d04657d603d0ae291b919bbba5f01a');
const bank=get('bank.json','06814370474fb8e8433111082976fb7f260c9e0b983c66d69327b6f7513f9d91');
const candidate=nativeOwnerGeometry(pair,contract);
const {seed,origin,road,owner,version}=candidate;
assert.equal(version,'d2024889247d6cf23d504b7b57132968e18a9934655223d179490939cf09e282');
const accepted=report.results[0].accepted;
assert.deepEqual([candidate.placementSha256,candidate.pavingSha256,origin],[accepted.stageSha256,accepted.pavedStageSha256,accepted.origin]);
assert.deepEqual(openVillagePlacementStage(pair.placement,villagePlacementStageScope(pair.placement)).stage.before,bank.before);
assert.deepEqual([hash(bank.before),hash(report.site),report.saveUnchanged,road.length],[bank.beforeSha256,bank.siteSha256,true,4]);
const generator='mythwrought-world-ascension-v120';
async function open(seed){
  const map=new Map(),storage={get length(){return map.size;},key:i=>[...map.keys()][i]??null,
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
  const {world}=await createMountainV8CandidateWorld(String(seed),{confirmed:true,storage,generator,
    factory:{databases:async()=>[],open(){throw Error('read only');}},locks:{request:(name,{mode},run)=>run({name,mode})},
    allowSurveyedFrontierFallback:true,allowRotatedStairFallback:true});
  const read=()=>readVillagePlacementSave(storage,seed,{includePack3:true}),before=read();
  return {world,before,verify(){assert.equal(world.save().edits.length,0);assert.deepEqual(read(),before);}};
}
function indexed(world,site){
  const scan=scanVillageBearingTerrain(world,site,(x,z)=>readSettlementPlotBearing(world,x,z,site.biome),()=>true,32);
  let step;do{step=scan.next();}while(!step.done);
  return {terrain:step.value,centers:rankExactVillageFoundationCenters(site,contract,step.value,()=>false,[],32)};
}
const {world,before,verify}=await open(seed);
assert.deepEqual(before,bank.before);
const region=[-2,5],observations=[],options={firstSeed:1775983142,occupied:()=>false,deadline:performance.now()+15000,observations};
assert.throws(()=>rankForestVillageSites(world,contract,[region],{...options,firstSeed:seed}),/Independent/);
assert.throws(()=>rankForestVillageSites(world,{...contract,setbacks:0},[region],options),/registration/);
assert.deepEqual(rankForestVillageSites(world,contract,[region],{...options,deadline:0}),[]);
assert.deepEqual(rankForestVillageSites(world,contract,[region],{...options,skip:[candidate.site]}),[]);
assert.equal(inspectPrimarySettlementSite(world,...region).refusal.reason,'insufficient-dry-bearing');
const ranked=rankForestVillageSites(world,contract,[[2,-1],[-2,1],[0,-1],region,region],options);
assert.equal(observations[0].reason,'wrong-class-or-biome');
assert.equal(observations[1].reason,'no-dry-descriptor');
assert.equal(ranked.length,2);
const [winner]=ranked;
assert.deepEqual(winner.site,report.site);
assert.equal(forestVillageSiteFlag(world,winner),'--village-site=0');
assert.throws(()=>forestVillageSiteFlag(world,{...winner,ordinal:1}),/Changed/);
assert.throws(()=>forestVillageSiteFlag(world,{...winner,site:{...winner.site,center:origin}}),/Changed/);
const view={...winner.site,center:[report.terrainCenter[0],winner.site.center[1],report.terrainCenter[1]]};
const {terrain,centers}=indexed(world,view);
assert.equal(centers.length,2);
assert.equal(screenIndexedFoundation(terrain,contract,origin[0],origin[2],0),undefined);
assert(bufferedBiome(seed,winner.site.biome,origin[0],origin[2],35,36));
const lanes=inspectExactTradePlotApproaches(world,winner.site,contract,candidate);
assert.deepEqual(lanes.map((l,i)=>({...l.anchor,road:contract.entrances[i].road})),accepted.mountedEntrances);
assert.equal(lanes[0].route.length,5);
assert(inspectExactTradePlotApproaches(world,winner.site,contract,candidate,
  {isReserved:(x,z)=>x===origin[0]+17&&z===origin[2]-1})[0].route.length<5);
verify();
console.log('Exact stock clearing, primary refusal, class, duplicates, dry land, descriptor, indexed footprint and approach',JSON.stringify(observations));
// Only a synthetic collision control. No queue credit.
const reservations=[{...candidate,owner:owner+'-control',stage:'reserved'}];
const mask=createPrestigeOwnerIndex({queueRevision:1,ownerSnapshot:{
  schema:'mythwrought.local-claim-snapshot.v1',queueRevision:1,reservations,claims:[],unknown:[]}}).forSeed(seed);
const clash=lotOwners(seed,mask,[]).review(candidate);
assert.equal(clash.clear,false);
assert.deepEqual(clash.observation.conflicts.map(c=>c.reason),['road-road','plot-plot']);
assert.throws(()=>lotOwners(seed,{...mask},[]),/compiled/);
console.log('Synthetic overlap on real plot and road refused. Uncompiled owner mask refused.');
// Fixed-window controls. The original two search windows were not provided.
for(const [n,region] of [[27379,[1,0]],[27194,[2,0]]]){
  const check=await open(n),site=discoverProceduralSettlementSite(check.world,...region);
  const {centers}=indexed(check.world,site);
  console.log(n,region,site.center,'unshifted reach 32 centers',centers.length);
  assert.equal(centers.length,0);
  check.verify();
}
console.log('All controls passed',Math.round(performance.now()-start),'ms');
