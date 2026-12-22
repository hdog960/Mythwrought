import {runtimeMeshKey,runtimeSectionForY} from '../world-height.mjs';
import {UPPER_SECTION_BYTES} from '../world-height-mesh-pages.mjs';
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

/** Exact archive verifier; its result is descriptive, never a renderer capability. */
export async function inspectReviewedSettlementUpperArchive(pairBytes,sourceBytes){
  try{
    if(await hash(pairBytes)!==pairPin||await hash(sourceBytes)!==source)return null;
    const decode=new TextDecoder(),pair=JSON.parse(decode.decode(pairBytes)),blueprint=JSON.parse(decode.decode(sourceBytes));
    if(!exactScope(pair.scope)||blueprint.id!==id||
       await hash(pair.planBytes)!==planPin||await hash(pair.placement)!==placementPin||await hash(pair.paving)!==pavingPin)return null;

    const {openVillagePlacementStage,consecutiveVillageRoadStages}=await import("./placement-stage.mjs");
    if(!consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope))return null;
    const p=openVillagePlacementStage(pair.placement,pair.scope).stage;
    const q=openVillagePlacementStage(pair.paving,pair.scope).stage;
    if(!same(p.plots,[plot])||!same(q.plots,[plot])||q.road.length!==3||
       await hash(JSON.stringify(p.before))!==beforePin)return null;
    const owned=blueprint.placements.filter(({at})=>{
      const [x,y,z]=at.map((n,i)=>n+origin[i]);
      const section=runtimeSectionForY(y);
      return section>0&&runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),section)===affected;
    }).length;
    // Own the original footprint and a full horizontal mesh-neighbor chunk, including
    // the affected section's borders. Keep all heights for floor supports and roots.
    const footprint=blueprint.footprint;
    if(!footprint||!Number.isSafeInteger(footprint.width)||!Number.isSafeInteger(footprint.depth)||
       footprint.width<=0||footprint.depth<=0)return null;
    const bounds={x0:Math.min(origin[0],-73*16)-16,x1:Math.max(origin[0]+footprint.width,(-73+1)*16)+16,
      z0:Math.min(origin[2],111*16)-16,z1:Math.max(origin[2]+footprint.depth,(111+1)*16)+16};
    return owned?{after:q.staged,road:q.road.map(row=>row.at.join(',')),owned,sectionKey:affected,bounds}:null;
  }catch{return null;}
}

export function exactWispglassNativeFinalLimit({scope,plan,beforeSha256,planSha256},key){
  if(!exactScope(scope)||!same(plan,plot)||beforeSha256!==beforePin||planSha256!==planPin||key!==affected)return undefined;
  const token=Object.freeze({});nativeLimits.add(token);return token;
}
export function reviewedNativeUpperLimit(token){
  return nativeLimits.has(token)?Math.min(10*UPPER_SECTION_BYTES,UPPER_STAGE_BYTES):UPPER_SECTION_BYTES;
}
export function markReviewedUpperDraw(grant,key,vertices,indices,water){
  const verify=grants.get(grant);
  if(verify && key===affected && verify()) reviewedDraws.set(water,{vertices,indices,verify});
  return water;
}
const reviewedDraws=new WeakMap();
export function reviewedUpperDrawLimit(vertices,indices,water){
  const mark=reviewedDraws.get(water);
  return mark&&mark.vertices===vertices&&mark.indices===indices&&mark.verify()
    ? Math.min(10*UPPER_SECTION_BYTES,UPPER_STAGE_BYTES):UPPER_SECTION_BYTES;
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
function localGeometry(doc,rows,bounds){
  if(!doc||doc.seed!==seed||!Array.isArray(doc[rows]))throw Error('Unknown settlement owner geometry');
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
    return JSON.stringify(Object.entries(geometryBanks).map(([k,rows])=>localGeometry(docs[k],rows,bounds)));
  }catch{return null;}
}
function scopedBanksEquivalent(observed,expected,bounds){
  try{
    if(!bounds||!observed||!expected||!same(Object.keys(observed),Object.keys(expected))||
       !same(observed.profile,expected.profile))return false;
    for(const [key,rows] of Object.entries(geometryBanks)){
      const [primary,journal,backup]=observed[key], [prior,priorJournal,priorBackup]=expected[key];
      if(typeof primary!=='string'||typeof prior!=='string'||
          !same(localGeometry(JSON.parse(primary),rows,bounds),localGeometry(JSON.parse(prior),rows,bounds)))return false;
      const priorLocal=localGeometry(JSON.parse(prior),rows,bounds);
      const knownPrevious=(raw,original)=>raw===original||raw===prior||raw===primary||
        typeof raw==='string'&&same(localGeometry(JSON.parse(raw),rows,bounds),priorLocal);
      if(key==='manual14'||key==='pack3'){
        // These two-slot owners have a plain previous-good copy, not a journal.
        if(!knownPrevious(journal,priorJournal))return false;
      }else if(readWorldJournalRaw(journal,seed)!==primary||!knownPrevious(backup,priorBackup)){
        // World, Pack 2 and Pack 5 use the same checksummed owner envelope.
        // Validate all current journal bytes; no authority comes from a backup.
        return false;
      }
    }
    return true;
  }catch{return false;}
}
export async function readReviewedUpperOwnerAssets(fetcher=fetch){
  const root=new URL('../../assets/civilization/reviewed-wispglass-upper/',import.meta.url);
  const [pair,source]=await Promise.all(['pair.json','source.json'].map(name=>fetcher(new URL(name,root))));
  if(!pair.ok||!source.ok)return null;
  return {pairBytes:new Uint8Array(await pair.arrayBuffer()),sourceBytes:new Uint8Array(await source.arrayBuffer())};
}
/** Runtime proof transport. Caller must supply the active owner-world predicate, not a detached preview. */
export async function openReviewedSettlementUpperAllowance({pairBytes,sourceBytes,indexedDB,storage,world,location,isCurrent}){
  if(!exactScope(location?.scope)||world?.seed!==seed||world.base?.generationProfile?.generator!==generator||
     typeof isCurrent!=='function'||isCurrent(world)!==true||location.placementSha256!==placementPin||
     location.pavedStageSha256!==pavingPin)return null;
  const archive=await inspectReviewedSettlementUpperArchive(pairBytes,sourceBytes);
  if(!archive||!same(location.roads,archive.road))return null;
  const current=()=>isCurrent(world)===true;
  const {inspectCombinedVillagePlacement}=await import("./service-placement.mjs");
  const {readVillageCohortPlacements}=await import("./placement-stage.mjs");
  const {readVillagePlacementSave}=await import("./placement-save-repair.mjs");
  const stock=await inspectCombinedVillagePlacement({indexedDB,identity:location.scope,isCurrent:current,includePaving:true});
  if(!stock.ok||!stock.paving||stock.revision!==2||stock.placementSha256!==placementPin||stock.pavedStageSha256!==pavingPin||
     !same(readVillageCohortPlacements(stock.receipt.request.evidence,stock.receipt.outcome),[plot]))return null;
  const currentImage=()=>readVillagePlacementSave(storage,seed,{includePack3:true});
  const liveImage=currentImage();
  if(!scopedBanksEquivalent(liveImage,archive.after,archive.bounds)||
     !same(localGeometry(world.save(),'edits',archive.bounds),localGeometry(JSON.parse(liveImage.base[0]),'edits',archive.bounds))||
     !same(localGeometry(world.pack2Snapshot(),'cells',archive.bounds),localGeometry(JSON.parse(liveImage.pack2[0]),'cells',archive.bounds)))return null;
  const mounted=physicalIdentity(world,archive.bounds);
  if(!mounted)return null;
  const exactLive=()=>current()&&scopedBanksEquivalent(currentImage(),archive.after,archive.bounds)&&physicalIdentity(world,archive.bounds)===mounted;
  if(!exactLive())return null;
  const grant=Object.freeze({sectionKey:affected});
  grants.set(grant,exactLive);
  return grant;
}
