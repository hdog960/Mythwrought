import {isReviewedPassiveInstitutionId} from './reviewed-passive-institution-policy.mjs';
import {authenticatePinnedBlueprint} from './pinned-builder-sources.mjs';
import { matchesModuleProducer, workshopForProducer } from '../../src/civilization/original-material-workshops.mjs';
import {isRegisteredSchoolId} from '../../src/civilization/ordinary-registered-school.mjs';
import {pins as productionPins} from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import {PRESTIGE_SEARCH_MS} from './prestige-lot-budget.mjs';
import {originalSettlementBuildingCount} from '../../src/civilization/settlement-catalog-offer.mjs';
import {rejectFrontage} from './retained-frontage-disposition.mjs';
import {checkPendingRetainedQa,openRetainedStageForReview} from './pending-retained-road-qa.mjs';
import {summarizePrefabLayerInput} from './inspect-prefab-layers.mjs';
import { inspectPack5SourceAdmissibility } from './prestige-pack5-source-precheck.mjs';
import { isOriginalModuleBlueprint } from '../../src/civilization/settlement-materializer.mjs';
import { isOriginalMountainMarket } from '../../src/civilization/original-mountain-market.mjs';
import { isOriginalInstitutionBlueprint } from '../../src/civilization/original-institution.mjs';
import {createHash} from 'node:crypto';
import {readFile, realpath, stat, writeFile} from 'node:fs/promises';
import {isAbsolute, relative, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createBuildingCatalog} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {review} from '../../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs';
import {openReviewedBoundedSettlementCatalog} from '../../src/civilization/bounded-building-source.mjs';
import {openOrdinaryDesertProduction} from '../../src/civilization/ordinary-desert-production.mjs';
import {allowsNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {openVillagePlacementStage, consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {createArchivedRoadScreen} from './prestige-archived-road-screen.mjs';
import {planBatch} from './prestige-batch-queue.mjs';
import {assessIntrinsicReuse, builderIdentity} from './prefab-intrinsic-reuse.mjs';
import {assessOriginalProductionIntake} from './production-qualification-receipts.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const jsha=x=>sha(JSON.stringify(x));
const digest=/^[a-f0-9]{64}$/;
const schema='mythwrought.prestige-qualification-flow.v1';
const classes=['village','town','city'];
const localPath=p=>typeof p==='string' && p.length<=512 && p.split('/').every(part=>/^[A-Za-z0-9._-]+$/.test(part)&&part!=='.'&&part!=='..');
const integerTuple=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isSafeInteger);
const exactKeys=(obj,keys)=>obj && typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k));
const isPin=v=>exactKeys(v,['file','sha256'])&&localPath(v.file)&&digest.test(v.sha256??'');
const check=(ok,why)=>{if(!ok)throw Error(why);};

async function readLocal(root,file,max=32*1024*1024) {
  check(localPath(file),'Expected a checkout-relative local path');
  const path=await realpath(resolve(root,file)), suffix=relative(root,path);
  check(suffix && !isAbsolute(suffix)&&suffix.split(/[\\/]/)[0]!=='..','Input escapes checkout');
  const info=await stat(path);
  check(info.isFile()&&info.size<=max,'Input is not a bounded local file');
  return readFile(path);
}

function parseWork(work) {
  check(exactKeys(work,['schema','road','candidates','reuseArchiveAuthentication','builder','pack5SourcePrecheck','prefabLayerSummary'])&&work.schema===schema,'Unknown qualification flow schema');
  const {road,candidates}=work;
  check(work.builder===undefined||typeof work.builder==='string'&&work.builder.length<=512,'Invalid frozen Builder path');
  check(exactKeys(road,['archive','archiveSha256','expectedPlacementSha256','expectedPavingSha256','site','near','bounds','allowLateralSpurs','includePoseEvidence'])&&
    localPath(road.archive)&&[road.archiveSha256,road.expectedPlacementSha256,road.expectedPavingSha256].every(x=>digest.test(x??''))&&
    integerTuple(road.near,2)&&[undefined,true,false].includes(road.allowLateralSpurs)&&[undefined,true,false].includes(road.includePoseEvidence)&&
    [undefined,true,false].includes(work.reuseArchiveAuthentication)&&[undefined,true,false].includes(work.pack5SourcePrecheck)&&[undefined,true,false].includes(work.prefabLayerSummary),'Invalid pinned road request');
  const {site,bounds}=road;
  check(exactKeys(site,['id','seed','generator','classification','biome','center'])&&
    /^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(site.id??'')&&Number(site.id.split(':')[2])===site.seed&&
    Number.isSafeInteger(site.seed)&&/^mythwrought-[a-z0-9-]+$/.test(site.generator??'')&&classes.includes(site.classification)&&
    ['desert','enchanted-forest','temperate','snow','mountain'].includes(site.biome)&&integerTuple(site.center,3),'Invalid exact site');
  check(exactKeys(bounds,['maxSockets','maxPoses','maxResolved','maxColumns'])&&
    Object.entries({maxSockets:16,maxPoses:64,maxResolved:4,maxColumns:4096}).every(([k,limit])=>
      Number.isSafeInteger(bounds[k])&&bounds[k]>=1&&bounds[k]<=limit),'Explicit bounded scout limits required');
  check(Array.isArray(candidates)&&candidates.length>=1&&candidates.length<=6,'Expected 1 to 6 candidates');
  for(const c of candidates){
    check(exactKeys(c,['canonicalId','sourceVersion','contractSha256','priority','control','source','intrinsic','proofRefs','pendingRetainedQa','pendingRetainedStage'])&&
      /^(?:r[1-3]|r3a):[a-z0-9:-]{1,100}$/.test(c.canonicalId??'')&&digest.test(c.sourceVersion??'')&&digest.test(c.contractSha256??'')&&
      [undefined,true,false].includes(c.control)&&[undefined,'stock','reviewed-eastern-desert-source-only','frozen-builder-pending'].includes(c.source),
    'Invalid exact original candidate');
    if(c.source==='frozen-builder-pending')check(work.builder && !c.control,'Expected pinned Builder and a pending original');
    if(c.intrinsic)check(exactKeys(c.intrinsic,['file','sha256','mode','turns','allowCompactPack1'])&&
      isPin({file:c.intrinsic.file,sha256:c.intrinsic.sha256})&&Number.isInteger(c.intrinsic.turns)&&
      c.intrinsic.turns>=0&&c.intrinsic.turns<=3&&typeof c.intrinsic.mode==='string'&&
      [undefined,true,false].includes(c.intrinsic.allowCompactPack1),'Invalid intrinsic reference');
    if(c.pendingRetainedQa!==undefined){
      const q=c.pendingRetainedQa;
      check(exactKeys(q,['packet','artifacts'])&&isPin(q.packet)&&Array.isArray(q.artifacts)&&
        q.artifacts.length<=64&&q.artifacts.every(isPin)&&new Set(q.artifacts.map(pin=>pin.sha256)).size===q.artifacts.length,
        'Invalid owner-pinned QA packet or explicit artifact list');
    }
    if(c.pendingRetainedStage!==undefined){
      const q=c.pendingRetainedStage;
      check(exactKeys(q,['packet','artifacts'])&&isPin(q.packet)&&Array.isArray(q.artifacts)&&
        q.artifacts.length===6&&q.artifacts.every(isPin)&&new Set(q.artifacts.map(pin=>pin.sha256)).size===6,
        'Invalid owner-pinned native stage review packet or artifact list');
    }
    if(c.proofRefs!==undefined)check(Array.isArray(c.proofRefs)&&c.proofRefs.length<=3&&c.proofRefs.every(isPin),'Invalid typed receipt references');
  }
  return planBatch(candidates,{posesPerCandidate:1,attemptsPerCandidate:1,msPerCandidate:600000}).order;
}

async function inspectCandidatePendingQa(root,c,site){
  const {packet,artifacts}=c.pendingRetainedQa;
  const paths=new Map(artifacts.map(pin=>[pin.sha256,pin.file]));
  const no=(state,reason)=>({state,reason,verifiedSiteCount:0,placementAuthority:false,catalogAuthority:false,sites:[]});
  try{
    const packetBytes=await readLocal(root,packet.file,256*1024);
    if(sha(packetBytes)!==packet.sha256)return no('refused','unmatched-qualification-flow-qa-packet-pin');
    const parsed=JSON.parse(packetBytes), p=parsed?.candidate;
    if(p?.id!==c.canonicalId||p?.sourceVersion!==c.sourceVersion||p?.contractSha256!==c.contractSha256||
        p?.classification!==site.classification||p?.biome!==site.biome)
      return no('refused','foreign-qualification-flow-qa-packet');
    return await checkPendingRetainedQa({packetBytes,expectedQaSha256:packet.sha256,async readArtifact(id){
      const path=paths.get(id);
      if(path===undefined)return null;
      try{return await readLocal(root,path,8*1024*1024);}
      catch(error){if(error.code==='ENOENT')return null;throw error;}
    }});
  }catch(error){
    return error.code==='ENOENT'?no('needs-evidence','no-local-qa-packet'):
      no('refused','invalid-local-qualification-flow-qa-input');
  }
}



async function inspectCandidateStageReview(root,c,road) {
  const {packet,artifacts}=c.pendingRetainedStage;
  const no=(state,reason)=>({state,reason,verifiedSites:0,placementAuthority:false,catalogAuthority:false});
  try {
    const bytes=await readLocal(root,packet.file,32768);
    check(sha(bytes)===packet.sha256,'unmatched-qualification-flow-stage-review-pin');
    const request=JSON.parse(bytes),p=request.candidate;
    check(p?.id===c.canonicalId&&p.sourceVersion===c.sourceVersion&&p.contractSha256===c.contractSha256&&
      p.biome===road.site.biome&&p.classification===road.site.classification&&request.scope?.site===road.site.id&&
      request.scope.seed===road.site.seed&&request.scope.generator===road.site.generator&&
      request.pins?.prior===road.expectedPlacementSha256&&request.pins?.paving===road.expectedPavingSha256,
      'foreign-qualification-flow-stage-review-subject');
    const paths=new Map(artifacts.map(pin=>[pin.sha256,pin.file]));
    return await openRetainedStageForReview({packetBytes:bytes,expectedPacketSha256:packet.sha256,
      async readArtifact(id) {
        if(!paths.has(id))return null;
        try{return await readLocal(root,paths.get(id),8*1024*1024);}
        catch(error){if(error.code==='ENOENT')return null;throw error;}
      }});
  }catch(error){
    return error.code==='ENOENT'?no('needs-native-artifact','no-local-stage-review-packet'):no('refused',error.message);
  }
}

async function readProduction(root) {
  const assets=new URL('http://127.0.0.1/assets/civilization/');
  const fetcher=async url=>{
    const address=new URL(url);
    if(address.origin!==assets.origin||!address.pathname.startsWith(assets.pathname))return new Response(null,{status:404});
    const raw=await readLocal(root,address.pathname.slice(1)).catch(()=>null);
    return new Response(raw,{status:raw?200:404});
  };
  return {production:await openOrdinaryDesertProduction({assets,fetcher}),assets,fetcher};
}

// Precursor needs no road, save, pose or installed site. Reports are never read back as authority.
export function preparePendingSources(input) { return pendingBatch(input); }

async function pendingBatch({root,builder,ids,geometryDirectory},transfers) {
  const {guildFascia}=await import('../../src/civilization/guild-fascia-lineage.mjs');
  const {ordinaryVillageHealerSources}=await import('../../src/civilization/ordinary-village-healer.mjs');
  const {ledgerSources}=await import('../../src/civilization/ordinary-ledger-clerk.mjs');
  const {registeredLibrarySources}=await import('../../src/civilization/ordinary-registered-library.mjs');
  const {villageCivicHallSources,townCivicHallSources}=await import('../../src/civilization/original-civic-hall.mjs');
  const started=performance.now();
  check(ids.length>0 && ids.length<=6 && ids.length===new Set(ids).size && ids.every(id=>/^(?:r[1-3]|r3a):[a-z0-9:-]{1,100}$/.test(id) || /^r4:castle-palace:(?:temperate|desert|snow|enchanted-forest|mountain):(?:small|medium|large):01$/.test(id) || (id.startsWith('r4:grand-archive:')&&!!guildFascia(id)) || isReviewedPassiveInstitutionId(id) || id==='r4:civic-hall:snow:medium:01' || id==='r4:library:snow:medium:01' || id==='r4:library:temperate:medium:01' || id==='r4:healers-house:snow:medium:01' || id==='r4:healers-house:temperate:medium:01' || ledgerSources.some(source=>source.canonicalId===id) || isRegisteredSchoolId(id) || ordinaryVillageHealerSources.some(source=>source.canonicalId===id) || registeredLibrarySources.some(source=>source.canonicalId===id) || [...villageCivicHallSources,...townCivicHallSources].some(source=>source.canonicalId===id)),
    'Expected 1 to 6 distinct original IDs');
  const {openPendingPrestigeSources}=await import('./pending-prestige-source.mjs');
  root=await realpath(root);
  const {production}=await readProduction(root);
  const opened=await openPendingPrestigeSources(resolve(root,builder),production,{geometryDirectory});
  const setupMs=Math.round(performance.now()-started);
  const records=[];
  for(const id of ids){
    const {report,placement,readTransfer,mounted}=await opened.inspect(id);
    if(placement){
      const {canonicalId,sourceVersion,biome,sourcePath:path,sourceBlob:blob,contractSha256}=report;
      check(placement.canonicalId===canonicalId && placement.sourceVersion===sourceVersion &&
        jsha(placement)===contractSha256,'pending-contract-mismatch');
      report.writerSource={canonicalId,sourceVersion,biome,source:{path,blob},placement};
      const receivingMount=mounted&&report.receivingParity?structuredClone(mounted):null;
      if(transfers)transfers.push({...readTransfer(),...(receivingMount&&{receivingMount})});
    }
    const entranceClearance=await opened.entranceClearance(report);
    records.push(entranceClearance ? {...report,entranceClearance} : report);
  }
  return {schema:schema+'.pending-sources',advisoryOnly:true,grantsPlacementAuthority:false,newlyAdmitted:0,
    builderHead:opened.builderHead,builderTree:opened.builderTree,records,setupMs,milliseconds:Math.round(performance.now()-started)};
}

// Both the unsigned packet and the owner's writer re-open the frozen source. A serialized
// report is never an input. Never infer classes, role, evidence or an approval from a binding.
export async function bindPendingWriterSources({root,builder,entries,geometryDirectory}){
  const transfers=[];
  const batch=await pendingBatch({root,builder,ids:entries.map(e=>e.canonicalId),geometryDirectory},transfers);
  const bound=entries.map((entry,i)=>{
    const record=batch.records[i], exact=record.writerSource;
    check(exact && exact.canonicalId===entry.canonicalId && exact.sourceVersion===entry.sourceVersion &&
      (entry.producerId===undefined || matchesModuleProducer(exact, entry.producerId)) &&
      (entry.biome===undefined || entry.biome===exact.biome) &&
      (entry.sourcePath===undefined || entry.sourcePath===exact.source.path) &&
      (entry.sourceBlob===undefined || entry.sourceBlob===exact.source.blob) &&
      (entry.source===undefined || entry.source==='frozen-builder-pending' ||
        entry.source?.path===exact.source.path && entry.source?.blob===exact.source.blob),
    'pending-source-mismatch: '+(record.reason??entry.canonicalId));
    const expanded=entry.placement?.orientations;
    const mixed=entry.canonicalId.startsWith('r1:house:')&&Array.isArray(expanded)&&expanded.length>1&&expanded[0]===0&&expanded.every((v,i)=>Number.isInteger(v)&&v>=0&&v<4&&(i===0||v>expanded[i-1]))&&jsha({...entry.placement,orientations:[0]})===record.contractSha256;
    const expected=mixed?jsha(entry.placement):record.contractSha256;
    check((entry.placement===undefined || jsha(entry.placement)===expected) &&
      (entry.contractSha256===undefined || entry.contractSha256===expected) &&
      (entry.placementContractSha256===undefined || entry.placementContractSha256===expected),
    'pending-contract-mismatch');
    return mixed?{...exact,placement:entry.placement}:exact;
  });
  // Same bounded geometry transport as prepare-passive-prestige-review, without
  // modifying the baseline. Only the guarded owner writer may persist a result.
  function prepareTransfer(ports){
    check(jsha(ports.catalog)===productionPins.expectedIndexSha256 &&
      jsha(ports.geometry)===jsha(productionPins.geometry),'pending-catalog-mismatch');
    const catalog=structuredClone(ports.catalog), geometry={...ports.geometry}, payloads=new Map();
    for(const {original,payload,payloadSha256} of transfers){
      const {canonicalId,version,sourcePath,sourceExport,sourceBlob}=original;
      const blueprint = JSON.parse(payload), exactPayload = authenticatePinnedBlueprint(blueprint, original);
      const producerId = blueprint.id;
      const mapped = workshopForProducer(producerId, version);
      check(sha(payload)===exactPayload && exactPayload===payloadSha256 &&
        matchesModuleProducer({canonicalId,sourceVersion:version}, producerId) &&
        (!mapped || original.producerId===producerId && exactPayload===version && mapped.canonicalId===canonicalId),
      'pending-payload-mismatch');
      for(const rows of [catalog.sources,catalog.geometry.records])
        check(!rows.some(r=>r.canonicalId===canonicalId || r.version===version),'occupied-pending-geometry');
      check(!Object.hasOwn(geometry,version),'occupied-pending-geometry');
      catalog.sources.push({...original,sourceSelection:'bounded'});
      catalog.geometry.records.push({canonicalId,version,sourcePath,sourceExport,sourceBlob,producerId,bytes:payload.length,...(original.versionBasis==="compiled-cells-and-source"&&{payloadSha256:exactPayload})});
      geometry[version]='ordinary-desert-production/services';
      payloads.set(version,Buffer.from(payload));
    }
    for(const [version,bytes] of ports.payloads??[])
      check(payloads.has(version) && sha(bytes)===sha(payloads.get(version)),'foreign-pending-payload');
    return {catalog,geometry,payloads};
  }
  return {builderHead:batch.builderHead,builderTree:batch.builderTree,approvalsSha256:productionPins.expectedApprovalSha256,bound,payloadPins:transfers.map(t=>t.payloadSha256),prepareTransfer,receivingMounts:transfers.map(t=>t.receivingMount)};
}

export async function runQualificationFlow({root,work,validateOnly=false,now=()=>performance.now()}) {
  const searchEnd=now()+PRESTIGE_SEARCH_MS;
  root=await realpath(root);
  const order=parseWork(work), {road}=work;
  const bytes=await readLocal(root,road.archive);
  check(sha(bytes)===road.archiveSha256,'Unpinned road archive');
  const {placement,paving}=JSON.parse(gunzipSync(bytes,{maxOutputLength:32*1024*1024}));
  const scope={site:road.site.id,seed:road.site.seed,generator:road.site.generator};
  check(typeof placement==='string'&&typeof paving==='string'&&sha(placement)===road.expectedPlacementSha256&&
    sha(paving)===road.expectedPavingSha256&&consecutiveVillageRoadStages(placement,paving,scope),'Unpinned or foreign road stage pair');
  const stage=openVillagePlacementStage(paving,scope).stage;
  check(stage.road?.length&&stage.plots?.length&&!stage.extension,'Expected full ordinary predecessor');
  const result={schema:schema+'.result',scope,reuseArchiveAuthentication:work.reuseArchiveAuthentication===true,
    advisoryOnly:true,grantsPlacementAuthority:false,newlyAdmitted:0,archiveSha256:road.archiveSha256,
    signedRoad:{pavers:stage.road.length,plots:stage.plots.length,placementSha256:road.expectedPlacementSha256,pavingSha256:road.expectedPavingSha256},records:[]};
  const {production,assets,fetcher}=await readProduction(root);
  const {catalog:stock,buildHearthsDoorSuccessor:buildInstalledHearth}=production;
  const approvals=JSON.parse(gunzipSync(await readLocal(root,'assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
  const admitted=new Map(approvals.admissions.map(r=>[r.canonicalId,r]));
  const candidates=new Map(work.candidates.map(c=>[c.canonicalId,c]));
  const reviewedPath='negative1247-v55-eastern-desert-town';
  const needsReviewed=work.candidates.some(c=>c.source==='reviewed-eastern-desert-source-only');
  const fallback=needsReviewed ? (await openReviewedBoundedSettlementCatalog(new URL(reviewedPath+'/',assets),{
    createBuildingCatalog,expectedScope:review.scope,expectedBuilderHead:review.builderHead,
    expectedIndexBytes:review.indexBytes,expectedIndexSha256:review.indexSha256,
    expectedApprovalBytes:review.approvalBytes,expectedApprovalSha256:review.approvalSha256,
    async fetchGeometry(url){const raw=await fetcher(url.href+'.gz');return raw.ok?new Response(gunzipSync(Buffer.from(await raw.arrayBuffer()),{maxOutputLength:32*1024*1024})):raw;}
  })).catalog : null;
  const retainedIds=new Set(stage.plots.map(plot=>plot.canonicalId));
  // The registry may contain metadata-only placeholders for pending originals.
  // An actual admission or retained plot always resolves through stock; only an
  // explicitly selected, non-admitted and non-retained candidate can use review geometry.
  const pendingViews=new Map();
  const ownerFor=id=>admitted.has(id)||retainedIds.has(id)?stock:
    candidates.get(id)?.source==='reviewed-eastern-desert-source-only'?fallback:pendingViews.get(id)??stock;
  const catalog={get:id=>ownerFor(id)?.get(id),loadBlueprint:(id,opts)=>ownerFor(id)?.loadBlueprint(id,opts),
    planPlacement:(id,opts,terrain)=>ownerFor(id)?.planPlacement(id,opts,terrain)};
  let builder=null;
  if(work.builder!==undefined && !work.candidates.every(c=>c.source==='frozen-builder-pending' && !c.intrinsic)){
    check(typeof work.builder==='string'&&work.builder.length<=512,'Invalid frozen Builder path');
    builder=await builderIdentity(resolve(root,work.builder));
  }
  let pending,occupiedOriginalType;
  if(work.candidates.some(c=>c.source==='frozen-builder-pending')){
    const loader=await import('./pending-prestige-source.mjs');
    pending=await loader.openPendingPrestigeSources(resolve(root,work.builder),production);
    occupiedOriginalType=loader.occupiedOriginalType;
  }
  const eligible=[], eligibleRecords=[];
  for(const id of order){
    const c=candidates.get(id), existing=admitted.get(id);
    let row=catalog.get(id), derived;
    // A later admission in another class does not invalidate a reviewed source
    // transport. Compare *both* exact contracts before inspecting that geometry.
    // This view never replaces stock or enters the native scout or writer.
    const otherClass=existing&&!c.control&&!retainedIds.has(id)&&
      c.source==='reviewed-eastern-desert-source-only'&&
      !existing.settlements.includes(road.site.classification)&&
      existing.sourceVersion===c.sourceVersion&&jsha(existing.placement)===c.contractSha256&&
      row?.sourceVersion===c.sourceVersion&&jsha(row.placement)===c.contractSha256;
    if(otherClass)row=fallback.get(id);
    const record={canonicalId:id,sourceVersion:c.sourceVersion,site:{state:'not-tested'},prefab:{state:'missing',reason:'no-pinned-intrinsic-report'},
      typedHandoff:{state:'not-supplied',provesSite:false},intake:{state:'not-assessed'}};
    result.records.push(record);
    // Pending QA must not depend on a stock catalog row or change any decision below.
    if(c.pendingRetainedQa!==undefined)record.pendingRetainedQa=await inspectCandidatePendingQa(root,c,road.site);
    if(c.pendingRetainedStage!==undefined)record.pendingRetainedStage=await inspectCandidateStageReview(root,c,road);
    if(c.source==='frozen-builder-pending'){
      if(existing||retainedIds.has(id)){
        record.site={state:'refused',reason:'retained-or-admitted-source-must-use-stock'};continue;
      }
      derived=await pending.inspect(id);
      record.pendingSource=derived.report;
      if(!derived.forScreen){record.site={state:'refused',reason:derived.retainedRefusal??derived.report.reason};continue;}
      const target=originalSettlementBuildingCount(road.site);
      record.pendingSource.retained={plots:stage.plots.length,target:target??null,
        ordinaryRosterFull:target===undefined?null:stage.plots.length>=target};
      try {
        const view=derived.forScreen(c,road.site);
        const retained=occupiedOriginalType(stage.plots,id);
        if(retained){
          record.site={state:'refused',reason:'duplicate-building-type',retained};continue;
        }
        pendingViews.set(id,view);
        row=view.get(id);
      }catch(error){record.site={state:'refused',reason:error.message};continue;}
      record.pendingSource.freshOrdinarySiteSupported=derived.report.ordinaryClasses.includes(road.site.classification);
    }
    if(!row||row.sourceVersion!==c.sourceVersion||jsha(row.placement)!==c.contractSha256||
      !row.settlements?.includes(road.site.classification)||row.biome!==road.site.biome||!allowsNewAlphaBuilding(row)){
      record.site={state:'refused',reason:'missing-or-foreign-exact-original-contract'};continue;
    }
    if(c.intrinsic){
      if(!builder)record.prefab={state:'not-tested',reason:'frozen-builder-not-supplied'};
      else {
        const {row:_unused,...check}=await assessIntrinsicReuse({root,builder,approvedBuilderHead:approvals.builderHead,
          reportBytes:await readLocal(root,c.intrinsic.file).catch(()=>null),reportSha256:c.intrinsic.sha256, request:{
            canonicalId:id,sourceVersion:c.sourceVersion,placementContractSha256:c.contractSha256,
            mode:c.intrinsic.mode,turns:c.intrinsic.turns,allowCompactPack1:c.intrinsic.allowCompactPack1}});
        record.prefab={state:check.decision==='reuse'?'reused':'not-tested',assessment:check};
      }
    }
    if(c.proofRefs?.length){
      const references=[];
      for(const pin of c.proofRefs){
        try {
          const raw=await readLocal(root,pin.file,1024*1024), receipt=JSON.parse(raw);
          check(sha(raw)===pin.sha256&&receipt.schema==='mythwrought.production-qualification-receipt.v1'&&
            ['prefab','site'].includes(receipt.kind)&&receipt.subject?.canonicalId===id&&receipt.subject.sourceVersion===c.sourceVersion&&
            receipt.subject.placementContractSha256===c.contractSha256&&
            (receipt.kind==='prefab'||receipt.scope?.biome===row.biome&&row.settlements.includes(receipt.scope.classification)&&
              /^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(receipt.scope.site??'')&&integerTuple(receipt.scope.origin,3)),
            'Foreign reference');
          references.push({...pin,kind:receipt.kind,...(receipt.kind==='site'&&{scope:receipt.scope?.site})});
        } catch {record.typedHandoff={state:'refused',reason:'unpinned-or-foreign-typed-reference',provesSite:false};break;}
      }
      if(record.typedHandoff.state!=='refused')
        record.typedHandoff={state:'owner-review-reference-only',references,provesSite:false};
    }
    const entry={canonicalId:id,sourceVersion:c.sourceVersion,classes:[road.site.classification],biome:row.biome,placement:row.placement};
    if(existing&&existing.sourceVersion!==c.sourceVersion){record.site={state:'refused',reason:'another-version-already-admitted'};continue;}
    if(otherClass){
      record.productionScope={existingClasses:[...existing.settlements],
        requestedClass:road.site.classification,scopeExpansionRequiresOwnerDecision:true,
        grantsPlacementAuthority:false};
      if(!validateOnly){
        record.site={state:'refused',reason:'scope-expansion-requires-owner-decision'};continue;
      }
      // Report prerequisites for the requested class only. The production
      // admission and its narrower scope remain intact in productionScope.
      record.intake=assessOriginalProductionIntake({entry,prefab:null,sites:[]});
    }else record.intake=assessOriginalProductionIntake({entry,existing,prefab:null,sites:[]});
    if((existing&&!c.control&&!otherClass)||(!existing&&c.control)){
      record.site={state:'refused',reason:existing?'already-admitted':'control-must-be-existing'};continue;
    }
    // Source-exact lot search is allowed before intrinsic qualification, not
    // installation. Unverified prefab or reference can never cross intake.
    if(work.pack5SourcePrecheck===true||work.prefabLayerSummary===true){
      const blueprint=await Promise.resolve().then(()=>(otherClass?fallback:catalog).loadBlueprint(id,{settlement:road.site.classification,version:c.sourceVersion})).catch(()=>null);
      let mountedOverlay=derived?.mounted;
      // Pending overlays above were independently derived from Builder. Other source-only lanes do not use this
      // stock Hearth receiving closure. Never claim their geometry is final.
      if(existing&&!otherClass&&ownerFor(id)===stock&&blueprint?.id===id&&jsha(blueprint)===c.sourceVersion&&
          Array.isArray(blueprint.placements)&&Array.isArray(blueprint.walkable)&&!isOriginalInstitutionBlueprint(blueprint)&&
          !isOriginalModuleBlueprint(blueprint)&&blueprint.type!=='city-wall'&&!isOriginalMountainMarket(id)){
        try {mountedOverlay=buildInstalledHearth(blueprint);}catch {}
      }
      const mountedOverlaySha256=mountedOverlay&&jsha(mountedOverlay);
      if(work.prefabLayerSummary===true)record.prefabLayerSummary=summarizePrefabLayerInput({
        canonicalId:id,sourceVersion:c.sourceVersion,blueprint,mountedOverlay,mountedOverlaySha256});
      if(work.pack5SourcePrecheck===true){
        record.pack5Source=inspectPack5SourceAdmissibility({canonicalId:id,sourceVersion:c.sourceVersion,blueprint,
          mountedOverlay,expectedOverlaySha256:mountedOverlaySha256});
        if(record.pack5Source.state==='refused'){
          record.site={state:'refused',reason:'pack5-mounted-source-admissibility-refused'};
          continue;
        }
      }
    }
    if(otherClass)continue;
    if(record.pendingRetainedStage?.state==='native-stage-ready-for-review'){
      record.screenSkipped='owner-pinned-native-stage-awaits-review';
      continue;
    }
    if(derived && record.pendingSource.retained.ordinaryRosterFull!==false){
      record.site={state:'refused',reason:record.pendingSource.retained.target===null?
        'unknown-ordinary-plot-count':'ordinary-plot-count-exhausted'};
      continue;
    }
    eligible.push({...entry,classes:[road.site.classification]});eligibleRecords.push(record);
  }
  // Input-only triage. A missing verified handoff is not a negative terrain survey.
  // Do not use this field for screening, skipped work, installation or admission.
  if(validateOnly)for(const row of result.records){
    const stage=row.pendingRetainedStage;
    row.frontage=row.site.state==='refused'?rejectFrontage(row.site):
      stage?.frontage??rejectFrontage(stage);
  }
  if(eligible.length&&!validateOnly){
    const screen=createArchivedRoadScreen({root,catalog,now,searchEnd,reuseArchiveAuthentication:work.reuseArchiveAuthentication===true});
    const rows=await screen.preflightBatch(eligible,road);
    for(const [i,r] of rows.entries())eligibleRecords[i].site={
      state:r.verdict==='screened'?'advisory':r.reason.endsWith('-timed-out')?'timed-out':'refused',reason:r.reason,...(r.evidence&&{evidence:r.evidence})};
  }
  return {...result,state:validateOnly?'inputs-validated-no-site-run':'complete'};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [input,out,...flags]=process.argv.slice(2);
  if(input==='--prepare-pending'){
    const [destination,...ids]=flags;
    const withPair=ids[1]==='--pair';
    check(out && destination && (!withPair || ids.length===4 && digest.test(ids[3])),
      '--prepare-pending BUILDER OUTPUT.json ID [ID ... | --pair FILE SHA256]');
    const result=await preparePendingSources({root:process.cwd(),builder:out,ids:withPair?[ids[0]]:ids});
    if(withPair){
      const {inspectPrestigeCandidatePair}=await import('./prestige-candidate-pair.mjs');
      const [record]=result.records;
      try{
        check(record.writerSource,'no-unique-writer-source');
        const info=await stat(ids[2]);
        check(info.isFile()&&info.size<=32*1024*1024,'unbounded-pair');
        record.pairCheck=inspectPrestigeCandidatePair(await readFile(ids[2]),ids[3],record.writerSource);
      }catch(error){
        record.pairCheck={state:'refused',reason:error.message.slice(0,180),provesSite:false};
        process.exitCode=1;
      }
    }
    await writeFile(destination,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify(result));
    if(result.records.some(r=>r.state==='refused'))process.exitCode=1;
  } else {
    check(input&&out&&(flags.length===0||flags.length===1&&flags[0]==='--validate-only'),
    'Usage: node tools/civilization/prestige-qualification-flow.mjs INPUT.json OUT.json [--validate-only]');
    const work=JSON.parse(await readLocal(process.cwd(),input,65536));
    const result=await runQualificationFlow({root:process.cwd(),work,validateOnly:flags.length===1});
    await writeFile(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify({state:result.state,site:result.scope.site,candidates:result.records.length,newlyAdmitted:0}));
  }
}
