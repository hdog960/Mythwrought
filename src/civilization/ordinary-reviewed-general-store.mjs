import {pairedReviewedStoreStreet} from './paired-reviewed-store-street.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
import {collides} from '../voxel.mjs';
import {WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator} from '../environment-ground.mjs';
import {settlementClassForSite} from './settlement-identity.mjs';
import {settlementRegionContains} from './site-discovery.mjs';
import {readVillageCohortPlacements,villagePlacementReceiptReference} from './placement-stage.mjs';
import {verifyPavedVillageConnections,hasWalkableSettlementEntrance} from './village-connection.mjs';
import {VILLAGE_ROAD_PAVING_ID} from './village-road.mjs';
import {openVillageWorkplaces} from './desert-village-workplaces.mjs';
import {deliveryStockForPolicy} from '../age-of-discovery/commerce-settlement.mjs';
import {redwashTerms} from './redwash-stock-commerce.mjs';
import {openWorkdaySettlementCommerce} from './stock-settlement-commerce.mjs';
import {generalStoreSources,prepareReviewedGeneralStore,reviewedShopCategory,reviewedShopSize} from './original-general-store.mjs';
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),n=>n.toString(16).padStart(2,'0')).join('');
const validPin=v=>/^[a-f0-9]{64}$/.test(v??'');
export const reviewedGeneralStoreSourceForPlot=plot=>generalStoreSources.find(s=>s.canonicalId===plot?.canonicalId&&s.sourceVersion===plot.sourceVersion&&plot.turns===0);
const candidateSource=reviewedGeneralStoreSourceForPlot;
/** Stock bidirectional physics, exact north entrance and live paved receiver. */
export function reviewedGeneralStoreStreet(world,scope,plot,roads){
 const source=candidateSource(plot);if(!source)return false;
 return source.paired?pairedReviewedStoreStreet(world,scope,plot,roads,source):northThresholdStreet(world,scope,plot,roads,source.entrance??[6,2,0]);
}
/** The same live check for any exact original at turn zero whose one north threshold its registry row declares. */
export const northThresholdStreet=(world,scope,plot,roads,threshold)=>thresholdStreet(world,scope,plot,roads,threshold,'north');
/** That check for a north door or a south gate. The street may only lie outside the threshold's own side. */
export function thresholdStreet(world,scope,plot,roads,threshold,facing){
 const out={north:-1,south:1}[facing];if(!out)return false;
 if(!Array.isArray(roads)||!roads.length||roads.length>4096)return false;
 const [seed,rx,rz]=scope.site.split(':').slice(2).map(Number),inside=(x,z)=>settlementRegionContains(rx,rz,x,z);
 if(seed!==scope.seed)return false;
 const [sx,sy,sz]=plot.origin.map((n,i)=>n+threshold[i]),start=[sx,sy,sz];if(!inside(sx,sz))return false;
 const pavers=new Map(),key=p=>p.join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 for(const row of roads){if(typeof row!=='string'||!/^[-]?\d+,[-]?\d+,[-]?\d+$/.test(row))return false;
  const [x,y,z]=row.split(',').map(Number);if(![x,y,z].every(Number.isSafeInteger)||!inside(x,z))return false;
  if(Math.abs(x-sx)+Math.abs(z-sz)<=10&&world.get(x,y,z)===VILLAGE_ROAD_PAVING_ID&&world.getPack2State?.(x,y,z)?.id===VILLAGE_ROAD_PAVING_ID)pavers.set(x+','+z,[x,y+1,z]);}
 // Source receipt binds the north threshold; use the stock mounted entrance
 // walker (real slab top and lateral leaf clearance) rather than a guessed
 // integer-height centered doorway. Every exterior course remains two-way.
 const entrance={at:start,facing},walk=approach=>hasWalkableSettlementEntrance(world,{plan:{entrances:[entrance]},approaches:[approach]},entrance);
 const queue=[],seen=new Set();
 for(const h of [sy,sy-1,sy+1]){const pt=[sx,h,sz+out];if(walk([pt])){queue.push([pt]);seen.add(key(pt));}}
 for(const path of queue){const [x,y,z]=path.at(-1),paver=pavers.get(x+','+z);
  if(paver&&paver[1]===y)for(const [dx,dz] of dirs){const n=pavers.get((x+dx)+','+(z+dz));if(n&&walk(path.concat([n])))return true;}
  if(path.length>=12)continue;
  for(const [dx,dz] of dirs)for(const h of [y,y+1,y-1]){const nx=x+dx,nz=z+dz,n=[nx,h,nz];
   if(seen.has(key(n))||(nz-sz)*out<=0||Math.abs(nx-sx)+Math.abs(nz-sz)>10||!inside(nx,nz))continue;
   if(!pavers.has(nx+','+nz)&&(collides(world,nx+.5,h,nz+.5)||!collides(world,nx+.5,h-.002,nz+.5)))continue;
   if(!verifyPavedVillageConnections(world,[[path.at(-1),n]]).ok)continue;seen.add(key(n));queue.push(path.concat([n]));}
 }
 return false;
}
/** Plots of one current ordinary Village whose exact placement and road receipts are both committed, or null. */
export function readCommittedVillagePlots(world,receipts,isCurrent,classification='village'){
 const {scope,placement,paving,placementSha256:placed,pavedStageSha256:paved}=receipts??{};
 if(!isCurrent()||scope?.generator!==generator||scope.seed!==world?.seed||world.base?.generationProfile?.generator!==generator||!['village','town'].includes(classification)||settlementClassForSite(scope.site)!==classification||!validPin(placed)||!validPin(paved)||placed===paved)return null;
 const ref=villagePlacementReceiptReference(scope,placed,'placement'),road=villagePlacementReceiptReference(scope,paved,'road');
 if(placement?.revision!==1||placement.claim!==scope.site||placement.request?.source!=='civ:placement'||placement.request.evidence!==ref||
    paving?.revision!==2||paving.claim!==scope.site+':road'||paving.request?.source!=='civ:road'||paving.request.expectedRevision!==1||paving.request.evidence!==road||paving.outcome!==road)return null;
 return readVillageCohortPlacements(ref,placement.outcome);
}
export async function readReviewedGeneralStore(world,receipts,roads,catalog,isCurrent){
 const {scope}=receipts??{},classification=settlementClassForSite(scope?.site);
 const plots=readCommittedVillagePlots(world,receipts,isCurrent,classification),matches=plots?.filter(candidateSource)??[];if(matches.length!==1)return null;
 const plot=matches[0],source=candidateSource(plot),entry=catalog?.get(plot.canonicalId);
 if(!plots.every(p=>p.canonicalId.split(':')[2]===source.biome)||entry?.canonicalId!==source.canonicalId||entry.sourceVersion!==source.sourceVersion||
    entry.category!==reviewedShopCategory(source)||entry.biome!==source.biome||entry.size!==reviewedShopSize(source)||classification!==(source.settlement??'village')||!entry.settlements?.includes(classification)||await hash(entry.placement)!==source.placementSha256||!isCurrent())return null;
 const blueprint=await catalog.loadBlueprint(plot.canonicalId,{settlement:classification,version:plot.sourceVersion}),proof=await prepareReviewedGeneralStore(blueprint,plot.sourceVersion);
 if(!proof||!isCurrent()||!reviewedGeneralStoreStreet(world,scope,plot,roads))return null;
 return {source,plot,role:proof.role};
}
export async function openReviewedGeneralStore(ports,receipts,{roads,catalog}){
 const world=ports.getWorld(),current=()=>ports.isCurrent()&&ports.getWorld()===world;
 const intake=await readReviewedGeneralStore(world,receipts,roads,catalog,current);if(!intake)return null;
 const {source,role,plot}=intake,revision=createMobSourceRevision(world);let checked=revision(),street=true;
 const isCurrent=()=>{if(!current())return false;const before=revision();if(before!==checked){street=reviewedGeneralStoreStreet(world,receipts.scope,plot,roads);checked=before;}return street&&revision()===checked;};
 const [worker]=await openVillageWorkplaces({...ports,isCurrent},receipts,{biome:source.biome,contracts:[role]});
 if(!worker||!isCurrent())return null;
 const delivery=deliveryStockForPolicy(source.stockPolicyRevision);
 if(delivery?.canonicalId!==source.canonicalId||delivery.itemId!==source.itemId||delivery.capacity!==8||(delivery.dailyTopUp===true)!==(source.dailyTopUp??!source.finiteDelivery))return null;
 const venue=await openWorkdaySettlementCommerce({...ports,isCurrent},receipts,worker,{label:source.building,terms:{...redwashTerms,itemId:delivery.itemId,merchantId:source.canonicalId,
   placementVersion:source.sourceVersion,catalogRevision:'civ:'+source.key+':wares-v1',valuationRevision:'adventure:ad5:'+source.key+'-v1',
   stockPolicyRevision:source.stockPolicyRevision,stockCapacity:8,stock:0}});
 return venue?{...worker,venue}:null;
}
