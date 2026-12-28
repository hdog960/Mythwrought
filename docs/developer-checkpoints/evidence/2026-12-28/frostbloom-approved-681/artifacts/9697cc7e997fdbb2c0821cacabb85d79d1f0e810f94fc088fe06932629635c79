import {ownerFileOptions} from './prestige-owner-claims.mjs';
import {authoredBareRecessFacing,isOpenRecess,openRecessPlacement} from './open-hearth-recess.mjs';
import {verifiedInnNativeEvidence,validInnSconceReceiving,validInnRestoredJambReceiving,validInnNativePack5VariantReceiving} from './original-service-workday.mjs';
// Run one detached first-building + real paving pair. No world writes or site grants.
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openReviewedBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { buildReviewedHearthOverlay,prepareHearthDoorFixtureInput } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { consecutiveVillageRoadStages } from '../../src/civilization/placement-stage.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { discoverProceduralSettlementSite, mayHaveSettlementBiome, settlementBiomeAt, settlementClassAtRegion, settlementRegionAt } from '../../src/civilization/site-discovery.mjs';
import { planInitialPrestigeFrontage, rankResidentialTurns } from './plan-initial-prestige-frontage.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint, authenticatePinnedBlueprint } from './pinned-builder-sources.mjs';
import { assessIntrinsicReuse, builderIdentity, certifiedResidentialTurns } from './prefab-intrinsic-reuse.mjs';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import {createPrestigeLotBudget,LOT_DEADLINE_MS,normalizePrestigeRequestBounds} from './prestige-lot-budget.mjs';
import {openNativeUpperReview} from '../../src/civilization/reviewed-settlement-upper-allowance.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { isTwoDoorOriginal, twoDoorContract } from './two-door-plan.mjs';
import {nativeHearthOverlay} from './native-hearth-overlay.mjs';

assert(process.send, 'Use the supervised prepare-initial-prestige.mjs CLI');
const start = performance.now();
const phase=name=>process.send?.({phase:name});
const remaining=Number(process.env.MW_PRESTIGE_WORKER_BUDGET_MS);
assert(Number.isSafeInteger(remaining)&&remaining>0&&remaining<=LOT_DEADLINE_MS);
const deadline=start+remaining;
phase('verify-input-and-catalog');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const args=process.argv.slice(2);
const ownerFiles=ownerFileOptions(args);
const sourcePreflight=args.at(-1)==='--source-preflight';if(sourcePreflight)args.pop();
let priorRenderArgs;
if(args.at(-3)==='--render-failure-witness')priorRenderArgs=args.splice(-3).slice(1);
const discover=args[0]==='--discover';
if(discover)args.shift();
const [input, inputPin, destination, mode, builder, intrinsic, intrinsicPin, ...extra] = args;
const theaterMode=mode==='--pending-theater' && builder && !intrinsic && !intrinsicPin;
const highpassMode=mode==='--pending-highpass'&&builder&&intrinsic&&/^[a-f0-9]{64}$/.test(intrinsicPin);
const output=discover?join(destination,'plan'):destination;
assert(!sourcePreflight||highpassMode&&!discover,'Source-only preflight is exact pending Highpass only');
assert(output && !extra.length && (mode===undefined || theaterMode || highpassMode || (mode==='--pending-intrinsic' &&
  builder && intrinsic && /^[0-9a-f]{64}$/.test(intrinsicPin))),
  'REQUEST.json REQUEST_SHA256 FRESH_OUTPUT_DIR [--pending-theater BUILDER | --pending-intrinsic BUILDER REPORT REPORT_SHA256 | --pending-highpass BUILDER SOURCE SOURCE_SHA256]');
const bytes = await readFile(input);
assert.equal(sha(bytes), inputPin);
const request=JSON.parse(bytes);
const { seed, before, beforeSha256, source, producer } = request; const bounds=normalizePrestigeRequestBounds(request);
let autoTurns=source.autoTurns===true;
let certifiedTurnRows=[];
assert(!autoTurns || (mode==='--pending-intrinsic' && source.turns===undefined && /^r1:house:/.test(source.canonicalId)), 'Auto turns require an exact pending house');
const owners=ownerFiles?.forSeed(seed);
const requestedTurn=source.turns??0;
assert([0,1,2,3].includes(requestedTurn));
assert(!requestedTurn || (mode==='--pending-intrinsic' && /^r1:house:/.test(source.canonicalId)), 'Uncertified residential quarter-turn request');
let {site,siteSha256}=request, pin=inputPin;
assert(Number.isSafeInteger(seed) && typeof producer === 'string' && /^[a-z0-9-]+$/.test(producer));
assert.equal(sha(JSON.stringify(before)), beforeSha256);
if(!discover)assert.equal(sha(JSON.stringify(site)), siteSha256);
assert.deepEqual(Object.keys(before).sort(), ['base','manual14','pack2','pack3','pack5','profile']);
const assets = new URL('../../assets/civilization/', import.meta.url);
const stock = await openOrdinaryDesertProduction({assets: new URL('http://localhost/'),
  fetcher: async path => new Response(await readFile(new URL(new URL(path).pathname.slice(1), assets)))});
assert(stock.allowsNewAlphaBuilding(source), 'Outside current Alpha originals');
const storage = draftVillagePlacementStorage(seed, before);
function reopen(){
  const {world,source:bank}=openM2World(storage,planM2WorldChoice(String(seed)));
  assert.equal(bank,'primary');
  assert.equal(world.seed,seed);
  return world;
}
// Reject a changed source before paying for primary-world startup or discovery.
let pendingTheater, theaterSetupMs;
if(theaterMode){
  assert.equal(producer,'frozen-builder');
  const {openPendingTheater}=await import('./paired-theater-frontage.mjs');
  pendingTheater=await openPendingTheater(builder,source);
  const base=stock.catalog.get(source.canonicalId);
  assert(base && base.category===(pendingTheater.category??'theater') && base.size===pendingTheater.size && base.biome===pendingTheater.biome &&
    !base.sourceVersion && !base.placement && !base.settlements.length,'requires the original pending roster row');
  theaterSetupMs=Math.round(performance.now()-start);
}
// A Large theater names a Town. Every other source here is still for an ordinary Village.
const settlementClass=pendingTheater?.classification??'village';
let world;
if(discover){
  const {region,biome}=request;
  assert(!('site' in request)&&!('siteSha256' in request)&&Array.isArray(region)&&region.length===2&&region.every(Number.isSafeInteger));
  assert.equal(settlementClassAtRegion(seed,...region),settlementClass);
  assert(mayHaveSettlementBiome(seed,...region,biome,false));
  phase('discover-site');
  const stop=async (reason,observed)=>{
    await new Promise(done=>process.send({discoveryRefusal:{reason,...(observed&&{observed})}},done));
    throw Error('Stock settlement discovery refused');
  };
  try{world=reopen();}catch{await stop('world-open-refused');}
  const generator=world.base.generationProfile.generator;
  if(generator!=='mythwrought-world-ascension-v120')await stop('wrong-world-generator');
  const edits=world.save().edits;
  if(!Array.isArray(edits)||edits.length)await stop('nonpristine-world');
  let refusal;
  site=discoverProceduralSettlementSite(world,...region,0,r=>{refusal=r;});
  if(!isDeepStrictEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before))
    await stop('changed-six-banks');
  if(!site)await stop(refusal?.reason??'no-stock-descriptor',refusal);
  if(site.classification!==settlementClass||site.biome!==biome)await stop('wrong-descriptor-class-or-biome');
  siteSha256=sha(JSON.stringify(site));
  const bound=JSON.stringify({seed,before,beforeSha256,site,siteSha256,source,producer,bounds},null,2)+'\n';
  pin=sha(bound);
  assert.deepEqual(JSON.parse(bound).site,site);
  const acquisition={seed,generator,region,biome,site,siteSha256,beforeSha256,inputPin,request:pin,
    milliseconds:Math.round(performance.now()-start)};
  await mkdir(destination);
  await writeFile(join(destination,'request.json'),bound,{flag:'wx'});
  await writeFile(join(destination,'acquisition.json'),JSON.stringify(acquisition,null,2)+'\n',{flag:'wx'});
}
// Production does not schedule every biome's Towns yet, so a Town theater relies on the stock class and biome alone, like
// the passive Town receiver. The planner still asks stock to rediscover this exact site before it reads a lot.
const stockTown=site=>{
  const [x,,z]=site.center,{regionX,regionZ}=settlementRegionAt(x,z)??{};
  return site.classification==='town'&&settlementClassAtRegion(seed,regionX,regionZ)==='town'&&settlementBiomeAt(x,z,seed)===site.biome;
};
assert(stock.acceptsSite(site) || settlementClass==='town'&&stockTown(site), 'Not a supported ordinary site class and biome');
assert(!stock.catalog.get(source.canonicalId)?.settlements.includes(site.classification), 'Already offered in this class');

// A historical pack supplies source and contract only. Never inherit its site, staging or workers.
const directory = new URL(producer + '/', assets);
// New originals have no historic geometry pack. Accept only detached intrinsic runs
// with production-pinned Builder and a current --selected-hearth-services report.
// Set request.producer to frozen-builder and keep REPORT.geometry/ from that run.
const direct = producer === 'frozen-builder';
if (direct && !pendingTheater && !highpassMode) assert.equal(mode,'--pending-intrinsic');
const review = direct ? null : (await import(new URL('review.mjs', directory))).review;
const builderHead = direct ? pins.expectedBuilderHead : review.builderHead;
const { catalog: archive } = direct ? {catalog:null} : await openReviewedBoundedSettlementCatalog('http://localhost/source/', {
  createBuildingCatalog, expectedScope: review.scope, expectedBuilderHead: review.builderHead,
  expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
  expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
  async fetchGeometry(url) {
    const name = new URL(url).pathname.split('/').at(-1);
    return new Response(gunzipSync(await readFile(new URL(name+'.gz', directory))));
  },
});
// A bounded pack for another class authenticates geometry only. Independently derive
// the candidate contract from frozen Builder input, as in audit-hearth-clearing-village.
// The single-row planner is local to this detached run and can never schedule a plot.
let lighthouse,pendingFixtureOverrides=[]; const pendingPayloadPins=new Map();
async function pendingSource(subject=source) {
  const source=subject,requestedTurn=source.turns??0;
  const {canonicalId:id,sourceVersion:version,placementContractSha256:contractPin} = source;
  const base = stock.catalog.get(id), prior = archive?.get(id);
  assert(base && !base.sourceVersion && !base.placement && base.settlements.length===0);
  if(site.classification!=='village'||base.biome!==site.biome||!isSettlementSizeEligible('village',base.size)){
    await new Promise(done=>process.send({sourceRefusal:{reasons:[{check:'scope',reason:'class-size-ineligible'}]}},done));
    throw Error('Pending source does not belong to this ordinary Village class');
  }
  if(highpassMode){
    assert(direct&&requestedTurn===0&&base.category==='lighthouse'&&producer==='frozen-builder'&&version===intrinsicPin);
    const {openPendingHighpassSuccessor}=await import('./pending-highpass-successor.mjs');
    const highpass=await openPendingHighpassSuccessor(builder,intrinsic);
    assert.equal(id,highpass.blueprint.id);assert.equal(version,highpass.sourceVersion);assert.equal(contractPin,highpass.contractSha256);
    return highpass.catalog;
  }
  if (direct && base.category==='lighthouse') {
    const {openPendingLighthouse}=await import('./pending-lighthouse.mjs');
    lighthouse=await openPendingLighthouse({stock,builder,site,source,intrinsic,intrinsicPin});
    assert.equal(lighthouse.contractPin,contractPin);
    return lighthouse.catalog;
  }
  if (!direct) assert(prior?.sourceVersion===version && sha(JSON.stringify(prior.placement))===contractPin);
  const frozen = await openPinnedBuilderSources(builder);
  const entry = frozen.inherited.get(id), original = frozen.sources.get(id);
  assert.equal(frozen.builderHead,builderHead);
  assert.equal(original?.version,version);
  assert.deepEqual([entry.sourceVersion,entry.category,entry.biome,entry.size],[version,base.category,base.biome,base.size]);
  const residential=direct&&entry.category==='house'&&id.startsWith('r1:house:');
  const staffedBath=direct&&entry.category==='bathhouse'&&id.startsWith('r1:bathhouse:');
  const staffedBarn=direct&&entry.category==='farm-barn'&&id.startsWith('r1:farm-barn:');
  const staffedInn=direct&&entry.category==='inn'&&id.startsWith('r1:inn:');
  assert(residential||staffedBath||staffedBarn||staffedInn||entry.category==='greenhouse'&&id.startsWith('r1:greenhouse:'));
  const evidence = await assessIntrinsicReuse({root:fileURLToPath(new URL('../../',import.meta.url)),
    builder:await builderIdentity(builder),approvedBuilderHead:frozen.builderHead,
    reportBytes:await readFile(intrinsic),reportSha256:intrinsicPin,
    request:{canonicalId:id,sourceVersion:version,placementContractSha256:contractPin,turns:requestedTurn,mode:residential?'--selected-houses':'--selected-hearth-services'}});
  if(evidence.decision!=='reuse'){
    await new Promise(done=>process.send({sourceRefusal:{reasons:evidence.reasons}},done));
    throw Error('Pending original source proof refused');
  }
  assert(Array.isArray(evidence.row.fixtureOverrides));
  if(staffedBath){const {workday}=evidence.row;assert(workday?.occupation==='bath-attendant'&&workday.derivedFromOriginalRooms&&workday.verifiedMovementTicks?.every(n=>n>0)&&workday.nativeBinding?.canonicalId===id&&workday.nativeBinding.sourceVersion===version,'requires exact native bath workday');}
  if(staffedBarn){
    const {workday}=evidence.row, occupation='barn-worker';
    assert(workday?.occupation===occupation&&workday.derivedFromOriginalRooms===true&&
      workday.verifiedMovementTicks?.length===2&&workday.verifiedMovementTicks.every(n=>Number.isSafeInteger(n)&&n>0)&&
      workday.nativeBinding?.occupation===occupation&&workday.nativeBinding.canonicalId===id&&
      workday.nativeBinding.sourceVersion===version&&workday.nativeBinding.turns===0,'requires exact native workday');
  }
  const {blueprint} = await readPinnedBlueprint(frozen.inherited,original);
  const exactPayloadPin=authenticatePinnedBlueprint(blueprint,original); pendingPayloadPins.set(version,exactPayloadPin);
  if(staffedInn)assert(verifiedInnNativeEvidence(evidence.row,blueprint),'requires exact native inn reception and all authored guest rooms');
  if(residential){
    const {prepareResidentialReceiving}=await import('./residential-receiving-input.mjs');
    const canonical=evidence.baseRow??evidence.row;
    if(subject===request.source && source.turns===undefined){
      certifiedTurnRows=certifiedResidentialTurns(canonical);
      if(source.autoTurns!==false&&certifiedTurnRows.length)autoTurns=true;
    }
    await prepareResidentialReceiving({blueprint,result:canonical,fixtureSha256:sha(JSON.stringify(canonical.fixtureOverrides)),
      contractSha256:requestedTurn?sha(JSON.stringify(canonical.placement)):contractPin});
  }else {
  let nativeDerivedOverrides;
  for(const item of evidence.row.fixtureOverrides){
    assert(Array.isArray(item)&&item.length===2&&Number.isSafeInteger(item[0]));
    const [i,patch]=item,cell=blueprint.placements[i];
    if(staffedInn&&validInnSconceReceiving(blueprint,i,patch))continue;
    if(staffedInn&&cell?.asset==='pack4:064'){
      if(!nativeDerivedOverrides){
        const {auditM1PhysicalSources}=await import(pathToFileURL(resolve(builder,'src/building-pool/roadmap-1a/m1-physical-sources.mjs')));
        nativeDerivedOverrides=new Map(nativeHearthOverlay(blueprint,{buildHearthsDoorSuccessor,auditM1PhysicalSources}).overrides);
      }
      assert(validInnSconceReceiving(blueprint,i,patch,nativeDerivedOverrides.get(i)),'unverified original sconce mount');continue;
    }
    if(staffedInn&&cell?.role==='furnishing'&&cell.asset?.startsWith('pack5:')){
      if(!nativeDerivedOverrides){
        const {auditM1PhysicalSources}=await import(pathToFileURL(resolve(builder,'src/building-pool/roadmap-1a/m1-physical-sources.mjs')));
        nativeDerivedOverrides=new Map(nativeHearthOverlay(blueprint,{buildHearthsDoorSuccessor,auditM1PhysicalSources}).overrides);
      }
      assert(validInnNativePack5VariantReceiving(blueprint,i,patch,nativeDerivedOverrides.get(i)),'unverified native inn furnishing variant');continue;
    }
    if(staffedInn&&cell?.role==='door'){
      const received=prepareHearthDoorFixtureInput(blueprint,evidence.row.fixtureOverrides);
      const restored=buildHearthsDoorSuccessor(received);
      assert(validInnRestoredJambReceiving(blueprint,i,patch,restored),'unverified restored inn jamb');continue;
    }
    assert(cell?.asset==="pack5:080"&&cell.occupancy?.kind==="unresolved"&&cell.variant===undefined);
    assert.deepEqual(patch,{variant:"hearth-running-bond"});
  }}
  pendingFixtureOverrides=structuredClone(evidence.row.fixtureOverrides);
  if (direct) {
    assert.equal(blueprint.id,id);
    const payload = gunzipSync(await readFile(join(intrinsic+'.geometry',version+'.json.gz')));
    assert.equal(sha(payload),exactPayloadPin);
    assert.deepEqual(JSON.parse(payload),blueprint);
  } else assert.deepEqual(await archive.inspectBlueprint(id,version),blueprint);
  const load = name=>import(pathToFileURL(resolve(builder,name)));
  const {createHearthFixtureContract} = await load('tools/building-pool/fixture-placement-contracts.mjs');
  const {createPlacementContract,planBuildingPlacement} = await load('src/building-pool/unified/placement.mjs');
  const portals = blueprint.portals.filter(p=>p.from==='outside');
  const authoredBare=direct&&authoredBareRecessFacing(blueprint);
  const deep = direct && portals.length===1 && (Boolean(authoredBare)||[3,4].includes(portals[0].at[2]));
  if(deep)assert(isOpenRecess(blueprint),'unverified open recess');
  const recessed = direct && portals.length===1 && portals[0].at[2]===2 && portals[0].passable &&
    portals[0].opening==='two-high-physical-opening';
  const {width,height,depth}=blueprint.footprint;
  const foundations=blueprint.placements.filter(p=>p.role==='foundation').map(({at:[x,,z]})=>[x,z]);
  // The legacy fixture constructor asserts z=1. Bind a deeper open doorway to its
  // independently qualified placement and derive every physical field anew.
  const northPlacement = direct && isTwoDoorOriginal(blueprint) ? await twoDoorContract(blueprint,version,load) : deep ? openRecessPlacement(blueprint,version,createPlacementContract) : recessed ? createPlacementContract({canonicalId:id,sourceVersion:version,
    dimensions:[width,height,depth],foundations,orientations:[0],surfaceKinds:[site.biome==="enchanted-forest"?"enchanted":site.biome],
    entrances:[{at:portals[0].at,facing:'north',road:true}],setbacks:1,
    maxFoundationDepth:4,maxFoundationCells:foundations.length*4,maxSurfaceRise:4}) :
    createHearthFixtureContract(blueprint,{sourceVersion:version,turns:0,
    maxFoundationCells:blueprint.placements.filter(c=>c.role==='foundation').length*4});
  const placement=requestedTurn?createPlacementContract({...northPlacement,orientations:[requestedTurn]}):northPlacement;
  assert.deepEqual(placement,evidence.row.placement);
  assert.equal(sha(JSON.stringify(placement)),contractPin);
  const candidate = Object.freeze({canonicalId:id,sourceVersion:version,biome:entry.biome,size:entry.size,
    category:entry.category,placement,...(exactPayloadPin!==version&&{authenticatedPayloadSha256:exactPayloadPin}),settlements:Object.freeze(['village'])});
  const exact = (key,o)=>key===id && o?.version===version && o.settlement==='village';
  return Object.freeze({get:key=>key===id?candidate:null,
    loadBlueprint:async(key,o)=>exact(key,o)?blueprint:null,
    planPlacement:(key,o,ground)=>exact(key,o)&&o.turns===requestedTurn ?
      planBuildingPlacement(placement,{origin:o.origin,turns:requestedTurn},ground):null});
}
phase('verify-frozen-source');
const initialCatalog = pendingTheater ? null : mode ? await pendingSource() : archive;
if(sourcePreflight){
  const entry=initialCatalog.get(source.canonicalId);
  assert.equal(entry.sourceVersion,source.sourceVersion);
  assert.equal(sha(JSON.stringify(entry.placement)),source.placementContractSha256);
  console.log(JSON.stringify({state:'exact-highpass-source-ready-before-world',source,scope:{site:site.id,seed,generator:'mythwrought-world-ascension-v120'},beforeSha256,siteSha256,mode,worldOpened:false,admitted:false}));
  process.exit(0);
}
phase('open-and-mount-world');
world??=reopen();
const reviewedSection=bounds.reviewedUpperSection;
const nativeUpperReview=reviewedSection===undefined?undefined:openNativeUpperReview({
  scope:{site:site.id,seed,generator:world.base.generationProfile.generator},
  original:{canonicalId:source.canonicalId,sourceVersion:source.sourceVersion},
  pose:{origin:bounds.exactOrigin,turns:requestedTurn},beforeSha256,contractSha256:source.placementContractSha256,section:reviewedSection});
assert(reviewedSection===undefined||mode==='--pending-intrinsic'&&producer==='frozen-builder'&&!discover&&!autoTurns&&nativeUpperReview,
  'Native upper measurement requires an exact reviewed detached pending request');
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const renderEvidence=await import('./render-failure-evidence.mjs');
const initialClosure=pendingTheater||nativeUpperReview?null:await renderEvidence.exactRendererClosure().catch(()=>null);
const priorRender=priorRenderArgs?await renderEvidence.readPriorRenderFailure(...priorRenderArgs).catch(()=>null):null;
const hostInputs=subject=>sha(JSON.stringify({mode:mode??null,producer,builderHead:builderHead??null,intrinsicPin:intrinsicPin??null,
  contract:subject.placementContractSha256,fixtureOverrides:pendingFixtureOverrides}));
const failureContexts=new Map();
const plan=async(subject,catalog,lotBudget)=>{
  const hostInputsSha256=hostInputs(subject);
  const inspectPriorRenderFailure=priorRender?async expected=>renderEvidence.matchesRenderFailure(priorRender,{...expected,hostInputsSha256},initialClosure):undefined;
  const result=await planInitialPrestigeFrontage({world, storage, site, siteSha256, source:subject, catalog,
  owners,queueRevision:ownerFiles?.queueRevision,beforeSha256, bounds, pendingTheater,nativeUpperReview,inspectPriorRenderFailure, lotBudget, onPhase:phase, stageVillageHill:!pendingTheater&&!nativeUpperReview,
  buildHearthsDoorSuccessor(blueprint) {
    assert.equal(sha(JSON.stringify(blueprint)), pendingPayloadPins.get(subject.sourceVersion)??subject.sourceVersion);
    if (lighthouse) {
      assert.deepEqual(blueprint,lighthouse.mounted.original);
      return structuredClone(lighthouse.mounted);
    }
    const overlay=buildReviewedHearthOverlay(blueprint, subject.sourceVersion, {fixtureOverlays:{[subject.canonicalId]:{sourceVersion:subject.sourceVersion,overrides:pendingFixtureOverrides}}}, buildHearthsDoorSuccessor);
    return subject.turns?{...overlay,authoredRoofOrientations:true}:overlay;
  }});
  for(const failure of [result.renderFailure,...(result.metrics?.stockRefusals??[]).map(r=>r.renderFailure)].filter(Boolean))
    failureContexts.set(failure.planSha256,hostInputsSha256);
  return result;
};
let result, appliedSource=source;
if (autoTurns) {
  const nativeBytes=await readFile(intrinsic);
  assert.equal(sha(nativeBytes),intrinsicPin);
  const report=JSON.parse(nativeBytes[0]===0x1f&&nativeBytes[1]===0x8b?gunzipSync(nativeBytes):nativeBytes);
  const matches=report.results.filter(row=>row.canonicalId===source.canonicalId&&row.sourceVersion===source.sourceVersion);
  assert.equal(matches.length,1);
  const [north]=matches;
  assert.equal(sha(JSON.stringify(north.placement)),source.placementContractSha256);
  const variants=[north,...certifiedTurnRows];
  assert(variants.length<=4&&new Set(variants.map(row=>row.turns)).size===variants.length);
  phase('rank-source-turns');
  const ranked=await rankResidentialTurns(world,site,variants.map(row=>row.placement),bounds);
  const trials=[], maxEnd=deadline;
  const shortlist=ranked.filter(row=>row.open>0).slice(0,2);
  for (const [index,rank] of shortlist.entries()) {
    if(performance.now()>=maxEnd)break;
    const variant=variants.find(row=>row.turns===rank.turn);
    const subject={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,turns:variant.turns,
      placementContractSha256:sha(JSON.stringify(variant.placement))};
    const catalog=variant.turns ? await pendingSource(subject):initialCatalog;
    const now=()=>performance.now();
    const end=index===0&&shortlist.length>1?now()+Math.max(0,maxEnd-now())*.62:maxEnd;
    const tested=await plan(subject,catalog,createPrestigeLotBudget(now,end));
    trials.push({turn:rank.turn,state:tested.state,contract:subject.placementContractSha256,metrics:tested.metrics});
    result=tested;
    if(tested.ok){appliedSource=subject;break;}
  }
  result??={ok:false,state:performance.now()>=maxEnd?'site-timed-out':'no-coarse-residential-parcel'};
  result.residentialRotation={ranked,trials};
} else result=await plan(source,initialCatalog,createPrestigeLotBudget(()=>performance.now(),deadline));

phase('verify-and-seal-detached-result');
if(owners&&pendingTheater&&result.ok&&result.ordinary){const{reviewOrdinaryTheaterOwner}=await import('./ordinary-theater-owner-review.mjs');const checked=await reviewOrdinaryTheaterOwner({result,handle:pendingTheater,source:appliedSource,site,before,owners,requestSha256:pin,descriptorSha256:siteSha256,exactDescriptorReservation:ownerFiles.exactDescriptorReservation});ownerFiles.checkCurrent();if(!checked.accepted){result={ok:false,state:'ordinary-theater-final-owner-refusal',metrics:{...result.metrics,ownerReview:checked.review},ownerRefusedGeometry:checked.geometry};}else {result.metrics.ownerReview=checked.review;result.ownerGeometry=checked.geometry;result.ownerDescriptorSelf=checked.descriptorSelf;}}
assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}), before);
const { pair, ordinary, ...summary } = result;
if(owners&&result.ok){
  assert.equal(summary.metrics?.ownerReview?.state,'pending-root-reservation','Missing final native owner review');
  ownerFiles.checkCurrent();
  summary.ownerReview=summary.metrics.ownerReview;
}
const rawFailures=[result.renderFailure,...(result.metrics?.stockRefusals??[]).map(r=>r.renderFailure)].filter(Boolean);
if(rawFailures.length){
  // Both snapshots must agree; an in-flight asset edit cannot become sealed evidence.
  const finalClosure=await renderEvidence.exactRendererClosure().catch(()=>null);
  if(initialClosure&&initialClosure===finalClosure){
    const seen=new Set(),witnesses=rawFailures.map(r=>renderEvidence.sealRenderFailure({...r,hostInputsSha256:failureContexts.get(r.planSha256)},initialClosure)).filter(r=>r&&!seen.has(r.planSha256)&&seen.add(r.planSha256));
    summary.renderFailureWitnesses=witnesses;
  }else summary.renderFailureWitnessWarning='Renderer closure absent or changed; diagnostic only';
}
if (pendingTheater) Object.assign(summary,{pendingTheater,theaterSetupMs});
else if(highpassMode) summary.pendingHighpass={sha256:intrinsicPin,settlement:site.classification,authority:"detached-source-only"};
else if (mode) summary.pendingIntrinsic = {sha256:intrinsicPin,builderHead,settlement:site.classification};
await mkdir(output);
if (ordinary) {
  assert(pendingTheater && consecutiveVillageRoadStages(ordinary.placement,ordinary.paving,ordinary.scope));
  const bytes=JSON.stringify(ordinary)+'\n';
  await writeFile(join(output,'ordinary-theater.json'),bytes,{flag:'wx'});
  summary.ordinarySha256=sha(bytes);
}
if (pair) {
  assert(consecutiveVillageRoadStages(pair.placement, pair.paving, pair.scope));
  assert.equal(sha(pair.planBytes), summary.planSha256);
  const data = JSON.stringify(pair)+'\n';
  await writeFile(join(output,'pair.json'), data, { flag:'wx' });
  summary.pairSha256 = sha(data);
  summary.proposal = pair.proposal;
}
Object.assign(summary, {inputSha256:pin, beforeSha256, source:appliedSource, siteSha256, sourceUnchanged:true,
  milliseconds: Math.round(performance.now()-start), authority:'detached-only', admitted:false});
await writeFile(join(output,'summary.json'), JSON.stringify(summary,null,2)+'\n', {flag:'wx'});
console.log(JSON.stringify(summary));
if (!result.ok) process.exitCode = 1;
