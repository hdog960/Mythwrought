import {groupSourceOverlayPackets,sourceSectionOverlayPacket} from './source-only-overlay-packets.mjs';
import {terrainGpuChunkBytes} from '../world-height-budget.mjs';
/** Stock admission-gated institution owner prioritization. Never changes stock owner counts,
 * byte budgets, collision residency, saves, or editor/qualification authority. */
import {physicalRegionAt,physicalBodyRegions,runtimeMeshKey} from '../world-height.mjs';
import {createShelterSourceRevision} from '../mobs/source-edit-epoch.mjs';
import {originalInstitutionPlacement} from './original-institution.mjs';
import {resolveManualFivePackAsset} from '../builder-assets/manual-five-pack.mjs';
import {BLOCK} from '../voxel.mjs';
import {UPPER_GPU_OWNERS} from '../world-height-budget.mjs';
import {veilreachOutsideSideFrustum} from '../veilreach/native-volume-frustum.mjs';
import {inspectCombinedVillagePlacement} from './service-placement.mjs';
import {readVillageCohortPlacements} from './placement-stage.mjs';
import {verifyOrdinarySettlementLocation} from './ordinary-settlement-index.mjs';
import {settlementClassForSite} from './settlement-identity.mjs';
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),x=>x.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),issued=new WeakMap(),key=c=>runtimeMeshKey(c.cx,c.cz,c.section);
const policies=Object.freeze([Object.freeze({id:'r4:arcane-academy:desert:small:01',version:'fd77cc595023a6f8b5a1e05dbbffe4cb40bdcc0945adb76b60c5678395ffa57a',contract:'1bd5b1bfac1ad22478ede40775ed1d6bf0899061fbe1e5ff0169dbf74bae711a',biome:'desert',dimensions:[60,19,57],cells:9076,roof:2937,foundations:2439}),Object.freeze({id:'r4:arcane-academy:snow:small:01',version:'26d764f2901172bf07087427c0436f15e2017e8e783c48b3bc1c3661cc1de1fb',contract:'e9515ffa1b869dd247682c06b1a0e74e3d86b83315b9b4143d5a32c77b330bf7',biome:'snow',dimensions:[64,19,63],cells:11074,roof:3516,foundations:3018})]);
const policyFor=plot=>policies.find(p=>p.id===plot?.canonicalId&&p.version===plot?.sourceVersion);
const pin=/^[a-f0-9]{64}$/;
function locationValid(location,world){
 const s=location?.scope;return !!(s&&world&&s.seed===world.seed&&s.generator===world.base?.generationProfile?.generator&&settlementClassForSite(s.site)==='village'&&s.site.startsWith('civ:surface-v1:'+s.seed+':')&&pin.test(location.placementSha256)&&pin.test(location.pavedStageSha256));
}
/** Admission must be present in the actual production catalog, not an unadmitted ledger placeholder. */
export async function compileAdmittedInstitutionStreamSource(catalog,plot,classification){
 const policy=policyFor(plot);if(!policy||plot.turns!==0||!plot.origin?.every(Number.isSafeInteger)||plot.origin.length!==3||classification!=='village')return null;
 const entry=catalog?.get(plot.canonicalId);
 if(!entry||entry.canonicalId!==policy.id||entry.sourceVersion!==policy.version||entry.category!=='arcane-academy'||entry.biome!==policy.biome||entry.size!=='small'||entry.variant!==1||!same(entry.dimensions,policy.dimensions)||!entry.settlements?.includes('village')||!entry.placement||!entry.placement.orientations?.includes(plot.turns)||await hash(entry.placement)!==policy.contract)return null;
 const b=await catalog.loadBlueprint(plot.canonicalId,{settlement:'village',version:policy.version});
 if(!b||await hash(b)!==policy.version||b.id!==policy.id||b.type!=='arcane-academy'||b.biome!==policy.biome||b.size!=='small'||b.variant!==1||!same(b.bounds,policy.dimensions)||!same(b.features?.map(f=>[f.kind,f.dependency,f.active]),[['visitor-bench','pack4:058',false],['work-table','pack4:059',false]])||b.spaces?.length!==6||b.cells.some(c=>c.worker||c.staff||c.operational||c.workingMechanics||c.job))return null;
 const rows=originalInstitutionPlacement(b,policy.version).overlay.staticPlacements;if(rows.length!==policy.cells||rows.filter(c=>c.role==='roof').length!==policy.roof||rows.filter(c=>c.role==='foundation').length!==policy.foundations||new Set(rows.map(c=>c.at.join())).size!==rows.length)return null;
 const owners=new Map(),physical=[];for(const r of rows){const at=r.at.map((n,i)=>n+plot.origin[i]),region=physicalRegionAt(...at);if(!region||region.kind==='depth')return null;let cell;
 if(r.asset==='live:stone'||r.asset==='live:wood')cell={at,id:r.asset==='live:stone'?BLOCK.STONE:BLOCK.WOOD};
 else{if(!/^pack4:(030|058|059)$/.test(r.asset)||!['north','east','south','west'].includes(r.orientation))return null;const shape=resolveManualFivePackAsset(r.asset);if(shape.sourcePack!==4)return null;cell={at,id:shape.numericId,asset:r.asset,orientation:['north','east','south','west'].indexOf(r.orientation)};}
 physical.push(cell);const o=owners.get(region.key)??{key:region.key,cx:region.cx,cz:region.cz,section:region.kind==='upper'?region.section+1:0,occupied:true,bounds:[...at,...at.map(n=>n+1)]};for(let i=0;i<3;i++){o.bounds[i]=Math.min(o.bounds[i],at[i]);o.bounds[i+3]=Math.max(o.bounds[i+3],at[i]+1);}owners.set(region.key,o);
 }return {plot,physical,owners};
}
function exactCells(world,compiled){return compiled.physical.every(c=>{if(!c.asset)return world.get(...c.at)===c.id;const p=world.manual14Layer?.get(c.at);return p?.asset===c.asset&&p.numericId===c.id&&p.orientation===c.orientation;});}
/** Actual stock receipt reader; the caller supplies normal world/lease, never a preview grant or raw source. */
export async function openAdmittedInstitutionStream({indexedDB,world,location,isCurrent,readCatalog}){
 try{if(typeof isCurrent!=='function'||!locationValid(location,world)||!isCurrent(location.scope))return null;const catalog=await readCatalog();if(!catalog||!await verifyOrdinarySettlementLocation(indexedDB,location,isCurrent,()=>catalog))return null;
 const r=await inspectCombinedVillagePlacement({indexedDB,identity:location.scope,isCurrent,includePaving:true});
 if(!r.paving||r.placementSha256!==location.placementSha256||r.pavedStageSha256!==location.pavedStageSha256||!isCurrent(location.scope))return null;
 const plots=readVillageCohortPlacements(r.receipt.request.evidence,r.receipt.outcome),matches=plots.filter(p=>policyFor(p));if(matches.length!==1)return null;
 const revision=createShelterSourceRevision(world),epoch=revision(),compiled=await compileAdmittedInstitutionStreamSource(catalog,matches[0],settlementClassForSite(location.scope.site));if(!compiled||!exactCells(world,compiled)||revision()!==epoch||!isCurrent(location.scope))return null;
 const grant=Object.freeze({});issued.set(grant,{world,location:structuredClone(location),isCurrent,revision,epoch,compiled});return grant;
 }catch{return null;}
}
export function revokeAdmittedInstitutionStream(grant){issued.delete(grant);}
function inside(plot,player){const policy=policyFor(plot);return !!policy&&[player.x,player.feet,player.z].every((v,i)=>Number.isFinite(v)&&v>=plot.origin[i]&&v<plot.origin[i]+policy.dimensions[i]);}
/** Capacity-preserving selection core. Keep every body/critical owner, preserve section quotas,
 * insert only visible exact source owners. Refuse rather than evict an equally important source.
 * Stock selection order and all untouched entries remain unchanged. */
export function selectInstitutionSourceOwners(compiled,stock,player,planes,{criticalKeys=[]}={}){
 if(!compiled||!Array.isArray(stock)||!planes||player.creative||!player.onGround||!inside(compiled.plot,player))return {desired:stock,applied:false,reason:'outside-or-invalid'};
 const body=physicalBodyRegions(player);if(!body)return {desired:stock,applied:false,reason:'body-outside'};
 const by=new Map(stock.map(c=>[key(c),c]));if(by.size!==stock.length)return {desired:stock,applied:false,reason:'duplicate-stock'};
 const pcx=Math.floor(player.x/16),pcz=Math.floor(player.z/16);const protectedKeys=new Set([...body.map(c=>c.key),...criticalKeys,...stock.filter(c=>c.required||c.bodyRequired||c.collisionRequired||c.section===0&&Math.max(Math.abs(c.cx-pcx),Math.abs(c.cz-pcz))<=1).map(key)]);
 if([...protectedKeys].some(k=>!by.has(k)))return {desired:stock,applied:false,reason:'body-or-critical-not-resident'};
 const candidates=[...compiled.owners.values()].filter(c=>!veilreachOutsideSideFrustum(planes,c.bounds));
 // Insert only if the entire visible source for a section fits within stock section quota or unused existing upper capacity.
 // Ground stays at/below original quota; upper may use spare original global upper capacity by replacing unneeded ground. Total count and byte budget remain stock.
 const current=new Map(by),added=[],retired=[],holds=[];
 for(const section of [...new Set(candidates.map(c=>c.section))]){
 const missing=candidates.filter(c=>c.section===section&&!current.has(c.key));if(!missing.length)continue;
 const removable=[...current.entries()].filter(([k,c])=>c.section===section&&!protectedKeys.has(k)&&!compiled.owners.has(k));
 if(removable.length<missing.length&&section>0){const upper=[...current.values()].filter(c=>c.section>0).length;const spare=Math.min(UPPER_GPU_OWNERS-upper,missing.length-removable.length);const ground=[...current.entries()].filter(([k,c])=>c.section===0&&!protectedKeys.has(k)&&!compiled.owners.has(k));if(spare>0)removable.push(...ground.slice(0,spare));} if(removable.length<missing.length){holds.push({section,missing:missing.map(c=>c.key),available:removable.length});continue;}
 // Remove offscreen first, then farthest stock owner. No source, body or critical eviction.
 const distance=c=>Math.hypot(c.cx*16+8-player.x,c.cz*16+8-player.z);
 const ownerBounds=c=>[c.cx*16,-256,c.cz*16,c.cx*16+16,512,c.cz*16+16];
 removable.sort((a,b)=>Number(veilreachOutsideSideFrustum(planes,ownerBounds(b[1])))-Number(veilreachOutsideSideFrustum(planes,ownerBounds(a[1])))||distance(b[1])-distance(a[1]));
 for(let i=0;i<missing.length;i++){const [old]=removable[i],fresh=missing[i];current.delete(old);current.set(fresh.key,{cx:fresh.cx,cz:fresh.cz,section:fresh.section,occupied:true});retired.push(old);added.push(fresh.key);}
 }
 return {desired:[...current.values()],applied:added.length>0,added,retired,holds,protectedKeys:[...protectedKeys],visibleSourceKeys:candidates.map(c=>c.key)};
}
export function prioritizeAdmittedInstitutionStream(grant,stock,player,planes,world,options){
 const p=issued.get(grant);try{if(!p||p.world!==world||p.revision()!==p.epoch||!locationValid(p.location,world)||!p.isCurrent(p.location.scope)){issued.delete(grant);return {desired:stock,applied:false,reason:'lease-or-revision-revoked'};}return selectInstitutionSourceOwners(p.compiled,stock,player,planes,options);}catch{return{desired:stock,applied:false,reason:'stock-fallback'};}
}

/** All overlays derive from a real issued, current admitted source grant.
 * Stock requested/resident ownership is never altered here. No arbitrary packet input. */
export function admittedGroundOverlayContext(grant,world,player,{wanted,chunks,extras,pending,disabled=false}){
 const p=issued.get(grant);
 const current=()=>{try{return !!(!disabled&&p&&issued.get(grant)===p&&p.world===world&&p.revision()===p.epoch&&locationValid(p.location,world)&&p.isCurrent(p.location.scope)&&player.onGround&&!player.creative&&inside(p.compiled.plot,player));}catch{return false;}};
 if(!current()||wanted.size>25||chunks.size>25||extras.size||pending.size)return null;
 const sourceOwnerKeys=new Set(p.compiled.owners.keys());
 const ctx={grant,isCurrent:current,chunks,wanted,sourceOwnerKeys};
 return {ctx,materialize(){
  if(!current())return {reason:'stale-lease'};
  const missing=[...p.compiled.owners.values()].filter(c=>!wanted.has(c.key)&&!chunks.has(c.key));
  const missingUpper=missing.filter(c=>c.section!==0).map(c=>c.key);
  const packets=[];
  for(const c of missing){const packet=sourceSectionOverlayPacket(world,p.compiled,c.key);if(!packet)return{reason:'source-packet-refused',missingUpper};packets.push(packet);}
  if(!packets.length)return{reason:'no-missing-source',missingUpper};
  const measuredResident=[...chunks].filter(([k])=>wanted.has(k)).map(([key,c])=>({key,section:c.section,bytes:terrainGpuChunkBytes(c)}));
  const measuredPackets=packets.map(({ownerKey,section,bytes,sourceCellCount})=>({ownerKey,section,bytes,sourceCellCount}));
  const capacityWitness={measuredResident,measuredPackets,groundHostCap:1536*1024,upperHostCap:864*1024,upperAggregateCap:8*864*1024};
  const plan=groupSourceOverlayPackets({compiled:p.compiled,packets,desired:[...wanted].map(k=>{const c=chunks.get(k);if(!c)throw Error('missing-stock-resident');return{cx:c.x,cz:c.z,section:c.section};}),measuredResident,alreadyDrawn:[...chunks.keys(),...extras.keys()]});
  return plan?{plan,missingUpper,capacityWitness:{...capacityWitness,groups:plan.groups.map(({key,section,baseBytes,bytes,cap,packets})=>({key,section,baseBytes,bytes,cap,owners:packets.map(x=>x.ownerKey)}))}}:{reason:'stock-host-byte-budget',missingUpper,capacityWitness};
 }};
}
