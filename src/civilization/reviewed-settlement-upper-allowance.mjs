import {runtimeMeshKey,runtimeSectionForY} from '../world-height.mjs';
import {UPPER_SECTION_BYTES,UpperTerrainBudgetExceeded} from '../world-height-mesh-pages.mjs';
import {SKY_MESH_MAX_STAGED_BYTES as UPPER_STAGE_BYTES} from '../floating-islands/sky-source-mesh.mjs';
import {readWorldJournalRaw} from '../persistence.mjs';
const site='civ:surface-v1:2131249359:-2:2', seed=2131249359;
const generator='mythwrought-world-ascension-v120';
const id='r1:greenhouse:enchanted-forest:medium:002';
const source='011f4ebe38b55c1ee786fa8f8d8120b1820657d3c2fd9e44fde5c5324afe9085';
const pairPin='a45c51b1b7b789112f2c5efd55767db0c7c2cc1cdcf47e69ae2ef252aa87b457';
const placementPin='4fa5bce4259faeec622de4421a3ac187c4a436f2a0da2dcfbced9809a7d28d87';
const pavingPin='8c3ff96de91a331e7d8c3ee4ab5b76fec71f167faa3d65d9571b9da23ca99f17';
const planPin='aab50ee647d1cdffde6710c1cb60eed5fb831caa01a1edb038285e98a2de53c6';
const beforePin='9df1828309c40753f95c2af334e9e8c353062d787fb90dd0f01b9352a426a244';
const grants=new WeakMap(), nativeLimits=new WeakSet();
const origin=[-1182,9,1772], affected='sky:-73,111,0';
const plot={canonicalId:id,sourceVersion:source,origin,turns:0};
const encode=new TextEncoder();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',typeof b==='string'?encode.encode(b):b))]
  .map(n=>n.toString(16).padStart(2,'0')).join('');
const exactScope=s=>s?.site===site&&s.seed===seed&&s.generator===generator;

const upperReviewRegistry=Object.freeze([
  Object.freeze({scope:{site,seed,generator},plot,source,pairPin,placementPin,pavingPin,planPin,beforePin,
    pairFile:'pair.json',sections:[affected]}),
  Object.freeze({scope:{site:'civ:surface-v1:1417612859:-5:-3',seed:1417612859,generator},
    plot:{canonicalId:id,sourceVersion:source,origin:[-3478,8,-1944],turns:0},source,
    pairPin:'63c134db4d86f8f5a966c3f29bdd8082455800990c085a3ab26bc758f154e40a',
    placementPin:'698714f8b51b01ed4d54d8ce7f4b2c09b7cebf7c28acbe2eca629b4cae93423e',
    pavingPin:'4c7c0e1555206400d80a105272f10fe9dcf575530ec00b1180a1fc6bc847751d',
    planPin:'d095a3c481bfe92456b4e3293ae5544ff634e94497daedd55e6df6fdf2527787',
    beforePin:'7989f6716eb86f56426712a69e843e888c556b70fc411fb49fc452f1e11cafae',
    pairFile:'alternate-pair.json',measurementFile:'alternate-measurement.json',
    measurementPin:'2acf217a26d98a5762eca8e7db5f51a9d0fb6c82875627d5b8c8f03a38b8f493'})
]);
const matchesScope=(a,b)=>a?.site===b.site&&a.seed===b.seed&&a.generator===b.generator;
const reviewForScope=scope=>upperReviewRegistry.find(r=>matchesScope(scope,r.scope));

async function measuredAllowances(review,measurement,owned) {
  if(!review.measurementPin)return new Map(review.sections.map(key=>[key,UPPER_STAGE_BYTES]));
  const m=measurement?.nativeUpperMeasurement;
  if(measurement?.ok!==true||measurement.pairSha256!==review.pairPin||!m||!m.complete||!m.nativeColdReadback||
    m.planSha256!==review.planPin||m.beforeSha256!==review.beforePin||m.sourceVersion!==review.source||
    !Array.isArray(m.sections)||m.sections.length!==owned.size||m.expectedSections!==owned.size)return null;
  const limits=new Map(),seen=new Set();
  for(const row of m.sections){
    if(seen.has(row.section)||owned.get(row.section)!==row.sourceOwnedRows||!Number.isSafeInteger(row.bytes)||
      row.bytes<0||row.bytes>UPPER_STAGE_BYTES)return null;
    seen.add(row.section);
    if(row.bytes>UPPER_SECTION_BYTES)limits.set(row.section,row.bytes);
  }
  const {planNativeUpperStaging}=await import('../world-height-budget.mjs');
  const independentlyPlanned=planNativeUpperStaging(m.sections);
  if(!independentlyPlanned||!same(independentlyPlanned,m.staging)||
    m.bytes!==independentlyPlanned.residentBytes||m.expectedSections!==independentlyPlanned.residentOwners||
    m.budget!==UPPER_STAGE_BYTES||m.exceptionalSections!==limits.size||
    m.exceptionalBytes!==[...limits.values()].reduce((sum,bytes)=>sum+bytes,0))return null;
  return limits;
}

/** Exact archive verifier; its result is descriptive, never a renderer capability. */
export async function inspectReviewedSettlementUpperArchive(pairBytes,sourceBytes,measurementBytes){
  try{
    const pin=await hash(pairBytes),review=upperReviewRegistry.find(r=>r.pairPin===pin);
    if(!review||await hash(sourceBytes)!==review.source||
      (review.measurementPin?(!measurementBytes||await hash(measurementBytes)!==review.measurementPin):measurementBytes!==undefined))return null;
    const decode=new TextDecoder(),pair=JSON.parse(decode.decode(pairBytes)),blueprint=JSON.parse(decode.decode(sourceBytes));
    const measurement=measurementBytes&&JSON.parse(decode.decode(measurementBytes));
    if(!matchesScope(pair.scope,review.scope)||blueprint.id!==review.plot.canonicalId||
       await hash(pair.planBytes)!==review.planPin||await hash(pair.placement)!==review.placementPin||
       await hash(pair.paving)!==review.pavingPin)return null;
    const {openVillagePlacementStage,consecutiveVillageRoadStages}=await import('./placement-stage.mjs');
    if(!consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope))return null;
    const p=openVillagePlacementStage(pair.placement,pair.scope).stage,q=openVillagePlacementStage(pair.paving,pair.scope).stage;
    if(!same(p.plots,[review.plot])||!same(q.plots,[review.plot])||!q.road.length||
       await hash(JSON.stringify(p.before))!==review.beforePin)return null;
    const owned=new Map(),{origin}=review.plot;
    for(const {at} of blueprint.placements){
      const [x,y,z]=at.map((n,i)=>n+origin[i]);
      const section=runtimeSectionForY(y);
      if(section>0){
        const key=runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),section);
        owned.set(key,(owned.get(key)??0)+1);
      }
    }
    const limits=await measuredAllowances(review,measurement,owned);
    if(!limits?.size||[...limits].some(([key])=>!owned.has(key)))return null;
    const footprint=blueprint.footprint;
    if(!footprint||!Number.isSafeInteger(footprint.width)||!Number.isSafeInteger(footprint.depth)||
       footprint.width<=0||footprint.depth<=0)return null;
    const bounds={x0:origin[0],x1:origin[0]+footprint.width,z0:origin[2],z1:origin[2]+footprint.depth};
    for(const key of limits.keys()){
      const [cx,cz]=key.slice(4).split(',').map(Number);
      bounds.x0=Math.min(bounds.x0,cx*16);bounds.x1=Math.max(bounds.x1,(cx+1)*16);
      bounds.z0=Math.min(bounds.z0,cz*16);bounds.z1=Math.max(bounds.z1,(cz+1)*16);
    }
    bounds.x0-=16;bounds.x1+=16;bounds.z0-=16;bounds.z1+=16;
    const sectionKeys=[...limits.keys()];
    return {scope:{...review.scope},after:q.staged,road:q.road.map(row=>row.at.join(',')),
      owned:[...limits.keys()].reduce((n,key)=>n+owned.get(key),0),sectionKey:sectionKeys[0],sectionKeys,
      limits:Object.fromEntries(limits),bounds};
  }catch{return null;}
}

export function exactWispglassNativeFinalLimit({scope,plan,beforeSha256,planSha256},key){
  if(!exactScope(scope)||!same(plan,plot)||beforeSha256!==beforePin||planSha256!==planPin||key!==affected)return undefined;
  const token=Object.freeze({});nativeLimits.add(token);return token;
}
// Native-only custody. A byte-pinned developer request may ask for a single
// source-owned upper section. Matching a request does not produce a draw grant.
const nativeReviews=new WeakMap(), measuredNative=new WeakMap();
const digest=/^[a-f0-9]{64}$/;
export function openNativeUpperReview({scope,original,pose,beforeSha256,contractSha256,section}={}){
  if(!Number.isSafeInteger(scope?.seed)||scope.generator!==generator||
     typeof scope.site!=='string'||!scope.site.startsWith('civ:surface-v1:'+scope.seed+':')||!/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(scope.site)||
     typeof original?.canonicalId!=='string'||!digest.test(original.sourceVersion??'')||
     pose?.turns!==0||pose.origin?.length!==3||!pose.origin.every(Number.isSafeInteger)||
     !digest.test(beforeSha256??'')||!digest.test(contractSha256??'')||section!=='all-authored'&&!/^sky:-?\d+,-?\d+,\d+$/.test(section??''))return null;
  const handle=Object.freeze({});
  nativeReviews.set(handle,structuredClone({scope,original,pose,beforeSha256,contractSha256,section}));
  return handle;
}

export async function bindNativeUpperReview(handle,{scope,original,pose,beforeSha256,contract,blueprint,planBytes,planSha256,isCurrent}){
  const expected=nativeReviews.get(handle);
  if(!expected||!same(expected.scope,scope)||!same(expected.original,original)||!same(expected.pose,pose)||
     expected.beforeSha256!==beforeSha256||!isCurrent?.()||!digest.test(planSha256??'')||
     await hash(planBytes)!==planSha256||await hash(JSON.stringify(contract))!==expected.contractSha256||
     await hash(JSON.stringify(blueprint))!==original.sourceVersion||blueprint.id!==original.canonicalId||
     contract.canonicalId!==original.canonicalId||contract.sourceVersion!==original.sourceVersion||
     !contract.orientations?.includes(pose.turns)||!isCurrent())return null;
  const actual=JSON.parse(planBytes);
  if(!same(actual.scope,scope)||!same(actual.original,original)||!same(actual.pose,pose)||actual.beforeSha256!==beforeSha256)return null;
  const owned=new Map();
  for(const {at} of blueprint.placements??[]){
    const [x,y,z]=at.map((n,i)=>n+pose.origin[i]);
    const section=runtimeSectionForY(y);
    if(section>0){
      const key=runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),section);
      if(expected.section==='all-authored'||expected.section===key)
        owned.set(key,(owned.get(key)??0)+1);
    }
  }
  if(!owned.size)return null;
  const tokens=new Map(), measurements=new Map();const strict=expected.section==='all-authored';
  for(const [key,sourceOwnedRows] of owned){
    const token=Object.freeze({});
    tokens.set(key,token);measuredNative.set(token,{isCurrent,key,sourceOwnedRows,measurements,strict});
  }
  const group=expected.section==='all-authored';let phases,nativeColdReadback=false;
  return Object.freeze({group,recordPhases(plan){if(group&&isCurrent())phases=structuredClone(plan);},
    recordColdReadback(){if(group&&isCurrent()&&phases)nativeColdReadback=true;},keys:Object.freeze([...owned.keys()]),tokenFor:key=>isCurrent()?tokens.get(key):undefined,
    evidence:()=> {
      if(!isCurrent()||!measurements.size)return undefined;
      const sections=[...measurements.values()].sort((a,b)=>a.section.localeCompare(b.section));
      const exceptional=sections.filter(row=>row.bytes>UPPER_SECTION_BYTES);
      if(!group&&!exceptional.length)return undefined;
      const common={planSha256,beforeSha256,sourceVersion:original.sourceVersion,budget:UPPER_STAGE_BYTES};
      return Object.freeze(group?{...common,sections,expectedSections:owned.size,complete:sections.length===owned.size,
        exceptionalSections:exceptional.length,exceptionalBytes:exceptional.reduce((sum,row)=>sum+row.bytes,0),
        bytes:sections.reduce((sum,row)=>sum+row.bytes,0),...(phases&&{staging:structuredClone(phases),nativeColdReadback})}:{...common,...exceptional[0]});
    }});
}

// Called only after stock composition has computed and validated the actual
// streams. Never changes owner capacity, residency, staging or draw admission.
export function measureReviewedNativeUpper(token,bytes){
  const review=measuredNative.get(token);
  if(!review?.isCurrent()||!Number.isSafeInteger(bytes)||bytes<0)return UPPER_SECTION_BYTES;
  const previous=review.measurements.get(review.key);
  if(previous&&previous.bytes!==bytes){
    if(review.strict)throw new UpperTerrainBudgetExceeded('Authenticated native upper section changed during cold readback');
    return UPPER_SECTION_BYTES;
  }
  review.measurements.set(review.key,{section:review.key,sourceOwnedRows:review.sourceOwnedRows,bytes});
  return bytes>UPPER_SECTION_BYTES&&bytes<=Math.min(10*UPPER_SECTION_BYTES,UPPER_STAGE_BYTES)?bytes:UPPER_SECTION_BYTES;
}

export function reviewedNativeUpperLimit(token){
  return nativeLimits.has(token)?Math.min(10*UPPER_SECTION_BYTES,UPPER_STAGE_BYTES):UPPER_SECTION_BYTES;
}
export function markReviewedUpperDraw(grant,key,vertices,indices,water){
  const grantState=grants.get(grant),limit=grantState&&Object.hasOwn(grantState.limits,key)&&grantState.limits[key];
  if(limit&&grantState.verify()) reviewedDraws.set(water,{key,vertices,indices,verify:grantState.verify,limit});
  return water;
}
const reviewedDraws=new WeakMap();
export function reviewedUpperDrawLimit(vertices,indices,water,key){
  const mark=reviewedDraws.get(water);
  return mark&&typeof key==='string'&&mark.key===key&&mark.vertices===vertices&&mark.indices===indices&&mark.verify()
    ? mark.limit:UPPER_SECTION_BYTES;
}
export function reviewedSavedBankEquivalence(observed,expected){
  if(same(observed,expected)) return true;
  try{
    if(!observed||!expected||!same(Object.keys(observed),Object.keys(expected)))return false;
    for(const k of Object.keys(expected)){
      if(k==='base'){
        const [primary,journal,backup]=observed.base;
        const [p,j,b]=expected.base;
        if(primary!==p||!(backup===b||backup===p)||
           !(journal===j||readWorldJournalRaw(journal,seed)===p))return false;
      }else if(!same(observed[k],expected[k]))return false;
    }
    return true;
  }catch{return false;}
}
const geometryBanks={base:'edits',pack2:'cells',manual14:'entries',pack5:'entries',pack3:'entries'};
function localGeometry(doc,rows,bounds,ownerSeed){
  if(!doc||doc.seed!==ownerSeed||!Array.isArray(doc[rows]))throw Error('Unknown settlement owner geometry');
  const { [rows]: entries, ...header }=doc;
  return [header,entries.filter(row=>{
    const [x,y,z]=Array.isArray(row)?row:row?.at??[];
    if(![x,y,z].every(Number.isSafeInteger))throw Error('Unknown owner coordinate');
    return x>=bounds.x0&&x<bounds.x1&&z>=bounds.z0&&z<bounds.z1;
  })];
}
function physicalIdentity(world,bounds){
  try{
    if(!world.manual14Layer||!world.pack3Runtime||!world.pack5Layer)return null;
    const docs={base:world.save(),pack2:world.pack2Snapshot(),manual14:world.manual14Layer.snapshot(),
      pack5:world.pack5Layer.snapshot(),pack3:JSON.parse(world.pack3Runtime.serialize())};
    return JSON.stringify(Object.entries(geometryBanks).map(([k,rows])=>localGeometry(docs[k],rows,bounds,world.seed)));
  }catch{return null;}
}
function scopedBanksEquivalent(observed,expected,bounds,ownerSeed){
  try{
    if(!bounds||!observed||!expected||!same(Object.keys(observed),Object.keys(expected))||
       !same(observed.profile,expected.profile))return false;
    for(const [key,rows] of Object.entries(geometryBanks)){
      const [primary,journal,backup]=observed[key], [prior,priorJournal,priorBackup]=expected[key];
      if(typeof primary!=='string'||typeof prior!=='string'||
          !same(localGeometry(JSON.parse(primary),rows,bounds,ownerSeed),localGeometry(JSON.parse(prior),rows,bounds,ownerSeed)))return false;
      const priorLocal=localGeometry(JSON.parse(prior),rows,bounds,ownerSeed);
      const knownPrevious=(raw,original)=>raw===original||raw===prior||raw===primary||
        typeof raw==='string'&&same(localGeometry(JSON.parse(raw),rows,bounds,ownerSeed),priorLocal);
      if(key==='manual14'||key==='pack3'){
        // These two-slot owners have a plain previous-good copy, not a journal.
        if(!knownPrevious(journal,priorJournal))return false;
      }else if(readWorldJournalRaw(journal,ownerSeed)!==primary||!knownPrevious(backup,priorBackup)){
        // World, Pack 2 and Pack 5 use the same checksummed owner envelope.
        // Validate all current journal bytes; no authority comes from a backup.
        return false;
      }
    }
    return true;
  }catch{return false;}
}
export async function readReviewedUpperOwnerAssets(scope,fetcher=fetch){
  const review=reviewForScope(scope);
  if(!review)return null;
  const root=new URL('../../assets/civilization/reviewed-wispglass-upper/',import.meta.url);
  const names=[review.pairFile,'source.json',...(review.measurementFile?[review.measurementFile]:[])];
  const responses=await Promise.all(names.map(name=>fetcher(new URL(name,root))));
  if(responses.some(response=>!response.ok))return null;
  const [pairBytes,sourceBytes,measurementBytes]=await Promise.all(responses.map(async r=>new Uint8Array(await r.arrayBuffer())));
  return {pairBytes,sourceBytes,measurementBytes};
}
/** Runtime proof transport. Caller must supply the active owner-world predicate, not a detached preview. */
export async function openReviewedSettlementUpperAllowance({pairBytes,sourceBytes,measurementBytes,indexedDB,storage,world,location,isCurrent}){
  const review=reviewForScope(location?.scope);
  if(!review||world?.seed!==review.scope.seed||world.base?.generationProfile?.generator!==review.scope.generator||
     typeof isCurrent!=='function'||isCurrent(world)!==true||location.placementSha256!==review.placementPin||
     location.pavedStageSha256!==review.pavingPin)return null;
  const archive=await inspectReviewedSettlementUpperArchive(pairBytes,sourceBytes,measurementBytes);
  if(!archive||!matchesScope(archive.scope,review.scope)||!same(location.roads,archive.road))return null;
  const current=()=>isCurrent(world)===true, ownerSeed=review.scope.seed;
  const {inspectCombinedVillagePlacement}=await import('./service-placement.mjs');
  const {readVillageCohortPlacements}=await import('./placement-stage.mjs');
  const {readVillagePlacementSave}=await import('./placement-save-repair.mjs');
  const stock=await inspectCombinedVillagePlacement({indexedDB,identity:location.scope,isCurrent:current,includePaving:true});
  if(!stock.ok||!stock.paving||stock.revision!==2||stock.placementSha256!==review.placementPin||
     stock.pavedStageSha256!==review.pavingPin||
     !same(readVillageCohortPlacements(stock.receipt.request.evidence,stock.receipt.outcome),[review.plot]))return null;
  const currentImage=()=>readVillagePlacementSave(storage,ownerSeed,{includePack3:true});
  const liveImage=currentImage();
  if(!scopedBanksEquivalent(liveImage,archive.after,archive.bounds,ownerSeed))return null;
  const mounted=physicalIdentity(world,archive.bounds);
  const committed=JSON.stringify(Object.entries(geometryBanks).map(([key,rows])=>
    localGeometry(JSON.parse(liveImage[key][0]),rows,archive.bounds,ownerSeed)));
  if(!mounted||mounted!==committed)return null;
  const exactLive=()=>current()&&scopedBanksEquivalent(currentImage(),archive.after,archive.bounds,ownerSeed)&&physicalIdentity(world,archive.bounds)===mounted;
  if(!exactLive())return null;
  const grant=Object.freeze({sectionKey:archive.sectionKey,sectionKeys:Object.freeze([...archive.sectionKeys])});
  grants.set(grant,{verify:exactLive,limits:archive.limits});
  return grant;
}
