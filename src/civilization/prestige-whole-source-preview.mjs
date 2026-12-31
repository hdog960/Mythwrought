/** Private explicit whole-source qualification preview. Normal Alpha never gains a
 * grant: exact active isolated qualification, signed installed stages and compiled
 * stock source plus actual physical inventory are mandatory. */
import {physicalRegionAt,physicalBodyRegions,runtimeMeshKey} from '../world-height.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
import {resolveHearthCell} from './hearth-materializer.mjs';
import {resolveAuthoredPack3Asset} from '../builder-assets/pack3.mjs';
import {bankSource,prepareBankDoors,readBankFixtures,bankFixtureVariant} from './bank-source.mjs';
import {bankStructuralChoices} from './bank-lantern-support.mjs';
import {orientedTradeShape,tradeNativeMaterialOverrides,approvedSolidTradeWallCells} from './trade-materializer.mjs';
import {generalStoreSources,prepareReviewedGeneralStore,reviewedShopMountRule,reviewedShopPhysicalLocalCells,reviewedShopCategory,reviewedShopSize} from './original-general-store.mjs';
import {originalModuleStaticPlacements} from './settlement-materializer.mjs';
import {smallBarracksSource} from './small-barracks-sources.mjs';
import {inspectPlacedBarracksGuard} from './original-barracks-guard.mjs';
import {BLOCK} from '../voxel.mjs';
import{institutionPreviewPolicy,institutionPreviewCells,physicalInstitutionCell,institutionSupportOwners}from'./prestige-institution-preview-support.mjs';
const settlementStageDigest=async record=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(record))),x=>x.toString(16).padStart(2,'0')).join('');
const issued=new WeakMap(),digest=/^[a-f0-9]{64}$/,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const MAX_OWNERS=64,MAX_UPPER=24,MAX_RESIDENT_BYTES=64*1024*1024;
const denied=reason=>{throw Error('Whole source preview refused: '+reason);};
const exact=(a,b,why)=>{if(!same(a,b))denied(why);};
const keyFor=c=>runtimeMeshKey(c.cx,c.cz,c.section);
const validHealth=h=>Number.isFinite(h)&&h===100;
function active(q,scope){return q?.active===true&&q.naturalBirthAllowed===false&&q.site===scope.site&&q.seed===scope.seed&&q.generator===scope.generator&&digest.test(q.placementSha256)&&digest.test(q.pavedStageSha256);}
export function physicalCell(world,c,at){
 // Stock stable support columns and full roof tile use certified rotation-free authored identity.
 // Do not generalize 'none' to any other asset or accept a numeric block without its saved owner.
 if(c.asset==='pack2:013'&&c.orientation==='none'){
  const shape=resolveHearthCell(c),state=world.getPack2State?.(...at);
  return shape.sourcePack===2&&shape.numericId===59&&world.get(...at)===shape.numericId&&state?.id===shape.numericId&&state.rotation===0;
 }
 if(c.asset==='pack3:025'&&c.orientation==='none'){
  const shape=resolveAuthoredPack3Asset(c.asset,'north'),state=world.pack3Runtime?.get(at);
  return shape.blockId===111&&shape.yaw===0&&state?.asset===c.asset&&state.id===shape.blockId&&state.yaw===shape.yaw;
 }
 if(c.asset==='live:stone'||c.asset==='live:wood')return world.get(...at)===(c.asset==='live:stone'?3:4);
 const orientation=['north','east','south','west'].indexOf(c.orientation);
 if(orientation<0)return false;
 if(/^pack3:\d{3}$/.test(c.asset)){const v=world.pack3Runtime?.get(at);return v?.asset===c.asset&&v.yaw===orientation;}
 if(/^pack4:\d{3}$/.test(c.asset)){const v=world.manual14Layer?.get(at);return v?.asset===c.asset&&v.orientation===orientation;}
 return false; // Fail closed until another stock asset family has an exact mapping.
}
// Read-only exact registered bank receiving path. Stock source fixture resolution is
// reused rather than guessing material numbers. Unsupported cells refuse, never
// disappear from the preview inventory. The same authored voxel coordinates are retained.
async function bankPreviewCells(blueprint,plot,entry){
 const bank=bankSource(plot);if(!bank||blueprint?.category!=='bank'||plot.turns!==0||!Array.isArray(blueprint.voxels)||!blueprint.voxels.length||await settlementStageDigest(JSON.stringify(entry.placement))!==bank.placementSha256||!await prepareBankDoors(blueprint,plot))denied('compiled-bank-source');
 const structural=bankStructuralChoices(blueprint,plot);if(!structural)denied('compiled-bank-fixtures');
 const choices=[...readBankFixtures(blueprint,plot),...structural],fixtures=new Map(choices.map(c=>[c.at.join(','),c]));if(fixtures.size!==choices.length)denied('compiled-bank-fixtures');
 const overrides=tradeNativeMaterialOverrides(blueprint);
 return blueprint.voxels.map(v=>{
  const at=[v.x,v.y,v.z],key=at.join(','),fix=fixtures.get(key),native=overrides.get(key),material=v.material;
  if(!at.every(Number.isSafeInteger)||typeof material!=='string')denied('source-coordinate');
  if(native)return {at,bankNative:native};
  const variant=fix?.variant??bankFixtureVariant(bank,v);
  if(material.startsWith('pack5:')&&!variant)denied('compiled-bank-fixtures');
  const shape=orientedTradeShape(material,fix?.orientation??v.orientation??0,plot.turns,variant);
  if(![1,2,3,4,5].includes(shape.sourcePack))denied('unsupported-bank-material');
  return {at,asset:material,bankShape:shape};
 });
}
function physicalBankCell(world,c,at){
 if(c.bankNative)return world.get(...at)===c.bankNative;
 const shape=c.bankShape;if(!shape)return false;
 if(shape.sourcePack===1||shape.sourcePack===4){const v=world.manual14Layer?.get(at);return v?.asset===c.asset&&v.numericId===shape.numericId&&v.orientation===shape.orientation&&(v.variant??null)===(shape.variant??null);}
 if(shape.sourcePack===2)return world.get(...at)===shape.numericId&&world.getPack2State(...at)?.rotation===shape.orientation;
 if(shape.sourcePack===3){const v=world.pack3Runtime?.get(at);return v?.asset===c.asset&&v.id===shape.numericId&&v.yaw===shape.orientation;}
 if(shape.sourcePack===5){const v=world.pack5Layer?.cell(at);return v?.symbolicId===c.asset&&v.rotation===shape.orientation&&v.variant===shape.variant&&same(v.anchor,at);}
 return false;
}
// Exact registered shop source whose native mapping is one source voxel per cell.
// Movements, multi-cell ownership and other authored corrections remain refused
// until their physical owner mapping has an independent typed receiver.
// Authenticated legacy suspended lights can move only under the exact stock creator-approved floor rule.
// This helper consumes the compiler's own proof, never a caller-supplied movement list at preview ingress.
export function approvedPreviewFloorMoves(blueprint,source,proof){
 if(!proof||!Array.isArray(proof.moves))denied('compiled-shop-fixtures');
 if(!proof.moves.length)return new Map();
 const declared=source.lanternMoves??[],voxels=blueprint.voxels,key=at=>at.join(','),byCell=new Map(voxels.map(v=>[key([v.x,v.y,v.z]),v]));
 if(source.floorSymbol!=='pack2:013'||!Array.isArray(declared)||new Set(declared.map(key)).size!==declared.length||proof.moves.length>declared.length||byCell.size!==voxels.length)denied('compiled-shop-fixtures');
 const moves=new Map(),dest=new Set(),valid=at=>Array.isArray(at)&&at.length===3&&at.every(Number.isSafeInteger);
 for(const m of proof.moves){if(!valid(m.from)||!valid(m.to)||m.asset!=='pack4:035'||m.reason!=='creator-approved-move-to-authored-solid-floor'||!declared.some(at=>same(at,m.from)))denied('compiled-shop-fixtures');
 const old=byCell.get(key(m.from)),under=byCell.get(key([m.to[0],m.to[1]-1,m.to[2]]));
 if(old?.material!==m.asset||old.kind!=='decor'||m.to[1]!==2||byCell.has(key(m.to))||under?.material!=='pack2:013'||under.kind!=='floor'||moves.has(key(m.from))||dest.has(key(m.to)))denied('compiled-shop-fixtures');
 moves.set(key(m.from),m.to);dest.add(key(m.to));}
 return moves;
}

export async function shopPreviewCells(blueprint,plot,entry,classification){
 const source=generalStoreSources.find(s=>s.canonicalId===plot.canonicalId&&s.sourceVersion===plot.sourceVersion);
 if(!source||plot.turns!==0||entry.category!==reviewedShopCategory(source)||entry.biome!==source.biome||entry.size!==reviewedShopSize(source)||classification!==(source.settlement??'village')||await settlementStageDigest(JSON.stringify(entry.placement))!==source.placementSha256||blueprint?.id!==plot.canonicalId||await settlementStageDigest(JSON.stringify(blueprint))!==(source.payloadSha256??plot.sourceVersion))denied('compiled-shop-source');
 const proof=await prepareReviewedGeneralStore(blueprint,plot.sourceVersion);
 if(!proof||proof.skip.length||proof.supports.length||proof.structuralFloor?.length||!Array.isArray(blueprint.voxels)||!blueprint.voxels.length)denied('compiled-shop-fixtures');
 const floorMoves=approvedPreviewFloorMoves(blueprint,source,proof);
 const choices=new Map(proof.choices.map(f=>[f.at.join(','),f]));if(choices.size!==proof.choices.length)denied('compiled-shop-fixtures');
 const overrides=tradeNativeMaterialOverrides(blueprint),walls=approvedSolidTradeWallCells(blueprint,plot.sourceVersion);
 const mounted=reviewedShopPhysicalLocalCells(blueprint,plot.sourceVersion).map(at=>floorMoves.get(at.join(','))??at);if(new Set(mounted.map(at=>at.join(','))).size!==mounted.length)denied('compiled-shop-fixtures');
 return blueprint.voxels.map((v,i)=>{
  const at=mounted[i],key=[v.x,v.y,v.z].join(','),fix=choices.get(key),native=overrides.get(key),material=walls.has(key)?'pack2:013':v.material;
  if(!at.every(Number.isSafeInteger)||typeof material!=='string')denied('source-coordinate');
  if(native)return {at,bankNative:native,...(floorMoves.has(key)?{movedFrom:[v.x,v.y,v.z]}:{})};
  const variant=proof.numericCrate&&key===proof.numericCrate.at.join(',')?null:fix?.variant??v.physicalVariant;
  if(material.startsWith('pack5:')&&!variant)denied('compiled-shop-fixtures');
  const shape=orientedTradeShape(material,fix?.orientation??v.orientation??0,plot.turns,variant);
  if(![1,2,3,4,5].includes(shape.sourcePack))denied('unsupported-shop-material');
  if(proof.numericCrate&&key===proof.numericCrate.at.join(',')&&shape.numericId!==proof.numericCrate.numericId)denied('compiled-shop-crate');
  return {at,asset:material,bankShape:shape,...(floorMoves.has(key)?{movedFrom:[v.x,v.y,v.z]}:{})};
 });
}
// Exact registered Suncut role only; no source changes or generic module activation.
const suncut={id:'r3:barracks:desert:small:2',version:'d515a3b8ec4b493cfca6a988516b2877a8de1ed319fae6c73f26b7854ccc6e68',contract:'0858596a4b977def059f931a73aa07543558bc09da8ac1436536603ec1a9cb30',dimensions:[42,20,37]};
export async function suncutPreviewCells(blueprint,plot,entry,classification){
 if(plot?.canonicalId!==suncut.id||plot.sourceVersion!==suncut.version||plot.turns!==0||entry?.canonicalId!==suncut.id||entry.sourceVersion!==suncut.version||entry.category!=='barracks'||entry.biome!=='desert'||entry.size!=='small'||entry.variant!==2||classification!=='village'||!same(entry.settlements,['village'])||!same(entry.dimensions,suncut.dimensions)||blueprint?.id!==suncut.id||blueprint.type!=='barracks'||blueprint.biome!=='desert'||blueprint.size!=='small'||blueprint.variant!==2||!same([blueprint.envelope.width,blueprint.envelope.height,blueprint.envelope.depth],suncut.dimensions)||!smallBarracksSource(plot.canonicalId,plot.sourceVersion,entry.biome)||await settlementStageDigest(JSON.stringify(entry.placement))!==suncut.contract||await settlementStageDigest(JSON.stringify(blueprint))!==suncut.version)denied('compiled-suncut-source');
 const rows=originalModuleStaticPlacements(blueprint,plot.sourceVersion);if(rows.length!==7998||new Set(rows.map(c=>c.at.join())).size!==7998)denied('suncut-source-count');
 return rows.map(c=>{if(c.asset==='builtin:stone')return {at:c.at,bankNative:BLOCK.STONE};const shape=resolveHearthCell(c);if(![1,2,3,4,5].includes(shape.sourcePack)||shape.sourcePack===5&&!(c.asset==='pack5:080'&&shape.variant==='hearth-running-bond'))denied('unsupported-suncut-material');return {at:c.at,asset:c.asset,bankShape:shape};});
}
/** Keep the four existing refusal predicates and their evaluation order. Report only the exact failed predicate. */
export function wholeSourcePreviewScopeFault({scope,qualification,readQualification,readHealth,readFaults}){if(!active(readQualification(),scope))return 'inactive-qualification';if(!same(readQualification(),qualification))return 'qualification-changed';if(!validHealth(readHealth()))return 'health-not-100';if(readFaults().length)return 'renderer-fault';return null;}
export async function openWholeSourcePreview({request,world,catalog,qualification,readQualification,readHealth,readFaults}){
 if(!request||request.visualOnly!==true||request.optIn!==true||!active(qualification,request.scope)||!validHealth(readHealth())||readFaults().length)denied('scope-health-opt-in');
 const {scope,plot,placement,paving,seat,limits,pairBytes,manifestSha256}=request;
 if(typeof pairBytes!=='string'||!digest.test(manifestSha256))denied('exact-pair-manifest');const pair=JSON.parse(pairBytes);exact([pair.placement,pair.paving],[placement,paving],'pair-bytes');const pairSha256=await settlementStageDigest(pairBytes);
 if(plot.turns!==0||!Array.isArray(seat)||seat.length!==3||!seat.every(Number.isSafeInteger)||typeof placement!=='string'||typeof paving!=='string')denied('unsupported-source-pose');
 if(!limits||!Number.isSafeInteger(limits.totalOwners)||limits.totalOwners<25||limits.totalOwners>MAX_OWNERS||!Number.isSafeInteger(limits.upperOwners)||limits.upperOwners<8||limits.upperOwners>MAX_UPPER||!Number.isSafeInteger(limits.residentBytes)||limits.residentBytes<1024*1024||limits.residentBytes>MAX_RESIDENT_BYTES)denied('budget-limits');
 exact(await settlementStageDigest(placement),qualification.placementSha256,'placement-pin');exact(await settlementStageDigest(paving),qualification.pavedStageSha256,'paving-pin');
 const {openVillagePlacementStage,consecutiveVillageRoadStages}=await import('./placement-stage.mjs');
 if(!consecutiveVillageRoadStages(placement,paving,scope))denied('signed-stage-link');
 const P=openVillagePlacementStage(placement,scope).stage,R=openVillagePlacementStage(paving,scope).stage;
 if(P.plots.filter(p=>same(p,plot)).length!==1||R.plots.filter(p=>same(p,plot)).length!==1)denied('exact-plot');
 const entry=catalog.get(plot.canonicalId);if(entry?.canonicalId!==plot.canonicalId||entry.sourceVersion!==plot.sourceVersion||!entry.settlements?.includes(request.classification))denied('compiled-catalog-source');
 const blueprint=await catalog.loadBlueprint(plot.canonicalId,{settlement:request.classification,version:plot.sourceVersion});
 const shop=generalStoreSources.find(s=>s.canonicalId===plot.canonicalId&&s.sourceVersion===plot.sourceVersion); if(blueprint?.id!==plot.canonicalId||await settlementStageDigest(JSON.stringify(blueprint))!==(shop?.payloadSha256??plot.sourceVersion))denied('compiled-payload');
 const bankVoxels=Array.isArray(blueprint.voxels)&&blueprint.category==='bank';
 const moduleBarracks=plot.canonicalId===suncut.id;const institution=institutionPreviewPolicy(plot);const sourceCells=bankVoxels?await bankPreviewCells(blueprint,plot,entry):shop?await shopPreviewCells(blueprint,plot,entry,request.classification):moduleBarracks?await suncutPreviewCells(blueprint,plot,entry,request.classification):institution?await institutionPreviewCells(blueprint,plot,entry,request.classification):blueprint.placements; if(moduleBarracks&&inspectPlacedBarracksGuard(world,blueprint,plot)?.course?.length!==45)denied('actual-suncut-guard-route');
 if(!Array.isArray(sourceCells)||!sourceCells.length)denied('compiled-payload');
 const approvedMount=shop&&reviewedShopMountRule(blueprint,plot.sourceVersion);if(approvedMount){const old=approvedMount.old.map((n,i)=>n+plot.origin[i]);if(world.get(...old)!==0||world.manual14Layer?.get(old)||world.pack3Runtime?.get(old)||world.pack5Layer?.cell(old))denied('actual-source-inventory');}
 const scopeFault=wholeSourcePreviewScopeFault({scope,qualification,readQualification,readHealth,readFaults});if(scopeFault)denied('stale-scope:'+scopeFault);
 const rows=[],owners=new Map(),cells=new Set();for(const c of sourceCells){if(!Array.isArray(c.at)||c.at.length!==3||!c.at.every(Number.isSafeInteger))denied('source-coordinate');const at=c.at.map((n,i)=>n+plot.origin[i]),id=at.join();if(c.movedFrom){const old=c.movedFrom.map((n,i)=>n+plot.origin[i]);if(world.get(...old)!==0||world.manual14Layer?.get(old)||world.pack3Runtime?.get(old)||world.pack5Layer?.cell(old))denied('actual-source-inventory');}if(cells.has(id)||!((bankVoxels||shop||moduleBarracks)?physicalBankCell(world,c,at):institution?physicalInstitutionCell(world,c,at):physicalCell(world,c,at)))denied('actual-source-inventory');cells.add(id);rows.push(institution?{at,role:c.role}:{at});const region=physicalRegionAt(...at);if(!region||region.kind==='depth')denied('unsupported-source-section');owners.set(region.key,{cx:region.cx,cz:region.cz,section:region.kind==='upper'?region.section+1:0,occupied:true});}
 const support=institution?institutionSupportOwners(world,plot,institution,rows):new Map();if(owners.size+support.size>limits.totalOwners||[...owners.values()].filter(c=>c.section>0).length>limits.upperOwners)denied('source-owner-budget');
 const revision=createMobSourceRevision(world),sourceRevision=revision();const grant=Object.freeze({});issued.set(grant,{revision,sourceRevision,world,scope,plot,pairSha256,manifestSha256,seat:[...seat],qualification,readQualification,readHealth,readFaults,owners,support,limits:{...limits},rows,allowed:null,revoked:false});return grant;
}
function current(grant){const p=issued.get(grant);if(!p||p.revoked||p.revision()!==p.sourceRevision||!active(p.readQualification(),p.scope)||!same(p.qualification,p.readQualification())||!validHealth(p.readHealth())||p.readFaults().length)denied('stale-or-unhealthy');return p;}
export function revokeWholeSourcePreview(grant){const p=issued.get(grant);if(p)p.revoked=true;}
export function previewSelection(grant,stock,player,world){
 const p=current(grant);if(p.world!==world||!player.onGround||Math.abs(player.x-p.seat[0]-.5)>.15||Math.abs(player.z-p.seat[2]-.5)>.15||Math.abs(player.feet-p.seat[1])>.06)denied('exact-grounded-seat');
 const desired=new Map(stock.map(c=>[keyFor(c),c]));
 for(const [id,c]of p.owners)if(!desired.has(id))desired.set(id,c);for(const [id,c]of p.support)if(!desired.has(id))desired.set(id,c);
 const body=physicalBodyRegions(player);if(!body)denied('body-outside-world');for(const c of body)if(!desired.has(c.key))desired.set(c.key,{cx:c.cx,cz:c.cz,section:c.kind==='upper'?c.section+1:c.section,required:true,occupied:true});
 if(desired.size>p.limits.totalOwners||[...desired.values()].filter(c=>c.section>0).length>p.limits.upperOwners)denied('selection-budget');
 p.allowed=new Set(desired.keys());return [...desired.values()];
}
export function previewUpperLimit(grant,capacity,keys){const p=current(grant);if(!p.allowed||!Number.isSafeInteger(capacity)||capacity>p.limits.upperOwners||keys.some(k=>!p.allowed.has(k)))denied('upper-owner-scope');return p.limits.upperOwners;}
export function previewResidentBudget(grant,rows,{stagedBytes=0}={}){const p=current(grant);if(!p.allowed||rows.some(x=>!p.allowed.has(x.key)||!Number.isSafeInteger(x.bytes)||x.bytes<0)||new Set(rows.map(x=>x.key)).size!==rows.length)denied('actual-resident-inventory');
 if(!Number.isSafeInteger(stagedBytes)||stagedBytes<0)denied('invalid-staging-bytes');const bytes=rows.reduce((a,b)=>a+b.bytes,0);if(rows.length>p.limits.totalOwners||rows.filter(x=>x.key.startsWith('sky:')).length>p.limits.upperOwners||bytes+stagedBytes>p.limits.residentBytes)denied('resident-byte-budget');const residentKeys=new Set(rows.map(x=>x.key)),mandatoryComplete=!p.support.size||[...p.owners.keys(),...p.support.keys()].every(x=>residentKeys.has(x));return {measured:stagedBytes===0&&mandatoryComplete,stagedBytes,peakBytes:bytes+stagedBytes,budgetVerified:true,residentBytes:bytes,residentByteLimit:p.limits.residentBytes,scope:p.scope,pairSha256:p.pairSha256,manifestSha256:p.manifestSha256,sourceVersion:p.plot.sourceVersion,sourceOwners:[...p.owners.keys()].sort(),...(p.support.size&&{supportOwners:[...p.support.keys()].sort()}),residentOwners:rows.length};
}
export function previewSourceStatus(grant,player,world){const p=current(grant);if(player&&(world!==p.world||!player.onGround||Math.abs(player.x-p.seat[0]-.5)>.15||Math.abs(player.z-p.seat[2]-.5)>.15||Math.abs(player.feet-p.seat[1])>.06))denied('observer-seat-changed');return {scope:p.scope,plot:p.plot,pairSha256:p.pairSha256,manifestSha256:p.manifestSha256,sourceOwners:[...p.owners.keys()].sort(),...(p.support.size&&{supportOwners:[...p.support.keys()].sort()}),limits:{...p.limits},allowed:p.allowed?[...p.allowed].sort():[]};}
