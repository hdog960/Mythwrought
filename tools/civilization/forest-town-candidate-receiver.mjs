import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {allowsNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {briarhallCuringBarn,isExactBriarhallTownPlot} from '../../src/civilization/original-fiber-barns.mjs';
import {isSettlementSizeEligible} from '../../src/civilization/settlement-catalog-offer.mjs';
import {settlementClassAtRegion,settlementRegionContains,proceduralSettlementSites} from '../../src/civilization/site-discovery.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex'),sha=b=>createHash('sha256').update(b).digest('hex');
const handles=new WeakMap(),same=(a,b)=>hash(a)===hash(b);
const exactNativePin='569dd99e77136295e0cba36729b7111a25223481e03607b3d991121065cff96d';
const evidence=new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-v1194-three-forest-runtime-bindings-native.json.gz',import.meta.url);
const id=briarhallCuringBarn.canonicalId,version=briarhallCuringBarn.sourceVersion;
function parseSite(site) {
  const match=/^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/.exec(site?.id??'');
  if(!match||site.classification!=='town'||site.biome!=='enchanted-forest'||!Array.isArray(site.center)||site.center.length!==3||!site.center.every(Number.isSafeInteger))return null;
  const [seed,rx,rz]=match.slice(1).map(Number);
  if(seed!==(seed|0)||settlementClassAtRegion(seed,rx,rz)!=='town'||!settlementRegionContains(rx,rz,site.center[0],site.center[2]))return null;
  return {seed,rx,rz};
}
/** Candidate-only. Native geometry/workday evidence binds this frozen original,
 * never full Forest Town discovery, production admission, or placement-owner authority. */
export async function openForestTownCandidateReview({builder,stock,site,alternate=0,heldLots=[]}={}){
  const region=parseSite(site);
  if(!region||!Number.isSafeInteger(alternate)||alternate<0||alternate>2||typeof builder!=='string'||
    !Array.isArray(heldLots)||heldLots.length>32||heldLots.some(r=>!Array.isArray(r)||r.length!==4||!r.every(Number.isSafeInteger)||r[0]>=r[2]||r[1]>=r[3]||
    (r[2]-r[0])>128||(r[3]-r[1])>128||!settlementRegionContains(region.rx,region.rz,r[0],r[1])||!settlementRegionContains(region.rx,region.rz,r[2]-1,r[3]-1)))return null;
  const base=stock?.catalog?.get(id);
  if(!base||base.canonicalId!==id||base.biome!==site.biome||base.category!=='farm-barn'||base.size!=='large'||
      base.sourceVersion||base.placement||!Array.isArray(base.settlements)||base.settlements.length!==0||!isSettlementSizeEligible('town',base.size)||
      !allowsNewAlphaBuilding({canonicalId:id,sourceVersion:version}))return null;
  const bytes=await readFile(evidence);assert.equal(sha(bytes),exactNativePin);
  const report=JSON.parse(gunzipSync(bytes)),rows=report.results.filter(r=>r.canonicalId===id&&r.sourceVersion===version);assert.equal(rows.length,1);
  const [row]=rows,work=row.workday;
  assert.deepEqual([row.state,row.biome,row.category,row.turns,work.occupation,work.liveCoverage,work.verifiedMovementTicks,work.route,work.visitor.cell],
    ['native-compatible','enchanted-forest','farm-barn',0,'barn-worker',true,[622,622],briarhallCuringBarn.routeOffset,briarhallCuringBarn.publicCell]);
  assert.deepEqual(row.fixtureOverrides,[]);
  const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(id),meta=frozen.inherited.get(id);
  assert.deepEqual([report.builderHead,report.builderTree,row.producer.path,row.producer.blob],[frozen.builderHead,frozen.builderTree,original.sourcePath,original.sourceBlob]);
  assert.equal(frozen.git('rev-parse',frozen.builderHead+':'+original.sourcePath),original.sourceBlob);
  const {blueprint}=await readPinnedBlueprint(frozen.inherited,original);
  assert.deepEqual([original.version,hash(blueprint),blueprint.category,blueprint.biome,meta.size],[version,version,'farm-barn','enchanted-forest','large']);
  const load=name=>import(pathToFileURL(resolve(builder,name)));
  const {createPlacementContract,planBuildingPlacement}=await load('src/building-pool/unified/placement.mjs');
  const {createHearthFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
  const placement=createHearthFixtureContract(blueprint,{sourceVersion:version,turns:0,maxFoundationCells:blueprint.placements.filter(c=>c.role==='foundation').length*4});
  assert.deepEqual(createPlacementContract(row.placement),placement);assert.deepEqual(placement.dimensions,[31,17,33]);assert.deepEqual(placement.orientations,[0]);
  const entry=Object.freeze({canonicalId:id,sourceVersion:version,biome:site.biome,category:base.category,size:base.size,placement,settlements:Object.freeze(['town'])});
  const source=Object.freeze({canonicalId:id,sourceVersion:version,placementContractSha256:hash(placement),turns:0});
  const exact=(key,o)=>key===id&&o?.version===version&&o.settlement==='town';
  const catalog=Object.freeze({get:key=>key===id?entry:null,loadBlueprint:(key,o)=>exact(key,o)?structuredClone(blueprint):null,
    planPlacement:(key,o,terrain)=>exact(key,o)&&o.turns===0?planBuildingPlacement(placement,{origin:o.origin,turns:0},terrain):null});
  const handle=Object.freeze({source,catalog,scope:Object.freeze({site:site.id,seed:region.seed,generator:'mythwrought-world-ascension-v120'}),grantsAuthority:false,admitted:false});
  handles.set(handle,{site:structuredClone(site),alternate,heldLots:structuredClone(heldLots),region,placement,blueprintHash:version,siteHash:hash(site)});
  return handle;
}
/** A descriptor's region and horizontal center are stable identities; its iterator
 * position is not. A refused earlier district may renumber the same center.
 * Enumerate at most three stock descriptors, never terrain lots. No substitute
 * center is selected when the requested one disappears. */
export function matchForestTownStockDescriptor(candidates,center){
  const availableCenters=[];let current=null,currentAlternate=null;
  if(!Array.isArray(center)||center.length!==3)return {current,currentAlternate,availableCenters};
  const iterator=candidates[Symbol.iterator]();
  for(let index=0;index<3;index++){
    const next=iterator.next();if(next.done)break;const site=next.value;
    if(site?.classification==='town'&&site.biome==='enchanted-forest'&&Array.isArray(site.center)){
      availableCenters.push({alternate:index,center:[...site.center]});
      if(site.center[0]===center[0]&&site.center[2]===center[2]){current=site;currentAlternate=index;break;}
    }
  }
  return {current,currentAlternate,availableCenters};
}
/** Re-query exactly the requested stock center; report every changed field
 * without allowing a stale descriptor to become authority. */
export function describeForestTownCandidateContext(handle,{site,catalog,source,world}={}){
  const saved=handles.get(handle);
  if(!saved)return {ok:false,reason:'unknown-candidate-handle'};
  if(!same(saved.site,site)||catalog!==handle.catalog||!same(handle.source,source))return {ok:false,reason:'changed-bound-inputs'};
  if(world?.seed!==saved.region.seed||world?.base?.generationProfile?.generator!==handle.scope.generator)return {ok:false,reason:'wrong-active-world'};
  const candidates=proceduralSettlementSites(world,saved.region.rx,saved.region.rz);
  const match=matchForestTownStockDescriptor(candidates,saved.site.center);
  const actual=match.current;
  const changed=Object.keys({...saved.site,...actual}).filter(k=>JSON.stringify(saved.site[k])!==JSON.stringify(actual?.[k])).map(k=>({field:k,archived:saved.site[k],current:actual?.[k]}));
  return {ok:!!actual&&same(actual,saved.site),reason:!actual?'stock-site-unavailable':same(actual,saved.site)?null:'stock-descriptor-changed',
    requestedAlternate:saved.alternate,currentAlternate:match.currentAlternate,availableCenters:match.availableCenters,archived:structuredClone(saved.site),current:actual&&structuredClone(actual),changed,currentSha256:actual&&hash(actual)};
}
export function inspectForestTownCandidateReview(handle,context={}){
  const saved=handles.get(handle);
  if(!describeForestTownCandidateContext(handle,context).ok)return null;
  return {heldLots:structuredClone(saved.heldLots),sourceHash:saved.blueprintHash,siteHash:saved.siteHash};
}
/** The stock claimed-column index is a Set. Only additive restrictions are allowed. */
export function addHeldForestTownReservations(claimed,heldLots){
  assert(claimed instanceof Set);
  for(const [a,b,c,e] of heldLots)for(let z=b;z<e;z++)for(let x=a;x<c;x++)claimed.add(x+','+z);
  return claimed;
}
/** Actual detached stage continuity; no signing, no Save or worker assertion. */
export function verifyForestTownCandidateStagePair(handle,pair,beforeSha256){
  const v=handles.get(handle),scope=handle?.scope;
  if(!v||!same(pair?.scope,scope)||!consecutiveVillageRoadStages(pair?.placement,pair?.paving,scope))return false;
  const placement=openVillagePlacementStage(pair.placement,scope).stage,paving=openVillagePlacementStage(pair.paving,scope).stage;
  if(hash(placement.before)!==beforeSha256||placement.plots.length!==1||!isExactBriarhallTownPlot(placement.plots[0])||
    !Array.isArray(paving.road)||paving.road.length<2)return false;
  const [plot]=placement.plots,[x,,z]=plot.origin,[w,,d]=v.placement.dimensions,s=v.placement.setbacks;
  const held=(u,vv)=>v.heldLots.some(([a,b,c,e])=>u>=a&&u<c&&vv>=b&&vv<e);
  for(let j=z-s;j<z+d+s;j++)for(let i=x-s;i<x+w+s;i++)if(held(i,j))return false;
  return paving.road.every(({at})=>!held(at[0],at[2]));
}
