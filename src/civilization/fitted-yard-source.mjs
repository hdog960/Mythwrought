import {exactSnowTemple} from './scout-snow-temple-q1876-pins.mjs';
import {mossboundPin} from './mossbound-pin.mjs';
import {goldenleafPin} from './goldenleaf-pin.mjs';
import {scoutMountainSnowBookshopProfiles} from './scout-mountainsnow-bookshop-q1832-pins.mjs';
import {exactAcademyProfile} from './scout1-academy-private-pins.mjs';
import {hall} from './scout2-hall.mjs';
import {snow} from './scout2-snow.mjs';
import {scoutTradeRows} from './scout4-trade-rows.mjs';
import {biome130Block} from '../biome130-registry.mjs';
import {UPPER_MIN_Y} from '../world-height.mjs';
import {fittedBearingRuntime as fit} from './fitted-bearing-runtime.mjs';
import {resolveManualFivePackAsset} from '../builder-assets/manual-five-pack.mjs';
const supportedPose=(p,s)=>fit.plan(s)&&(p.sourceVersion!==hall.sourceVersion||eq(s.origin,[468,17,470]))&&(fit.maxPack5LocalY(p)===null||s.origin[1]+fit.maxPack5LocalY(p)<UPPER_MIN_Y);
const key=a=>a?.join(','),at=(s,a)=>a.map((v,i)=>v+s.origin[i]),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function academyStockRows(b,v){const p=fit.candidate({canonicalId:b.id,sourceVersion:v});if(!exactAcademyProfile(p)||b.type!=='arcane-academy'||!Array.isArray(b.cells))throw Error('Wrong exact private academy source');await fit.ensureSource(p);if(!eq(b.localBearings,p.profile))throw Error('Wrong exact private academy profile');const{originalInstitutionPlacement}=await import('./original-institution.mjs');return originalInstitutionPlacement(b,v).overlay.staticPlacements.map(({at,asset,role,orientation})=>({at,asset,role,orientation}));}
export async function ordered(b,v){
 if((b.id===goldenleafPin.canonicalId&&v===goldenleafPin.sourceVersion)||(b.id===mossboundPin.canonicalId&&v===mossboundPin.sourceVersion)){const p=fit.candidate({canonicalId:b.id,sourceVersion:v});if(!p||!eq(b.localBearings,p.profile)||!eq(b.nativeMaterialOverrides,p.profile.buried))throw Error('Wrong exact Goldenleaf stock source');const n=new Map(b.nativeMaterialOverrides.map(x=>[key(x.at),x.asset]));return b.voxels.map(x=>{const at=[x.x,x.y,x.z];return{at,asset:n.get(key(at))??x.material,role:x.kind,orientation:x.orientation??0,variant:x.physicalVariant}});}
 if(scoutMountainSnowBookshopProfiles.some(f=>f.sourceVersion===v&&f.canonicalId===b.id)){
   const {readOriginalButcherFixtures}=await import('./original-trade-shop-fixtures.mjs');
   const native=new Map((b.nativeMaterialOverrides??[]).map(x=>[x.at.join(),x.asset]));
   const choices=b.category==='butcher'?readOriginalButcherFixtures(b):[];
   return b.voxels.map(x=>{
     const at=[x.x,x.y,x.z],t=choices.find(r=>key(r.at)===key(at));
     return {at,asset:native.get(key(at))??x.material,role:x.kind,orientation:t?.orientation??x.orientation??0,variant:t?.variant??x.physicalVariant};
   });
 }

 if(exactAcademyProfile(fit.candidate({canonicalId:b.id,sourceVersion:v})))return academyStockRows(b,v);
 if(v===hall.sourceVersion){
  const {originalInstitutionPlacement}=await import('./original-institution.mjs');
  const {overlay}=await originalInstitutionPlacement(b,v);
  return overlay.staticPlacements.map(t=>({...t,role:t.at[1]===0?'foundation':t.role}));
 }
 const p=fit.profiles.find(p=>p.canonicalId===b.id&&p.sourceVersion===v&&p.institutionReceiver===true);if(p){if(!Array.isArray(b.cells)||(b.type!=='castle-palace'&&!(b.type==='observatory'&&p.profile.observatory===true)))throw Error('Wrong exact fitted institution source');const {originalInstitutionPlacement}=await import('./original-institution.mjs');const x=originalInstitutionPlacement(b,v);if(x.overlay.doors.length)throw Error('Unregistered fitted institution portal closure');if(p.canonicalId==="r4:castle-palace:temperate:small:02"&&p.sourceVersion==="13647185cddbf1fa0c3ac629f76851fc684b65fbd44d9fe08ad7e52c6275fbd5"){return x.overlay.staticPlacements.map(r=>{if(Object.keys(r).sort().join()!=='asset,at,facing,orientation,role'||r.facing!==r.orientation||!Array.isArray(r.at)||r.at.length!==3||!r.at.every(Number.isInteger)||!['north','east','south','west','none'].includes(r.facing))throw Error('Wrong exact palace stock typed metadata');const {at,asset,role,orientation}=r;return{at,asset,role,orientation};});} return x.overlay.staticPlacements;}if(Array.isArray(b.placements)){const {inventoryWorktableOverrides}=await import('./reviewed-hearth-overlay.mjs');const rows=structuredClone(b.placements);for(const [i,o]of inventoryWorktableOverrides(b,v))Object.assign(rows[i],o);return rows.map(({at,asset,role,orientation,variant})=>({at,asset,role,...(orientation!==undefined&&{orientation}),...(variant!==undefined&&{variant})}));}const pinned=fit.candidate({canonicalId:b.id,sourceVersion:v});
 if(b.category==='market-square'&&fit.candidate({canonicalId:b.id,sourceVersion:v})?.profile?.marketStock===true){
  const {originalMarketRows}=await import('./scout3-market-rows.mjs')
  return originalMarketRows(b)
 }

if (pinned?.profile.observatory) {
  const {originalInstitutionPlacement} = await import('./original-institution.mjs');
  const {overlay} = originalInstitutionPlacement(b,v);
  return overlay.staticPlacements.map(({at,asset,role,orientation}) => ({at,asset,role,orientation}));
}
if(Array.isArray(b.voxels)&&exactSnowTemple(pinned))return scoutTradeRows(b,[]);
if(Array.isArray(b.voxels)&&pinned?.profile.scout4Choices)return scoutTradeRows(b,pinned.profile.scout4Choices);
if(Array.isArray(b.voxels)&&b.category==='bank'){const{prepareBankDoors,readBankFixtures,bankSource}=await import('./bank-source.mjs'),{bankStructuralChoices,bankLanternSupport}=await import('./bank-lantern-support.mjs'),plan={canonicalId:b.id,sourceVersion:v,turns:0};if(!bankSource(plan)||!await prepareBankDoors(b,plan))throw Error('Wrong exact fitted bank stock source');const a=bankStructuralChoices(b,plan),support=bankLanternSupport(b,plan);if(!a||!support)throw Error('Wrong exact fitted bank fixture source');const choices=new Map([...a,...readBankFixtures(b,plan)].map(x=>[key(x.at),x]));return b.voxels.map(({x,y,z,material:asset,kind:role,orientation,physicalVariant})=>{const c=choices.get(key([x,y,z]));return{at:[x,y,z],asset,role,...((c?.orientation??orientation)!==undefined&&{orientation:c?.orientation??orientation}),...((c?.variant??physicalVariant)!==undefined&&{variant:c?.variant??physicalVariant})}}).concat([{at:support.at,asset:'builtin:wood',role:'support'}]);}if(Array.isArray(b.voxels)){const {prepareReviewedGeneralStore}=await import('./original-general-store.mjs');const r=await prepareReviewedGeneralStore(b,v);if(!r||r.authority!==false)throw Error('Wrong exact fitted commerce stock source');const choices=new Map(r.choices.map(x=>[key(x.at),x]));return b.voxels.flatMap(({x,y,z,material:asset,kind:role,orientation,physicalVariant})=>{const k=key([x,y,z]),c=choices.get(k);return r.skip.some(a=>key(a)===k)?[]:[{at:r.moves.find(m=>key(m.from)===k)?.to??[x,y,z],asset,role,orientation:c?.orientation??orientation,variant:c?.variant??physicalVariant}]}).concat(r.supports.map(x=>({at:x.at,asset:'builtin:wood',role:'support'}))).map(({at,asset,role,orientation,variant})=>({at,asset,role,...(orientation!==undefined&&{orientation}),...(variant!==undefined&&{variant})}));}const {originalModuleStaticPlacements}=await import('./settlement-materializer.mjs');const role=new Map(b.modules.flatMap(m=>m.cells.map(c=>[key(c.slice(0,3)),m.role])));return originalModuleStaticPlacements(b,v).map(x=>({...x,role:role.get(key(x.at))}));}
async function bind(p,b,c,s){if(!supportedPose(p,s)||fit.candidate(s)!==p)throw Error('Wrong fitted source plan');if(b?.id!==p.producerId||b.biome!==p.biome||c?.canonicalId!==p.canonicalId||c.sourceVersion!==p.sourceVersion)throw Error('Wrong fitted source identity');await fit.ensureSource(p);return fit.bindBlueprint(p,b,c,await ordered(b,p.sourceVersion));}
async function resolve(p,catalog,s){if(!supportedPose(p,s)||!fit.sourceDraft(s)||fit.candidate(s)!==p)throw Error('Wrong fitted source reference');if(p.sourceVersion===hall.sourceVersion){
  const {blueprint,contract}=await readDetachedHall(catalog,p,s);
  return materializeFittedRows(p,blueprint,contract,s);
 }
 const e=catalog.get(p.canonicalId);if(e?.sourceVersion!==p.sourceVersion||!e.settlements?.includes(p.classification))throw Error('Wrong fitted source registered role');const b=await catalog.loadBlueprint(p.canonicalId,{settlement:p.classification,version:p.sourceVersion});return materializeFittedRows(p,b,e.placement,s)}
async function materializeFittedRows(p,b,c,s){await bind(p,b,c,s);const {resolveHearthCell}=await import('./hearth-materializer.mjs');const rows=(await ordered(b,p.sourceVersion)).filter(c=>/^pack[14]:/.test(c.asset)).map(c=>{const x=resolveHearthCell(c);return {asset:c.asset,numericId:x.numericId,at:at(s,c.at),orientation:x.orientation,...(x.variant!==null&&{variant:x.variant}),...(c.supportAt&&{supportAt:at(s,c.supportAt)})}});if(rows.length!==p.manualRows||new Set(rows.map(x=>key(x.at))).size!==rows.length)throw Error('Fitted exact manual received rows mismatch');return{recipeBytes:new TextEncoder().encode(JSON.stringify(p.profile)),rows};}
function checkStock(w,v,s,r){const a=at(s,r.at),id=r.asset,need=(q,msg)=>{if(!q)throw Error('Fitted actual stock ownership: '+msg+' '+id+' '+key(a));};if(id.startsWith('biome130:')){const orientation=typeof r.orientation==='number'?r.orientation:({north:0,east:1,south:2,west:3,none:0}[r.orientation??'north']),block=biome130Block(id,orientation);need(block.solid&&w.get(...a)===block.blockId&&(w.rotationAt?.(...a)??0)===orientation&&!w.getPack2State?.(...a)&&!w.pack3Runtime?.get(a)&&!w.pack5Layer?.cell(a)&&!v.readRow(a),'exact fitted biome130 stock');return block.blockId+':'+orientation;}
 if(id==='local:oak'){need(w.get(...a)===0&&!w.getPack2State?.(...a)&&!w.pack3Runtime?.get(a)&&!w.pack5Layer?.cell(a)&&!v.readRow(a),'empty exact support host');return 'exact-empty-support';}
 if(/^(builtin|live):/.test(id)){const n={'stone':3,'wood':4,'dirt':2}[id.split(':')[1]];need(n&&w.get(...a)===n&&!w.getPack2State?.(...a)&&!w.pack3Runtime?.get(a)&&!w.pack5Layer?.cell(a)&&!v.readRow(a),'solid');return n;}
 const x=resolveManualFivePackAsset(id,{orientation:r.orientation==='none'?'north':r.orientation,variant:r.variant});if(/^pack[14]:/.test(id)){const raw=v.readSourceRow(a);need(raw&&raw===v.readRow(a)&&raw.asset===id&&raw.numericId===x.numericId&&raw.orientation===x.orientation&&(raw.variant??null)===(x.variant??null)&&w.get(...a)===0&&!w.pack3Runtime?.get(a)&&!w.pack5Layer?.cell(a),'manual');return JSON.stringify(raw);}
 if(id.startsWith('pack2:')){const st=w.getPack2State?.(...a);need(st&&st.id===x.numericId&&st.rotation===x.orientation&&w.get(...a)===x.numericId&&w.base.get(...a)===0&&!v.readRow(a)&&!w.pack3Runtime?.get(a)&&!w.pack5Layer?.cell(a),'Pack2');return st;}
 if(id.startsWith('pack3:')){const st=w.pack3Runtime?.get(a);need(st&&st.asset===id&&st.yaw===x.orientation&&!v.readRow(a)&&!w.pack5Layer?.cell(a),'Pack3');return JSON.stringify(st);}
 if(id.startsWith('pack5:')){const st=w.pack5Layer?.cell(a);need(st&&st.symbolicId===id&&st.rotation===x.orientation&&st.variant===x.variant&&eq(st.anchor,a)&&!v.readRow(a)&&!w.pack3Runtime?.get(a),'Pack5');return JSON.stringify(st);}
 throw Error('Unimplemented fitted stock material '+id);}
export const fittedYardProfiles=Object.freeze(fit.sourceProfiles.map(p=>Object.freeze({candidate:s=>fit.candidate(s)===p,plan:s=>fit.candidate(s)===p&&supportedPose(p,s),source:s=>fit.candidate(s)===p&&supportedPose(p,s)&&fit.sourceDraft(s),recipe:p.profileSha256,rows:p.manualRows,biome:p.biome,site:p.classification,bind:(b,c,s)=>bind(p,b,c,s),resolve:(c,s)=>resolve(p,c,s),window:()=>false,protect:(s,a)=>fit.protect(s,a),fixture:(w,v)=>fit.mountWorld(w,v,checkStock)})));

// Private structural intake. Does not issue admissions or register a settlement.

import {isSettlementSizeEligible} from './settlement-catalog-offer.mjs';
import {allowsNewAlphaBuilding} from './alpha-building-scope.mjs';
export async function openStructuralIntake(catalog,prior,origin){
 const id=prior.canonicalId,meta=catalog.get(id),p=fit.sourceProfiles.find(x=>x.canonicalId===id);
 if(!p||snow.canonicalId!==id||snow.sourceVersion!==p.sourceVersion||
    meta?.sourceVersion!==p.previous||prior.sourceVersion!==p.previous||meta.biome!==p.biome||
    !isSettlementSizeEligible(p.classification,meta.size))throw Error('Unbound predecessor or ineligible size');
 const blueprint=structuredClone(await catalog.inspectBlueprint(id,p.previous));
 await fit.ensureSource(p)
 if(!eq(origin,[469,17,470]))throw Error('Foreign detached Snow control')
 blueprint.voxels.push(...structuredClone(p.profile.extra))
 blueprint.unresolvedDependencies.push({ref:'pack2:015',issue:blueprint.unresolvedDependencies[0].issue})
 blueprint.localBearings=structuredClone(p.profile);
 const contract={...structuredClone(prior),sourceVersion:p.sourceVersion};
 const draft={canonicalId:id,sourceVersion:p.sourceVersion,recipeSha256:p.profileSha256,origin:[...origin],turns:0,count:p.manualRows};
 if(!allowsNewAlphaBuilding(draft)||!supportedPose(p,draft))throw Error('Ineligible fitted source');
 const resolveSource=async s=>{
  if(!fit.sourceDraft(s)||!eq(s.origin,draft.origin)||fit.candidate(s)!==p)throw Error('Foreign fitted pose');
  const out=await materializeFittedRows(p,blueprint,contract,s);
  return out;
 };
 const {fingerprintManual14Rows}=await import('../builder-assets/manual14-expanded-documents.mjs');
 const source={...draft,rowsSha256:await fingerprintManual14Rows((await resolveSource(draft)).rows,draft)};
 return {source,resolveSource,blueprint:structuredClone(blueprint),contract:structuredClone(contract)};
}

async function readDetachedHall(catalog,p,s) {
 const meta=catalog.get(hall.canonicalId);
 if(!meta||meta.canonicalId!==hall.canonicalId||meta.sourceVersion!==hall.previous||
    p.sourceVersion!==hall.sourceVersion||meta.biome!==p.biome||!isSettlementSizeEligible(p.classification,meta.size)||
    !allowsNewAlphaBuilding(s)||!supportedPose(p,s)||!fit.sourceDraft(s)||fit.candidate(s)!==p)
    throw Error('Wrong detached guild owner');
 const {originalInstitutionPlacement}=await import('./original-institution.mjs');
 const base=structuredClone(await catalog.inspectBlueprint(hall.canonicalId,hall.previous));
 const {createPlacementContract}=await import('../building-pool/unified/placement.mjs');
 await fit.ensureSource(p);
 const {fixture,room,i,removed}=p.profile.rearArchive;
 if(!eq(base.navigation[i],removed)||base.localBearings||base.spaces.some(t=>t.kind===room.kind))
  throw Error('Changed rear archive');
 const blueprint={...base,localBearings:structuredClone(p.profile)};
 blueprint.cells.push(structuredClone(fixture));
 blueprint.spaces.push(structuredClone(room));
 blueprint.navigation.splice(i,1);
 const {placement,overlay}=originalInstitutionPlacement(blueprint,p.sourceVersion);
 const contract=createPlacementContract(placement);
 const prior=createPlacementContract({...placement,sourceVersion:p.previous});
 const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),n=>n.toString(16).padStart(2,'0')).join('');
 if(await sha(prior)!==p.oldContract)throw Error('Changed archive footprint or entry');
 return {prior,blueprint,contract,overlay};
}

export async function openDetachedHall(catalog,prior,origin){
 const draft={canonicalId:hall.canonicalId,sourceVersion:hall.sourceVersion,recipeSha256:hall.profileSha256,
   origin:[...origin],turns:0,count:hall.manualRows};
 const p=fit.candidate(draft);
 const built=await readDetachedHall(catalog,p,draft);
 if(!eq(built.prior,prior))throw Error('Wrong guild contract');
 const {fingerprintManual14Rows}=await import('../builder-assets/manual14-expanded-documents.mjs');
 const {rows}=await materializeFittedRows(p,built.blueprint,built.contract,draft);
 return {...built,source:{...draft,rowsSha256:await fingerprintManual14Rows(rows,draft)}};
}
