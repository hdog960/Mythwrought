// Receives one exact passive original into an ordinary Town of its own biome as a detached first building with its own road.
// Passive means public floor only: no worker, job, stock or working fixture. Briarhall keeps its own Forest receiver.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {assessIntrinsicReuse,builderIdentity} from './prefab-intrinsic-reuse.mjs';
import {orientPrestigeOriginal} from './prestige-pose.mjs';
import {intrinsicHearthContract} from './qualify-residential-building-family.mjs';
import {allowsNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {isSettlementSizeEligible} from '../../src/civilization/settlement-catalog-offer.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {proceduralSettlementSites,settlementBiomeAt,settlementClassAtRegion,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const generator='mythwrought-world-ascension-v120',classification='town',role='passive-public-access';
const handles=new WeakMap();

/** Closed list. One row is one reviewed original, bound to its exact source and contract. `inert` names the functions
 * that the original's own source must declare switched off. Another building needs its own row and its own review.
 * `generated` marks a biome whose Towns ordinary production already builds, so production must accept the site as well. */
export const desertTownPassiveOriginals=Object.freeze([
  Object.freeze({canonicalId:'r1:greenhouse:desert:large:001',category:'greenhouse',size:'large',turns:0,biome:'desert',generated:true,
    sourceVersion:'5211a182e38544f070b609601486e919034156edbb57771d4ab145fdbce0a27e',
    placementContractSha256:'c551ef04ac3a75df672faddeb254a6d88d66f272c3b41c49e4d0d1da03359ff3',
    inert:Object.freeze(['irrigation','plantGrowth','cisternFunctional'])}),
  Object.freeze({canonicalId:'r1:greenhouse:temperate:large:001',category:'greenhouse',size:'large',turns:0,biome:'temperate',generated:false,
    sourceVersion:'b2b77d45d6434021ae5dd9e4cdd9c2dd9ef0fa6042c44257e2aa731c566064cc',
    placementContractSha256:'1e2d81e31995bc73c4c3b296a21336b9fcf622b0817168d4fbeb1150c200931e',
    inert:Object.freeze(['growSimulation','waterMechanics'])}),
  Object.freeze({canonicalId:'r1:greenhouse:enchanted-forest:large:001',category:'greenhouse',size:'large',turns:0,biome:'enchanted-forest',generated:false,
    sourceVersion:'d36d78145d8cd39c643e632da3e99e165907067da327ef6d41c5278682ad4799',
    placementContractSha256:'9905dc4adc13fdaa897a5874a5b9d08593b53c4b17576a7b5c35c8565beb3a32',
    inert:Object.freeze(['biomeMagic','plantsHarvestable','growthSimulation'])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:snow:large:002","category":"greenhouse","size":"large","turns":0,"biome":"snow","generated":false,"sourceVersion":"5649715e2eec21de724e6e1665ef8f2b900bd22cb52eb3bcc58f3161a112585e","placementContractSha256":"8333c85c0e69db0309d49a0f756010bc5c3045300332699e05da61567745cc54"},inert:Object.freeze(["worldInteractionsEnabled","actualPlantGrowth","fishHarvestEnabled","customsEconomy","signalLightEnabled"])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:mountain:large:002","category":"greenhouse","size":"large","turns":0,"biome":"mountain","generated":false,"sourceVersion":"c31d71fb58035b50155bd2dfc6d8b9d5208d06bfdd13be30223f35c4ae42a031","placementContractSha256":"e2d499ec9c4d7d6f878b4b39aabbf4da7f20aa0bffaa1aa349bc7e8813a6a608"},inert:Object.freeze(["worldInteractionsEnabled","actualPlantGrowth","fishHarvestEnabled","customsEconomy","signalLightEnabled"])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:enchanted-forest:large:003","category":"greenhouse","size":"large","turns":0,"biome":"enchanted-forest","generated":false,"sourceVersion":"0fb5b43a8e64cef4911fefc8a4f4b3666e397c115318db7e13304915f73226ed","placementContractSha256":"0905b624d7918cc1ed594ec9dbf60bca7dae64b8143a72c4e8b4a1b206bed594","passiveProgram":"Tall north-south seed spine with staggered western propagation courts and two offset eastern growing galleries. Distinct asymmetric wings preserve exposed garden courts. Dry cultivation infrastructure only; no water, plant or harvest simulation."},inert:Object.freeze([])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:enchanted-forest:medium:003","category":"greenhouse","size":"medium","turns":0,"biome":"enchanted-forest","generated":false,"sourceVersion":"eafa15a9329a833c403513b14000599f16960c4dcd05fdf47f4bfbc17027e79a","placementContractSha256":"f4ccead8bc97877975228f69c44d6032c4da35579de2339365281c1d3608dc95","passiveProgram":"Original enchanted medium greenhouse with eight uneven supported timber roof wings, two independent 156- and 72-cell genuinely paved WALKABLE roofless growing courts, braced walking galleries and three-tier upright framed Pack4 external glazing; magical lighting, plants, water and crop growth all deferred."},inert:Object.freeze(["liveFlowers","growingCrops","magicalLightingEnabled","functioningIrrigation"])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:enchanted-forest:medium:004","category":"greenhouse","size":"medium","turns":0,"biome":"enchanted-forest","generated":false,"sourceVersion":"127b4ed38a1cea28086dd73d64a9609cf30ea35fe6d02d177249839d91421461","placementContractSha256":"14c3f2d0a80f50983d2b5645dce42bd4d8c4b5ab94f22faaae81582edf58884a","passiveProgram":"Rootbound lantern greenhouse with a long braided central glass promenade, two truly open pollinator courts, side fungal glass wings and a rear seed library; live plant growth inactive."},inert:Object.freeze([])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:mountain:large:003","category":"greenhouse","size":"large","turns":0,"biome":"mountain","generated":false,"sourceVersion":"105099ebe8487756053854e557250d7d9d0604e5178c4692c97c1e8b550325fe","placementContractSha256":"5d6d3eb7a7983e653d4bba5dd179cc52e3ea504f69f42c063fc3d5d3a21e37b5","passiveProgram":"Broad east-west gallery, two staggered north propagation halls, deep south-east seed nursery and shallow southern potting terrace. Inert dry beds, no growing simulation."},inert:Object.freeze([])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:mountain:medium:002","category":"greenhouse","size":"medium","turns":0,"biome":"mountain","generated":false,"sourceVersion":"d040f50f9d5cde4c7516fba17b50e0295da56ca5bb56fe485151817dfdfc150c","placementContractSha256":"aa807e2d1de6903d00f10aea846b4cf69d98b07227a240e549c68cacb3216336","passiveProgram":"Offset uphill propagation and potting wings linked by two transverse protected galleries, with three staggered inert cultivation courts, dry source architecture only."},inert:Object.freeze([])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:snow:large:004","category":"greenhouse","size":"large","turns":0,"biome":"snow","generated":false,"sourceVersion":"9e4cbfb9774688f9fd7756714a7c5bb4757b82fa4c15df0f7f0b8fb2233e4f42","placementContractSha256":"b0bd6d46a02b8ac7229621deea1c44e49dfdcc02d80e69313956647ca0da758c","passiveProgram":"Long north-south propagation gallery with four staggered winter growing wings, seed archive, potting hall and rear sheltered sorting room. Glazed wall openings only; no live crops, irrigation or climate system."},inert:Object.freeze([])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:snow:medium:002","category":"greenhouse","size":"medium","turns":0,"biome":"snow","generated":false,"sourceVersion":"1ab851027ee3237d854c775ba021c608aabdada12a6bd7e1c71bba48fe83abff","placementContractSha256":"ac25a3a274605cf13fed40e2f8f079a4cb3425a3b05766c084f46502d7f78ba3","passiveProgram":"Protected north intake and a long central seed hall, two offset sheltered growing wings and separate southern propagation and tool rooms. Dry inert planting beds; no crop simulation."},inert:Object.freeze([])}),
  Object.freeze({...{"canonicalId":"r1:greenhouse:temperate:large:004","category":"greenhouse","size":"large","turns":0,"biome":"temperate","generated":false,"sourceVersion":"78c579d5135769dccfa87d8f34c6e3a4ff5c1fef64bf1caae42549846053b22d","placementContractSha256":"e91466aef926083d3a83063ada826587de0401737f80f56577532605d520fe4e","passiveProgram":"three growing galleries around a long south-facing open garden, central propagation room, east potting room, west seed archive, separate north arrival and storage bays; inert dry soil beds only"},inert:Object.freeze([])}),
  Object.freeze({canonicalId:'r1:greenhouse:desert:large:003',category:'greenhouse',size:'large',turns:0,biome:'desert',generated:true,
    sourceVersion:'072ac3d8d49409484e8e2f9cfe833d0039b5bb29e418847abb03579418115938',
    placementContractSha256:'896f254fb5c38eff2f4a39f9dcbdb8081045f47862ea418323bde20d8eb1c240',
    passiveProgram:"asymmetric horseshoe around open shaded desert court; southern receiving and potting rooms, west propagation and seed annex, east specimen gallery; no plant or irrigation simulation",
    inert:Object.freeze([])}),
  Object.freeze({canonicalId:'r1:greenhouse:desert:small:004',category:'greenhouse',size:'small',turns:0,biome:'desert',generated:true,
    sourceVersion:'bab1adf0685a91fc6bcbd509b0ad80bc95bf28ea1732d07893c5371f0802f632',
    placementContractSha256:'36dee459aa7f66e569bfdfb886ac24a796f2e023cc1e7969bc922e96b4dd9bba',
    passiveProgram:"Asymmetric sand-garden glasshouse with two open heat wells, separated seed wings, a curved public reed gallery and isolated cool nursery; growth is inert.",
    inert:Object.freeze([])}),
  Object.freeze({canonicalId:'r1:greenhouse:mountain:small:004',category:'greenhouse',size:'small',turns:0,biome:'mountain',generated:false,
    sourceVersion:'35510e711ebf3d324ab58f614e6783d67d3ead0cdbda9d510716ef1faf79f76a',
    placementContractSha256:'190dbd8b97dafecfcdcd92eebc437c275f8e093f4cfe9152f4c0f269401c2f62',
    passiveProgram:"Narrow mountain glasshouse with switchback covered ridge-galleries, real absent-floor moss well, two unequal alpine nursery wings and a tall rear windbreak; growth/weather inactive.",
    inert:Object.freeze([])}),
]);

function ordinaryTown(site,biome){
  const match=/^civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/.exec(site?.id??'');
  if(!match||site.classification!==classification||site.biome!==biome||!Array.isArray(site.center)||site.center.length!==3||
    !site.center.every(Number.isSafeInteger))return null;
  const [seed,rx,rz]=match.slice(1).map(Number),[x,,z]=site.center;
  return seed===(seed|0)&&settlementClassAtRegion(seed,rx,rz)===classification&&settlementRegionContains(rx,rz,x,z)&&
    settlementBiomeAt(x,z,seed)===biome?{seed,rx,rz}:null;
}

const validLots=(lots,{rx,rz})=>Array.isArray(lots)&&lots.length<=32&&lots.every(r=>Array.isArray(r)&&r.length===4&&
  r.every(Number.isSafeInteger)&&r[0]<r[2]&&r[1]<r[3]&&r[2]-r[0]<=128&&r[3]-r[1]<=128&&
  settlementRegionContains(rx,rz,r[0],r[1])&&settlementRegionContains(rx,rz,r[2]-1,r[3]-1));

const bankNames=['base','manual14','pack2','pack3','pack5','profile'];
/** All six owner banks are present for this world, and nothing has been built in any of them. */
export function isUntouchedTownSave(before,seed){
  try{
    if(!same(Object.keys(before).sort(),bankNames)||
      !['manual14','pack2','pack3','pack5'].every(k=>before[k].length&&before[k].every(v=>v===null)))return false;
    const [primary,journal,backup]=before.base,world=JSON.parse(primary),profile=JSON.parse(JSON.parse(before.profile[0]).raw);
    return world.seed===seed&&Array.isArray(world.edits)&&world.edits.length===0&&(journal===null||JSON.parse(journal).raw===primary)&&
      (backup===null||backup===primary)&&profile.seed===seed&&profile.generator===generator;
  }catch{return false;}
}

// Exact inspected author programs cover legacy sources with no dedicated boolean system switches.
export function authoredPassiveTownDeclaration(policy,blueprint){
  return policy.inert.every(name=>blueprint.architecturalIdentity?.[name]===false)&&
    (policy.passiveProgram===undefined||blueprint.liveIntegration===false&&blueprint.architecturalIdentity?.program===policy.passiveProgram);
}

// The authored source has to say it is passive, and the native run must not have found a workday in it.
function assertPassive(policy,blueprint,row){
  assert(!Object.hasOwn(row,'workday'),'A staffed original needs its own job review');
  assert.deepEqual(row.fixtureOverrides,[]);
  assert(authoredPassiveTownDeclaration(policy,blueprint),'The source does not declare itself inert');
  assert(blueprint.placements.every(p=>!p.operational&&!p.workingMechanics),'The source has working fixtures');
  assert(blueprint.portals.every(p=>p.passable===true)&&blueprint.portals.filter(p=>p.from==='outside').length===1);
  assert.equal(row.nativeAccess.walkableCellsChecked,blueprint.walkable.length);
}

/** Candidate only. Returns null when the site, the original or its roster row is not exactly the reviewed one, before the
 * Builder is read. A handle carries the exact source and a one-building Town catalog. It never carries approval. */
export async function openDesertTownPassiveReview({builder,stock,site,source,intrinsic,heldLots=[]}={}){
  const policy=desertTownPassiveOriginals.find(p=>p.canonicalId===source?.canonicalId&&
    p.sourceVersion===source.sourceVersion&&p.placementContractSha256===source.placementContractSha256&&p.turns===(source.turns??0));
  const region=policy&&ordinaryTown(site,policy.biome);
  if(!region||typeof builder!=='string'||!validLots(heldLots,region)||policy.generated&&stock?.acceptsSite?.(site)!==true)return null;
  const {canonicalId:id,sourceVersion:version,placementContractSha256,category,size,turns,biome}=policy,base=stock?.catalog?.get(id);
  // Only the untouched roster row. An original that is already offered anywhere has its own route.
  if(!base||base.canonicalId!==id||base.biome!==biome||base.category!==category||base.size!==size||base.sourceVersion||base.placement||
    !Array.isArray(base.settlements)||base.settlements.length||!isSettlementSizeEligible(classification,size)||
    !allowsNewAlphaBuilding(policy))return null;
  const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(id),meta=frozen.inherited.get(id);
  const evidence=await assessIntrinsicReuse({root:fileURLToPath(new URL('../../',import.meta.url)),builder:await builderIdentity(builder),
    approvedBuilderHead:frozen.builderHead,reportBytes:intrinsic?.reportBytes,reportSha256:intrinsic?.reportSha256,
    request:{canonicalId:id,sourceVersion:version,placementContractSha256,turns,mode:'--selected-hearth-services'}});
  assert.equal(evidence.decision,'reuse',JSON.stringify(evidence.reasons));
  const {row}=evidence,{blueprint}=await readPinnedBlueprint(frozen.inherited,original);
  assert.deepEqual([original.version,hash(blueprint),blueprint.id,blueprint.category,blueprint.biome,meta.size],
    [version,version,id,category,biome,size]);
  assertPassive(policy,blueprint,row);
  const load=name=>import(pathToFileURL(resolve(builder,name)));
  const {planBuildingPlacement,createPlacementContract}=await load('src/building-pool/unified/placement.mjs');
  const {createHearthFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
  const placement=intrinsicHearthContract(blueprint,version,turns,createHearthFixtureContract,createPlacementContract);
  assert.deepEqual(placement,row.placement);
  assert.equal(hash(placement),placementContractSha256);
  const entry=Object.freeze({canonicalId:id,sourceVersion:version,biome,category,size,placement,settlements:Object.freeze([classification])});
  const exact=(key,o)=>key===id&&o?.version===version&&o.settlement===classification;
  const catalog=Object.freeze({get:key=>key===id?entry:null,loadBlueprint:async(key,o)=>exact(key,o)?structuredClone(blueprint):null,
    planPlacement:(key,o,ground)=>exact(key,o)&&o.turns===turns?planBuildingPlacement(placement,{origin:o.origin,turns},ground):null});
  const handle=Object.freeze({role,source:Object.freeze({canonicalId:id,sourceVersion:version,placementContractSha256,turns}),catalog,
    scope:Object.freeze({site:site.id,seed:region.seed,generator}),grantsAuthority:false,admitted:false});
  handles.set(handle,{site:structuredClone(site),region,biome,blueprint,placement,heldLots:structuredClone(heldLots)});
  return handle;
}

/** Ask the stock survey for this region's own Town sites again. Only an unchanged descriptor counts. A moved or missing
 * one is reported with what stock offers now, and is never replaced. Reads at most three descriptors and no lots. */
export function describeDesertTownPassiveSite(handle,{site,catalog,source,world}={}){
  const saved=handles.get(handle),refuse=(reason,offered)=>({ok:false,reason,...(offered&&{offered})});
  if(!saved)return refuse('unknown-candidate-handle');
  if(!same(saved.site,site)||catalog!==handle.catalog||!same(handle.source,source))return refuse('changed-bound-inputs');
  if(world?.seed!==saved.region.seed||world.base?.generationProfile?.generator!==generator)return refuse('wrong-active-world');
  const offered=[];
  for(const next of proceduralSettlementSites(world,saved.region.rx,saved.region.rz)){
    if(same(next,site))return {ok:true,index:offered.length};
    if(offered.push(next)===3)break;
  }
  return refuse('different-stock-site',offered);
}

export function inspectDesertTownPassiveReview(handle,context={}){
  return describeDesertTownPassiveSite(handle,context).ok?{heldLots:structuredClone(handles.get(handle).heldLots)}:null;
}

const paving=({pack2:[bytes]})=>bytes===null?[]:JSON.parse(bytes).cells.map(cell=>JSON.stringify(cell));

/** The detached pair must be this building, alone, on an untouched save. Its road must be the one its own plan laid from its
 * own door, and the only paving that the second stage added. Checks bytes only. It signs, saves and approves nothing. */
export function verifyDesertTownPassiveStagePair(handle,pair,beforeSha256){
  const saved=handles.get(handle),scope=handle?.scope;
  if(!saved||!same(pair?.scope,scope)||!consecutiveVillageRoadStages(pair.placement,pair.paving,scope))return false;
  const {region,biome,blueprint,placement:contract,heldLots}=saved,{canonicalId,sourceVersion,turns}=handle.source,original={canonicalId,sourceVersion};
  const built=openVillagePlacementStage(pair.placement,scope).stage,paved=openVillagePlacementStage(pair.paving,scope).stage;
  const [plot]=built.plots,pose={origin:plot.origin,turns};
  if(built.plots.length!==1||!same(plot,{...original,...pose})||hash(built.before)!==beforeSha256||
    !isUntouchedTownSave(built.before,region.seed))return false;
  let plan;
  try{plan=JSON.parse(pair.planBytes);}catch{return false;}
  if(!same([plan?.scope,plan?.beforeSha256,plan?.original,plan?.pose],[scope,beforeSha256,original,pose]))return false;
  const {road:{route,cells}={},approaches}=plan,{lip,orientation:{footprint:{min,max}}}=orientPrestigeOriginal(blueprint,plot,contract);
  if(!Array.isArray(route)||!Array.isArray(cells)||cells.length<2||!same(cells,paved.road)||approaches?.length!==1||
    !same([approaches[0][0][0],approaches[0][0][2]],lip)||!same(route[0],approaches[0].at(-1))||
    !same(paving(paved.staged).sort(),[...paving(built.staged),...cells.map(({at,state})=>JSON.stringify([...at,state.id,state]))].sort()))
    return false;
  const steps=new Set(route.slice(1,-1).map(([x,feet,z])=>[x,feet-1,z].join())),s=contract.setbacks;
  const [left,near,right,far]=[min[0]-s,min[1]-s,max[0]+s,max[1]+s],yard=(x,z)=>x>=left&&x<right&&z>=near&&z<far;
  const free=(x,z)=>settlementRegionContains(region.rx,region.rz,x,z)&&settlementBiomeAt(x,z,region.seed)===biome&&
    !heldLots.some(([a,b,c,d])=>x>=a&&x<c&&z>=b&&z<d);
  for(let z=near;z<far;z++)for(let x=left;x<right;x++)if(!free(x,z))return false;
  return cells.every(({at})=>steps.has(at.join())&&free(at[0],at[2])&&!yard(at[0],at[2]));
}

// Detached residential Town receiver: authenticate the exact original and its independently
// certified orientation. This is separate from passive-public-access policy and grants no admission.
export async function openTownResidentialReview({builder,stock,site,source,intrinsic,heldLots=[]}={}){
  const {canonicalId:id,sourceVersion:version,placementContractSha256,turns=0}=source??{};
  const base=stock?.catalog?.get(id),region=ordinaryTown(site,base?.biome);
  if(!region||typeof builder!=='string'||!validLots(heldLots,region)||!id?.startsWith('r1:house:')||
    base?.category!=='house'||base.sourceVersion||base.placement||base.settlements?.length||
    !isSettlementSizeEligible(classification,base.size)||!allowsNewAlphaBuilding({canonicalId:id,sourceVersion:version}))return null;
  const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(id),meta=frozen.inherited.get(id);
  const evidence=await assessIntrinsicReuse({root:fileURLToPath(new URL('../../',import.meta.url)),builder:await builderIdentity(builder),
    approvedBuilderHead:frozen.builderHead,reportBytes:intrinsic?.reportBytes,reportSha256:intrinsic?.reportSha256,
    request:{canonicalId:id,sourceVersion:version,placementContractSha256,turns,mode:'--selected-houses'}});
  assert.equal(evidence.decision,'reuse',JSON.stringify(evidence.reasons));
  const {row}=evidence,{blueprint}=await readPinnedBlueprint(frozen.inherited,original);
  assert.deepEqual([original.version,hash(blueprint),blueprint.id,blueprint.category,blueprint.biome,meta.size],
    [version,version,id,'house',base.biome,base.size]);
  assert(row.rooms?.length>0&&!row.workday&&row.nativeAccess?.walkableCellsChecked>0);
  const {prepareResidentialReceiving}=await import('./residential-receiving-input.mjs');
  const canonical=evidence.baseRow??row;
  await prepareResidentialReceiving({blueprint,result:canonical,fixtureSha256:hash(canonical.fixtureOverrides),
    contractSha256:hash(canonical.placement),orientations:turns?[0,turns]:[0]});
  const placement=row.placement;
  assert.equal(hash(placement),placementContractSha256);assert.deepEqual(placement.orientations,[turns]);
  const load=name=>import(pathToFileURL(resolve(builder,name)));
  const {planBuildingPlacement,createPlacementContract}=await load('src/building-pool/unified/placement.mjs');
  const entry=Object.freeze({canonicalId:id,sourceVersion:version,biome:base.biome,category:'house',size:base.size,placement,settlements:Object.freeze([classification])});
  const exact=(key,o)=>key===id&&o?.version===version&&o.settlement===classification;
  const catalog=Object.freeze({get:key=>key===id?entry:null,loadBlueprint:async(key,o)=>exact(key,o)?structuredClone(blueprint):null,
    planPlacement:(key,o,ground)=>exact(key,o)&&o.turns===turns?planBuildingPlacement(placement,{origin:o.origin,turns},ground):null});
  const handle=Object.freeze({role:'residence',source:Object.freeze({canonicalId:id,sourceVersion:version,placementContractSha256,turns}),catalog,
    scope:Object.freeze({site:site.id,seed:region.seed,generator}),fixtureOverrides:structuredClone(row.fixtureOverrides),grantsAuthority:false,admitted:false});
  handles.set(handle,{site:structuredClone(site),region,biome:base.biome,blueprint,placement,heldLots:structuredClone(heldLots)});
  return handle;
}
