import {inspectCombinedVillagePlacement,readCombinedVillagePlacementReceipt} from '../../src/civilization/service-placement.mjs';
import {openVillagePlacementStage,readVillageExtensionPlacements,villagePlacementReceiptReference} from '../../src/civilization/placement-stage.mjs';
import {readOrdinarySettlementIndex} from '../../src/civilization/ordinary-settlement-index.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {settlementStageDigest} from '../../src/civilization/combined-settlement-region.mjs';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/** Explicit observation of an already mounted throwaway profile. Never runs recovery or opens a writer. */
export async function observeInstalledRetainedRoad({indexedDB,storage,identity,reference,pavingDigest,pavingBytes,
  isCurrent,readLiveBlock}={}) {
  if(typeof isCurrent!=='function'||isCurrent(identity)!==true||typeof readLiveBlock!=='function'||
     typeof reference!=='string'||!storage||!indexedDB)return null;
  const still=observed=>isCurrent(identity)===true&&observed.site===identity.site&&
    observed.seed===identity.seed&&observed.generator===identity.generator;
  let parsed;
  try {parsed=JSON.parse(reference);} catch{return null;}
  if(!still(parsed)||parsed.kind!=='extension'||
    reference!==villagePlacementReceiptReference(identity,parsed.digest,'extension',parsed.extension)||
    typeof pavingBytes!=='string'||await settlementStageDigest(pavingBytes)!==pavingDigest||
    !still(identity))return null;
  const retained=openVillagePlacementStage(pavingBytes,identity).stage?.road;
  if(!retained?.length)return null;
  const first=readVillagePlacementSave(storage,identity.seed,{includePack3:true});
  const stock=await inspectCombinedVillagePlacement({indexedDB,identity,isCurrent:still,includePaving:true});
  if(!stock.ok||stock.revision!==3||stock.receipt?.revision!==1||stock.paving?.revision!==2||
    stock.pavedStageSha256!==pavingDigest||!still(identity))return null;
  const ext=await readCombinedVillagePlacementReceipt({indexedDB,reference,isCurrent:still});
  if(!ext?.ok||ext.replayed!==true||ext.receipt?.revision!==3||
    ext.receipt.request?.expectedRevision!==2||!still(identity))return null;
  const plots=readVillageExtensionPlacements(reference,ext.receipt.outcome);
  const hit=readOrdinarySettlementIndex(storage,identity.seed,identity.generator)?.sites.find(x=>x.scope.site===identity.site);
  if(!plots||!same([hit?.placementSha256,hit?.pavedStageSha256],[stock.placementSha256,stock.pavedStageSha256])||
    !same(hit?.roads,retained.map(row=>row.at.join(','))))return null;
  const cells=new Map(JSON.parse(first.pack2[0]).cells.map((r)=>[r.slice(0,3).join(','),r]));
  if(!retained.every(({at,state})=>{const r=cells.get(at.join(','));return r?.[3]===state.id&&same(r[4],state)&&
    readLiveBlock(...at)===state.id;}))return null;
  const owners=Object.fromEntries(await Promise.all(Object.entries(first).map(async ([k,v])=>[k,await settlementStageDigest(JSON.stringify(v))])));
  if(!still(identity)||!same(first,readVillagePlacementSave(storage,identity.seed,{includePack3:true}))||
    !same(hit,readOrdinarySettlementIndex(storage,identity.seed,identity.generator)?.sites.find(x=>x.scope.site===identity.site)))return null;
  return {revision:ext.receipt.revision,replayed:ext.replayed,route:ext.receipt.request.evidence,plots,
    pair:[stock.placementSha256,stock.pavedStageSha256],rev:[1,2],journalRevision:stock.revision,index:[hit.placementSha256,hit.pavedStageSha256],
    roadIndexMatches:true,retained:retained.length,owners};
}
