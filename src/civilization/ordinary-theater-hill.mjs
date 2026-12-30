import { stonemasons } from './original-stonemasons.mjs';
import {isRegisteredTownPetShop} from './original-pet-shops.mjs';
import {originalVillagePublicans} from './original-village-publicans.mjs';
import {smallBarracksSource} from './small-barracks-sources.mjs';
import {bankHillSource,bankSource,eldercoinApproach,fableApproach} from './bank-source.mjs';
import {villageLumberyards} from './original-village-lumberyards.mjs';
import { armorers } from './original-armorers.mjs';
import {materialWorkshops, matchesModuleProducer} from './original-material-workshops.mjs';
import {smallForgeCandidates} from './original-blacksmith-workplace.mjs';
import {prepareReviewedGeneralStore,generalStoreSources,isDesertManuscriptShop,registeredTownTailorSource} from './original-general-store.mjs';
import {mountainMerchantContactInScope} from './mountain-merchant-tree-projection.mjs';
import {readSettlementPlotBearing,settlementCellProtected,settlementRegionAt,settlementRegionContains,settlementBiomeAt} from './site-discovery.mjs';
import {verifyPavedVillageConnections} from './village-connection.mjs';
import {PHYSICAL_MAX_Y} from '../world-height.mjs';
import {originalRegionalStableShelters} from './original-stable-shelters.mjs';
import {originalRegionalInns} from './original-regional-inns.mjs';
import { originalInventoryInspections } from './original-inventory-inspection.mjs';
import { originalSeedSorting } from './original-seed-sorting.mjs';
import { originalTownGrainBarns } from './original-grain-barns.mjs';
import {originalSnowTownGrainBarns} from './original-snow-hearth-workplaces.mjs';
import {villageBakeries} from './original-village-bakeries.mjs';
import {villageButchers} from './original-village-butchers.mjs';
import {originalStonefallBath} from './original-stonefall-bath.mjs';
import {originalWillowcrownBath,originalBriarloopBath} from './original-temperate-bathhouse.mjs';
// Only authenticated Town bath source revisions receive existing bounded natural hill preparation.
const exactTownBathHillPolicies = Object.freeze([
 Object.freeze({...originalWillowcrownBath,settlement:'town',placementContractSha256:'ac7cdd4ab511ea77f9d6decdb9dec79fdb57f884db634d752020bea0e57b3522'}),
 Object.freeze({...originalBriarloopBath,settlement:'town',placementContractSha256:'46c4884920a570b87ca9986277891681e6a133a362f57ea31fcb158b539ae2b3'})
]);
import {originalFrostspireBath,originalRimevaultBath} from './original-frostspire-bath.mjs';
import {originalMossbasinBath} from './original-forest-bathhouses.mjs';
// A reviewed double-door or single-door butcher is as exact as a registered one: its row pins the original, the payload and the contract.
const reviewedButchers=()=>generalStoreSources.filter(s=>s.category==='butcher'||isDesertManuscriptShop(s)).map(s=>({...s,placementContractSha256:s.placementSha256}));
// Exact original paired village and town pet counters keep the whole-crown, bearing,
// grade and route requirements used by registered food shops.
const northPetHills=()=>generalStoreSources.filter(s=>((s.category==='pet-shop'&&(s.size==='medium'||s.key==='rimefin'||s.key==='fernmantle'))||isRegisteredTownPetShop(s))&&
  s.paired?.entrances.length===2&&s.paired.entrances.every(d=>d.road&&d.facing==='north'))
  .map(s=>({...s,placementContractSha256:s.placementSha256}));
const exactHearthHillPolicies=()=>[originalStonefallBath,originalFrostspireBath,originalMossbasinBath,originalRimevaultBath,...exactTownBathHillPolicies,...originalRegionalStableShelters,...originalRegionalInns,...originalSnowTownGrainBarns,...originalTownGrainBarns,...originalSeedSorting,...originalInventoryInspections,...villageButchers,...villageBakeries,...originalVillagePublicans,...reviewedButchers(),...northPetHills()].filter(p=>p.placementContractSha256);
import {originalInstitutionPlacement} from './original-institution.mjs';
import {allowsNewAlphaBuilding} from './alpha-building-scope.mjs';
import {planSnowTreeClearance} from './prestige-snow-bearing.mjs';
import {ENVIRONMENT_GROUND as G} from '../environment-ground.mjs';
import {originalModulePlacement} from './original-module-placement-contract.mjs';
import {deriveOriginalGatehouseGate} from './original-gatehouse-gate.mjs';
import {lookoutSources} from './original-watchtower-lookout.mjs';
import {orientFoundationContact} from './settlement-foundation-centers.mjs';
import {mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {BLOCK,BODY_HEIGHT,collides} from '../voxel.mjs';
import {isCandidateGeologyMaterial} from '../living-underworld/protected-entrance-envelope.mjs';
import {generatedTreeClearanceView,isForestCanopyClearanceMaterial,isPrestigeHillTreeContact,planGeneratedTreeClearance} from './prestige-generated-trees.mjs';
import {inspectTerrainPreparationCell,inspectPrestigeOrdinaryCaveAdjacentCut,inspectPrestigeOrdinaryCaveFill,isVerifiedOrdinaryHillOreBearing,inspectTemperateGrove,inspectSettlementVegetation,inspectSnowHillCutCell,inspectSnowHillFillCell} from './terrain-preparation-protection.mjs';
import {planPrestigeHillBrush,maxPrestigeBrushEdits} from './prestige-hill-brush.mjs';
import {prestigeBearingGapView} from './prestige-bearing-gap.mjs';
import {inspectExactTradePlotApproaches} from './village-plot.mjs';

const issued=new WeakMap(),js=JSON.stringify,key=at=>at.join(',');
const fail=(reason,at)=>({ok:false,reason,at});
// Shared institution allowlist; do not broaden the separate theater path.
// Stock flat-center discovery can return zero for a valid wide institution. A bounded nearby shift is a new candidate, never permission to clear reserved ground.
export function ordinaryInstitutionHillCenters(anchor,centers,{outsideSearch=()=>false}={}){
 if(!Array.isArray(anchor)||anchor.length!==3||!anchor.every(Number.isSafeInteger)||!Array.isArray(centers))return [];
 const [x,y,z]=anchor,offsets=[[-16,0],[16,0],[0,-16],[0,16],[-16,-16],[-16,16],[16,-16],[16,16],[-28,0],[28,0],[0,-28],[0,28]];
 const seen=new Set(),out=[];for(const c of [anchor,...centers.slice(0,2),...offsets.map(([dx,dz])=>[x+dx,y,z+dz])]){if(!Array.isArray(c)||c.length!==3||!c.every(Number.isSafeInteger)||outsideSearch(c[0],c[2]))continue;const k=c[0]+','+c[2];if(seen.has(k))continue;seen.add(k);out.push(c);}return out;
}
export const supportsOrdinaryInstitutionHillBiome=biome=>['desert','enchanted-forest','mountain','temperate','snow'].includes(biome);
// Town hill preparation uses the same source-bound, single-site terrain contract.
// Exact Alpha large institutions and the authenticated Desert Town school are allowed; no City or unrelated source.
// Pinned Town workshops use the same native craft verification as registered yards.
// Family authority comes from immutable exact worker registry, never the source's ID suffix.
export function registeredTownMasonHillPolicy(site,contract){
 return site?.classification==='town'&&contract&&(Object.hasOwn(contract,'orientations')?js(contract.orientations)==='[0]':contract.turns===0)&&allowsNewAlphaBuilding(contract)?
 stonemasons.find(row=>row.classification==='town'&&row.turns===0&&row.canonicalId===contract.canonicalId&&row.sourceVersion===contract.sourceVersion&&row.biome===site.biome&&/^[a-f0-9]{64}$/.test(row.placementContractSha256??''))??null:null;
}
export function exactTownMasonHill(site,contract){return Boolean(registeredTownMasonHillPolicy(site,contract));}
// Exact registered Town forge eligibility only; no terrain or protection policy changes.
export function registeredTownForgeHillPolicy(site,contract){
 if(site?.classification!=='town'||!contract||(Object.hasOwn(contract,'orientations')?js(contract.orientations)!=='[0]':contract.turns!==0)||!allowsNewAlphaBuilding(contract))return null;
 return smallForgeCandidates.find(row=>row.classification==='town'&&row.turns===0&&row.canonicalId===contract.canonicalId&&row.sourceVersion===contract.sourceVersion&&row.biome===site.biome&&/^[a-f0-9]{64}$/.test(row.placementContractSha256??''))??null;
}
// Source-bound Town clothier lane: no generic merchant or protected-ground waiver.
export function registeredTownTailorHillSource(site,contract){
 const s=registeredTownTailorSource(contract);if(!s||site?.classification!=='town'||site.biome!==s.biome||!allowsNewAlphaBuilding(contract))return null;
 return js(contract.dimensions)===js(s.contractDimensions)&&js(contract.orientations)===js([0])&&js(contract.entrances)===js(s.paired.entrances)?s:null;
}
// Only the already registered exact Town tailor contract may use translated placement geometry here.
export function matchesRegisteredTownTailorWorldPlan(site,plan,contract){
 const row=registeredTownTailorHillSource(site,contract);if(!row||plan?.ok!==true||plan.canonicalId!==contract.canonicalId||plan.sourceVersion!==contract.sourceVersion||plan.turns!==0||!Array.isArray(plan.origin)||plan.origin.length!==3||!plan.origin.every(Number.isSafeInteger))return false;
 const [x,y,z]=plan.origin,[w,h,d]=contract.dimensions,m=contract.setbacks;
 const bounds={min:[x-m,y,z-m],max:[x+w+m,y+h,z+d+m]};
 const entrances=contract.entrances.map(({at,facing,road})=>({at:[x+at[0],y+at[1],z+at[2]],facing,road}));
 return js(plan.bounds)===js(bounds)&&js(plan.entrances)===js(entrances);
}
// The existing native issuance weak maps bind the exact authenticated source bytes, contract, site and pose.
// A local matching shape alone cannot authorize a changed or unissued owner/terrain proof.
export function supportsRegisteredTownTailorHillPlacement(site,plan,contract,blueprint,proof){
 if(!matchesRegisteredTownTailorWorldPlan(site,plan,contract))return false;
 const entry=institutionIssued.get(proof),terrain=entry&&issued.get(entry.terrain);
 return !!(entry&&terrain&&entry.binding.source===js(blueprint)&&entry.binding.contract===js(contract)&&js(terrain.input.site)===js(site)&&js(terrain.input.pose)===js({origin:plan.origin,turns:plan.turns})&&js(terrain.input.contract)===js(contract)&&terrain.input.scope.site===site.id);
}

export function supportsOrdinaryInstitutionHillSite(site,contract){
 if(registeredTownTailorHillSource(site,contract))return true;
 if(registeredTownForgeHillPolicy(site,contract))return true;
 if(exactTownMasonHill(site,contract))return allowsNewAlphaBuilding(contract);
 if(exactHearthHillPolicies().some(p=>p.placementContractSha256&&p.canonicalId===contract?.canonicalId&&p.sourceVersion===contract?.sourceVersion&&(p.settlement??'village')===site?.classification&&p.canonicalId.split(':')[2]===site.biome))return true;
 const bank = bankHillSource(contract);
 if (bank) return site?.classification === (bank.size === 'large' ? 'town' : 'village') &&
   site.biome === bank.biome && allowsNewAlphaBuilding(contract);
 if(site?.classification==='village')return true;
 if (site?.classification === 'town' && typeof contract?.canonicalId === 'string' && contract.canonicalId.startsWith('r4:guildhall:')) {
  return allowsNewAlphaBuilding(contract) && contract.canonicalId.split(':')[2] === site.biome &&
    /^r4:guildhall:[a-z-]+:large:\d+$/.test(contract.canonicalId) &&
    (Object.hasOwn(contract, 'orientations') ? js(contract.orientations) === '[0]' : contract.turns === 0);
 }
 if(site?.classification==='town'&&lookoutSources.some(s=>s.canonicalId===contract?.canonicalId&&s.sourceVersion===contract?.sourceVersion&&s.biome===site.biome&&s.settlement==='town'))return allowsNewAlphaBuilding(contract);
 if(site?.classification==='town'&&[...villageLumberyards,...materialWorkshops,...armorers].some(r=>r.classification==='town'&&r.canonicalId===contract?.canonicalId&&r.sourceVersion===contract?.sourceVersion&&r.biome===site.biome))return allowsNewAlphaBuilding(contract);
 return site?.classification==='town'&&Boolean(contract)&&allowsNewAlphaBuilding(contract)&&(/^r4:(?:civic-hall|schoolhouse|library|healers-house):[^:]+:large:\d+$/.test(contract?.canonicalId??'')||(site.biome==='desert'&&contract?.canonicalId==='r4:schoolhouse:desert:medium:02'&&contract?.sourceVersion==='12bb9525eff083b537f219cbc92bcce9f1a4dbdc4203da03c5e49ef0b63832a5'));
}
export const isOrdinaryInstitutionHillTreeContact=(world,biome,x,y,z)=>biome==='snow'?
 [BLOCK.WOOD,G.coldNeedles,G.snowyNeedles,369,370,371,372,G.aetherBark,271,273,274,281,283,306].includes(world.get(x,y,z)):biome==='temperate'?
 [BLOCK.WOOD,BLOCK.LEAVES].includes(world.get(x,y,z)):biome==='mountain'&&world.get(x,y,z)===BLOCK.LEAVES?true:isPrestigeHillTreeContact(world,biome,x,y,z);
function planInstitutionTemperateTrees(world,site,probes,reservedAt,current){
 const trees=[],cells=[],proofs=[],owners=new Set(),seen=new Set();
 for(const at of probes){
  if(!current())return fail('stale-institution-tree',at);
  if(seen.has(key(at)))continue;
  const proof=inspectTemperateGrove(world,site,at,reservedAt);
  if(!proof.ok)return proof;
  const {origin,variant,cells:whole}=proof.record;
  if(owners.has(key(origin))||whole.some(([x,y,z])=>seen.has(key([x,y,z]))))return fail('overlapping-institution-grove',at);
  if(cells.length+whole.length>maxPrestigeBrushEdits)return fail('institution-grove-budget',at);
  proofs.push(proof);owners.add(key(origin));trees.push({origin,variant,count:whole.length});
  for(const [x,y,z,material] of whole){const p=[x,y,z];seen.add(key(p));cells.push({at:p,material});}
 }
 return {ok:true,trees,cells,proofs};
}

// A live legacy grove can reach a Mountain Village. Reuse the independent seeded
// whole-grove owner proof for its exact natural cells, not a generic leaf exemption.
// Nomination bounds constrain search; a proven whole ordinary grove may extend
// beyond that artificial window. Every genuine region/biome/owner/stock
// protection still refuses, with a hard source-footprint+16 edit envelope.
// Only exact stock tree contacts in the intended native brush can enter this
// path. Terrain cuts, fills, candidate search and road keep original reservedAt.
export function planVerifiedOrdinaryTemperateGroves(world,{site,contract,pose,probes,reservedAt,current,groveActionBoundary}){
 if(groveActionBoundary===undefined)return planInstitutionTemperateTrees(world,site,probes,reservedAt,current);
 const {center,reach,independentReservedAt}=groveActionBoundary??{},region=settlementRegionAt(...(site?.center?[site.center[0],site.center[2]]:[]));
 if(site?.biome!=='temperate'||!['town','village'].includes(site.classification)||!region||
    site.id!==['civ:surface-v1',world.seed,region.regionX,region.regionZ].join(':')||
    !Array.isArray(center)||center.length!==2||!center.every(Number.isSafeInteger)||
    !Number.isSafeInteger(reach)||reach<32||reach>192||typeof independentReservedAt!=='function'||
    !Array.isArray(probes)||!contract?.orientations?.includes(pose?.turns))return fail('invalid-independent-grove-action-boundary');
 const [x,,z]=pose.origin,[w,,d]=contract.dimensions,[width,depth]=pose.turns%2?[d,w]:[w,d];
 if(!settlementRegionContains(region.regionX,region.regionZ,center[0],center[1])||
    Math.abs(x+Math.floor(width/2)-center[0])>reach||Math.abs(z+Math.floor(depth/2)-center[1])>reach)return fail('outside-independent-grove-search');
 if(probes.some(at=>!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger)||
    !readOrdinaryInstitutionHillTreeProbes(world,site.biome,contract,pose,at[0],at[2]).some(p=>js(p)===js(at))))return fail('unrelated-independent-grove-contact');
 const actionReserved=(a,y,b)=>{
  if(!settlementRegionContains(region.regionX,region.regionZ,a,b)||settlementBiomeAt(a,b,world.seed)!==site.biome||
     a<x-16||a>x+width+16||b<z-16||b>z+depth+16||independentReservedAt(a,y,b)!==false||
     Boolean(settlementCellProtected(world,a,y,b)))return true;
  // Preserve all original refusals inside the nomination window. Outside it,
  // the independent immutable guards above replace only the artificial bound.
  const inWindow=Math.abs(a-center[0])<=reach&&Math.abs(b-center[1])<=reach;
  return inWindow&&reservedAt(a,y,b)!==false;
 };
 return planInstitutionTemperateTrees(world,site,probes,actionReserved,current);
}
function planInstitutionMountainTrees(world,site,probes,reservedAt,current){
 const legacy=[],modern=[];
 for(const at of probes){
  const district=world.base.liveDistrictAt(at[0],at[2]);
  const material=world.get(...at),live=[BLOCK.WOOD,BLOCK.LEAVES].includes(material)&&district?.trees?.some(t=>t.cells.some(c=>c[0]===at[0]&&c[1]===at[1]&&c[2]===at[2]&&c[3]===material));
  (live?legacy:modern).push(at);
 }
 const groves=planInstitutionTemperateTrees(world,site,legacy,reservedAt,current);if(!groves.ok)return groves;
 const native=planGeneratedTreeClearance(world,{probes:modern,reservedAt,biome:'mountain'});if(!native.ok)return native;
 const keys=new Set(groves.cells.map(c=>key(c.at)));
 if(native.cells.some(c=>keys.has(key(c.at))))return fail('overlapping-institution-tree-generators');
 if(groves.cells.length+native.cells.length>maxPrestigeBrushEdits)return fail('institution-grove-budget');
 return {ok:true,trees:[...groves.trees,...native.trees],cells:[...groves.cells,...native.cells],proofs:groves.proofs};
}
// Brush core includes the stock one-cell setback; no cuts on the outer slope
// or approach. The stock terrain classifier retains ownership of every cell.
export function planInstitutionHillCuts(world,{x,y,z,width,depth,height,reservedAt,current,groveProofs=[],biome}){
 const cuts=[],vegetationCuts=new Set(),waterColumns=new Map();
 function wet(a,c){
  const k=key([a,c]);
  if(!waterColumns.has(k)){
   let found=false;
   for(let b=y-11;b<y+height;b++){
    const id=world.get(a,b,c);
    if(!Number.isSafeInteger(id)||id===76||world.getPack2State?.(a,b,c)?.id===76){found=true;break;}
   }
   waterColumns.set(k,found);
  }
  return waterColumns.get(k);
 }
 for(let a=x-1;a<=x+width;a++)for(let c=z-1;c<=z+depth;c++){
  if(!current())return fail('stale-institution-cut',[a,c]);
  for(let b=y;b<y+height;b++){
   const at=[a,b,c],id=world.get(...at);
   if(id===BLOCK.AIR||vegetationCuts.has(key(at)))continue;
   if(b-y>=5)return fail('institution-cut-depth',at);
   for(let u=a-1;u<=a+1;u++)for(let v=c-1;v<=c+1;v++)if(wet(u,v))return fail('water-halo',at);
   let checked=biome==='snow'?inspectSnowHillCutCell(world,at,{reservedAt}):inspectTerrainPreparationCell(world,at,'cut',{reservedAt});if(!checked.ok&&checked.reason==='district-feature'){const grove=groveProofs.find(p=>p.has(key(checked.at)));if(grove)checked=grove.inspectCut(at);}if(!checked.ok&&['district-feature','generated-cave'].includes(checked.reason)){const cave=inspectPrestigeOrdinaryCaveAdjacentCut(world,at,{reservedAt});if(cave.ok)checked=cave;}
   // Authenticated natural Alpine vegetation is a two-cell obstruction, not geology.
   // Remove the exact stem and bloom together; every protection/ownership check remains.
   if(!checked.ok&&checked.reason==='not-ordinary-solid'&&mountainV8Material(id)?.terrain===false){
    const plant=inspectSettlementVegetation(world,at,{reservedAt});
    if(plant.ok&&plant.cuts.every(c=>c.at[0]===a&&c.at[2]===at[2]&&c.at[1]>=y&&c.at[1]-y<5&&!vegetationCuts.has(key(c.at)))){
     for(const row of plant.cuts){vegetationCuts.add(key(row.at));cuts.push(row);}
     if(cuts.length>maxPrestigeBrushEdits)return fail('institution-cut-budget',at);
     continue;
    }
   }
   if(!checked.ok||checked.material!==id)return fail(checked.reason??'changed-institution-cut',checked.at??at);
   cuts.push({at,material:id});
   if(cuts.length>maxPrestigeBrushEdits)return fail('institution-cut-budget',at);
  }
 }
 return {ok:true,cuts};
}
function derive(world,input){
 const {scope,beforeSha256,site,pose,contract,probes,reservedAt,current}=input;
 const [x,y,z]=pose.origin,[w,h,d]=contract.dimensions,[width,depth]=pose.turns%2?[d,w]:[w,d];
 if(current()!==true||!(input.institution?supportsOrdinaryInstitutionHillBiome(site.biome):['enchanted-forest','mountain'].includes(site.biome))||!(input.institution&&!input.merchant?supportsOrdinaryInstitutionHillSite(site,contract):site.classification==='village'||input.merchant&&supportsOrdinaryMerchantHillSource(site,generalStoreSources.find(r=>r.canonicalId===contract.canonicalId&&r.sourceVersion===contract.sourceVersion),pose.turns))||world.base.authoredTerrain||
    world.base.generationProfile.generator!==scope.generator||world.seed!==scope.seed||world.base.edits.size||world.edits.size||world.pack2Cells.size||
    world.manual14Layer?.size()!==0||world.pack3Runtime?.size()!==0||world.pack5Layer?.snapshot().entries.length!==0)return fail('unverified-pristine-theater-hill');
 const trees=input.institution&&site.biome==='snow'?
   (probes.length?planSnowTreeClearance(world,site,{probes,reservedAt}):{ok:true,groups:[],cells:[]}):input.institution&&site.biome==='temperate'?
   planVerifiedOrdinaryTemperateGroves(world,{site,contract,pose,probes,reservedAt,current,groveActionBoundary:input.groveActionBoundary}):input.institution&&site.biome==='mountain'?planInstitutionMountainTrees(world,site,probes,reservedAt,current):planGeneratedTreeClearance(world,{probes,reservedAt,biome:site.biome});
 if(!trees.ok)return trees;
 const treeView=generatedTreeClearanceView(world,trees.cells);
 const excavation=input.institution?planInstitutionHillCuts(treeView,{x,y,z,width,depth,height:h,reservedAt,current,groveProofs:trees.proofs??[],biome:site.biome}):{ok:true,cuts:[]};
 if(!excavation.ok)return excavation;
 // Both operations are proved independently against the original draft.
 // Project the disjoint removals together, retaining tree provenance for
 // additive support. Excavated ground is never an authorized fill target.
 const view=excavation.cuts.length?generatedTreeClearanceView(world,[...trees.cells,...excavation.cuts]):treeView;
 const cleared=new Map(trees.cells.map(e=>[key(e.at),e.material]));
 const brush=planPrestigeHillBrush({scope:{...scope,beforeSha256},biome:site.biome,footprint:{min:[x,z],max:[x+width,z+depth]},
   padY:y-1,clearHeight:h,current,
   readCell(a,b,c){const id=view.get(a,b,c);return {id,kind:id===76||view.getPack2State(a,b,c)?.id===76?'water':
     reservedAt(a,b,c)!==false?'protected':id===BLOCK.AIR?'empty':(isCandidateGeologyMaterial(id)||site.biome==='mountain'&&mountainV8Material(id)?.terrain===true||id===BLOCK.ORE&&(b<y-1&&world.get(a,b,c)===id&&world.base.naturalAndLandmarkBlock(a,b,c)===id||b===y-1&&isVerifiedOrdinaryHillOreBearing(world,[a,b,c],{reservedAt})))&&collides(view,a+.5,b+.99,c+.5)?'solid':'protected'};},
   inspectFill(a,b,c){const at=[a,b,c],id=world.get(...at);if(id!==BLOCK.AIR&&cleared.get(key(at))!==id)return 'protected';
     const plain=site.biome==='snow'?inspectSnowHillFillCell(view,at,{reservedAt}):inspectTerrainPreparationCell(view,at,'fill',{reservedAt});
     const grove=plain.reason==='district-feature'&&trees.proofs?.find(p=>p.has(key(plain.at)));
     return plain.ok||Boolean(grove&&grove.inspectFill(at).ok)||inspectPrestigeOrdinaryCaveFill(view,at,{reservedAt}).ok?'clear':'protected';}});
 if(!brush.ok)return brush;
 if(!brush.edits.length&&!excavation.cuts.length||brush.edits.length+trees.cells.length+excavation.cuts.length>maxPrestigeBrushEdits)return fail('invalid-theater-hill-work');
 let merchantGrade,institutionGrade,raised=prestigeBearingGapView(view,brush.edits.map(e=>({at:e.at,fill:e.state.id})));
 if(input.merchant){
   const grade=planMerchantExteriorRamps(world,raised,site,{pose,contract,reservedAt,current,existingFills:brush.edits});
   if(!grade.ok)return grade;
   if(brush.edits.length+excavation.cuts.length+trees.cells.length+grade.rows.length>maxPrestigeBrushEdits)return fail('merchant-road-grade-budget');
   brush.edits.push(...grade.rows);raised=grade.view;merchantGrade={courses:grade.courses,addedRows:grade.rows.length};
 }
 if(input.institution&&input.autoExteriorRamp&&!input.merchant){
   const grade=gradeDownhillApproach(world,raised,site,{pose,contract,reservedAt,current,existingFills:brush.edits},treeView);
   if(grade.ok&&grade.rows.length&&brush.edits.length+excavation.cuts.length+trees.cells.length+grade.rows.length<=maxPrestigeBrushEdits){
     brush.edits.push(...grade.rows);raised=grade.view;institutionGrade={courses:grade.courses,addedRows:grade.rows.length};
   }
 } if(input.exteriorGrade){
   const {course,facing}=input.exteriorGrade,entry=contract.entrances[0];
   const [ex,ez]=orientFoundationContact(entry.at[0],entry.at[2],w,d,pose.turns);
   const expectedFacing=['north','east','south','west'][pose.turns];
   const [sx,sy,sz]=course[0]??[];
   const edge=facing==='north'?sz===z&&sx===x+ex:facing==='east'?sx===x+width-1&&sz===z+ez:
     facing==='south'?sz===z+depth-1&&sx===x+ex:facing==='west'&&sx===x&&sz===z+ez;
   if(facing!==expectedFacing||!edge||sy!==y)return fail('unmatched-institution-road-threshold');
   const grade=planInstitutionExteriorGrade(world,raised,site,{course,facing,reservedAt,current,existingFills:brush.edits});
   if(!grade.ok)return grade;
   if(brush.edits.length+excavation.cuts.length+trees.cells.length+grade.rows.length>maxPrestigeBrushEdits)return fail('institution-grade-budget');
   const {proofs:localProofs,...serializableTrees}=trees;return {ok:true,rows:{trees:serializableTrees,cuts:excavation.cuts,brush:{...brush,edits:[...brush.edits,...grade.rows]},roadCourse:course},view:grade.view};
 }
 const {proofs:localProofs,...serializableTrees}=trees;return {ok:true,rows:{trees:serializableTrees,brush,...(input.institution&&{cuts:excavation.cuts}),...(merchantGrade&&{merchantGrade}),...(institutionGrade&&{institutionGrade})},view:raised};
}

// Only an exact registered bakery or reviewed merchant can use the west-facing paired-door lane.
function westBakeryPair(contract, pose) {
 return pose.turns === 0 && contract.entrances[0]?.facing === 'west' && [...villageBakeries,...reviewedButchers(),...northPetHills()].some(row =>
   row.canonicalId === contract.canonicalId && row.sourceVersion === contract.sourceVersion &&
   js(row.contractDimensions) === js(contract.dimensions) && js(row.paired?.entrances) === js(contract.entrances));
}

// The exact arcade has lanes on all four boundaries. Other door lanes keep their registered direction.
const arcadeNormals={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
function hillLaneVector(dx,dz,facing,arcade){
 if(arcade)return arcadeNormals[facing];
 return facing==='south'?[-dx,-dz]:[dx,dz];
}
export function ordinaryTheaterHillDoorLanes(contract,pose){
 const doors=contract?.entrances,origin=pose?.origin,[w,,d]=contract?.dimensions??[];
 const arcade=contract?.canonicalId==='r2:bank:enchanted-forest:small:02';
 if(arcade&&!(pose?.turns===0&&fableApproach(contract)))return null;
 const stockBarn=Array.isArray(doors)&&doors.length>=2&&doors.length<=8&&contract?.canonicalId?.includes(':farm-barn:')&&exactHearthHillPolicies().some(p=>p.canonicalId===contract.canonicalId&&p.sourceVersion===contract.sourceVersion)&&doors.every(q=>q.road===true&&q.facing==='north'&&q.at?.[1]===1&&q.at?.[2]===1)&&new Set(doors.map(q=>q.at[0])).size===doors.length;
 if(!Array.isArray(doors)||(![1,2].includes(doors.length)&&!stockBarn&&!arcade)||!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isSafeInteger)||
    !Number.isSafeInteger(w)||!Number.isSafeInteger(d)||!contract.orientations?.includes(pose.turns)||
    !doors.every(q=>Array.isArray(q.at)&&q.at.length===3&&q.at.every(Number.isSafeInteger)))return null;
 // Bridgefrost has two separate north doors. Preserve both independent lanes.
 const bridgefrost = contract.canonicalId === 'r1:greenhouse:snow:large:001' && pose.turns === 0 &&
   originalInventoryInspections.some(row => row.canonicalId === contract.canonicalId && row.sourceVersion === contract.sourceVersion) &&
   js(contract.dimensions) === '[35,21,41]' && js(contract.orientations) === '[0]' &&
   js(contract.surfaceKinds) === '["snow"]' && contract.foundations?.length === 968 &&
   contract.setbacks === 1 && contract.maxFoundationDepth === 4 && contract.maxSurfaceRise === 4 &&
   contract.maxFoundationCells === 3872 &&
   js(doors) === js([6,28].map(x => ({at:[x,1,1], facing:'north', road:true})));
 if(doors.length===2&&!stockBarn&&!bridgefrost){const [a,b]=doors.map(q=>q.at);
  const adjacent=a[1]===b[1]&&a[2]===b[2]&&Math.abs(a[0]-b[0])===1&&doors.every(q=>!q.facing||q.facing==='north');
  const opposite=contract.canonicalId?.startsWith('r3:gatehouse:')&&doors.every(q=>q.road===true)&&a[1]===b[1]&&a[0]===b[0]&&
   doors.some(q=>q.at[2]===0&&q.facing==='north')&&doors.some(q=>q.at[2]===d-1&&q.facing==='south');
  if(!adjacent&&!opposite&&!westBakeryPair(contract,pose)&&!(pose.turns===0&&eldercoinApproach(contract)))return null;
 }
 const [dx,dz]=westBakeryPair(contract,pose)?[-1,0]:[[0,-1],[1,0],[0,1],[-1,0]][pose.turns]??[];if(!Number.isSafeInteger(dx)||!Number.isSafeInteger(dz))return null;
 const [x,,z]=origin,lanes=new Set();
 for(const {at:[u,,v],facing} of doors){
   const [a,b]=orientFoundationContact(u,v,w,d,pose.turns),[fx,fz]=hillLaneVector(dx,dz,facing,arcade);
   for(let i=1;i<=8;i++)lanes.add([x+a+fx*i,z+b+fz*i].join(','));
 }
 return lanes;
}
/** Only a cell that can intersect the exact institution envelope may seed a
 * tree-removal proof. Road lanes can rise at most one step per column from
 * their authored door; the stock routed body/head check remains authoritative. */
export function ordinaryInstitutionHillProbeCeiling(contract,pose,x,z) {
 const lanes=ordinaryTheaterHillDoorLanes(contract,pose);
 if(!lanes||!Number.isSafeInteger(x)||!Number.isSafeInteger(z))return null;
 const [ox,oy,oz]=pose.origin,[w,h,d]=contract.dimensions;
 if(!Number.isSafeInteger(h)||h<1)return null;
 const [width,depth]=pose.turns%2?[d,w]:[w,d];
 if(x>=ox-1&&x<=ox+width&&z>=oz-1&&z<=oz+depth)return Math.min(PHYSICAL_MAX_Y,oy+h-1);
 if(!lanes.has(key([x,z])))return null;
 const [dx,dz]=westBakeryPair(contract,pose)?[-1,0]:[[0,-1],[1,0],[0,1],[-1,0]][pose.turns];
 // ordinaryTheaterHillDoorLanes authenticated this exact contract above.
 const arcade=contract.canonicalId==='r2:bank:enchanted-forest:small:02';
 let top=-Infinity;
 for(const {at:[a,y,b],facing} of contract.entrances){
  const [ex,ez]=orientFoundationContact(a,b,w,d,pose.turns),rx=x-ox-ex,rz=z-oz-ez;
  const [fx,fz]=hillLaneVector(dx,dz,facing,arcade),steps=rx*fx+rz*fz;
  if(steps<1||steps>8||rx!==steps*fx||rz!==steps*fz)continue;
  top=Math.max(top,Math.floor(oy+y+steps+BODY_HEIGHT-.000001));
 }
 return Number.isFinite(top)?Math.min(PHYSICAL_MAX_Y,top):null;
}

/** Read only the highest actual obstruction inside that envelope. Non-tree
 * water/structure is not altered or peeled away: normal terrain/road proof
 * still observes it. Overhead leaves do not infer or claim any owner. */
export function readOrdinaryInstitutionHillTreeProbe(world,biome,contract,pose,x,z) {
 const hi=ordinaryInstitutionHillProbeCeiling(contract,pose,x,z);
 if(hi===null)return null;
 for(let y=hi;y>=0;y--){
  if(world.get(x,y,z)===BLOCK.AIR)continue;
  return isOrdinaryInstitutionHillTreeContact(world,biome,x,y,z)?[x,y,z]:null;
 }
 return null;
}
/** This read-only proof does not survive serialization; original bytes and whole
 * terrain source are independently checked on the eventual pristine draft. */
// Tall Forest institutions may intersect two separate tree crowns in one column.
// A single top probe clears the upper tree but leaves the lower crown. Collect
// one actual tree contact per contiguous run inside the same authored envelope.
// Whole-tree provenance, district protection, overlap and budget still govern.
export function readOrdinaryInstitutionHillTreeProbes(world,biome,contract,pose,x,z){
 if(biome!=='enchanted-forest'){
   const first=readOrdinaryInstitutionHillTreeProbe(world,biome,contract,pose,x,z);
   return first?[first]:[];
 }
 const hi=ordinaryInstitutionHillProbeCeiling(contract,pose,x,z);
 if(hi===null)return [];
 // The additive platform can meet another tree below its top. Read the
 // exposed column down through the support band too. A non-tree cap ends
 // this search, so a hidden cell cannot nominate an unrelated clearance.
 const low=Math.max(0,pose.origin[1]-11),out=[];
 let previousTree=false;
 for(let y=hi;y>=low;y--){
   const id=world.get(x,y,z);
   if(id===BLOCK.AIR){previousTree=false;continue;}
   if(!isForestCanopyClearanceMaterial(id,world,x,y,z))break;
   if(!previousTree)out.push([x,y,z]);
   previousTree=true;
 }
 return out;
}

export function prepareOrdinaryTheaterHill(world,input){return prepareHill(world,input,false);}
function prepareHill(world,input,institution,merchantSource){
 const {scope,before,site,pose,contract,probes,reservedAt,current}=input??{};
 if(!scope||scope.site!==site?.id||scope.generator!=='mythwrought-world-ascension-v120'||typeof before!=='string'||
    !Array.isArray(pose?.origin)||pose.origin.length!==3||!pose.origin.every(Number.isSafeInteger)||
    !contract?.orientations?.includes(pose.turns)||!Array.isArray(probes)||
    typeof reservedAt!=='function'||typeof current!=='function')return fail('invalid-theater-hill-receipt');
 const [x,,z]=pose.origin,[w,,d]=contract.dimensions,[width,depth]=pose.turns%2?[d,w]:[w,d];
 const mountainMerchant=merchantSource?.biome==="mountain";
 const lanes=mountainMerchant?new Set():ordinaryTheaterHillDoorLanes(contract,pose);
 if(mountainMerchant?probes.some(at=>!mountainMerchantContactInScope(site,merchantSource,contract,[x,z],at)):!lanes||probes.some(at=>!Array.isArray(at)||at.length!==3||
   !at.every(Number.isSafeInteger)||institution&&(ordinaryInstitutionHillProbeCeiling(contract,pose,at[0],at[2])??-Infinity)<at[1]||!lanes.has([at[0],at[2]].join(','))&&
   !(at[0]>=x-1&&at[0]<x+width+1&&at[2]>=z-1&&at[2]<z+depth+1)))return fail('unrelated-theater-hill-canopy');
 const selected={...structuredClone({scope,before,site,pose,contract,probes,beforeSha256:input.beforeSha256,exteriorGrade:institution?input.exteriorGrade:undefined,autoExteriorRamp:institution&&input.autoExteriorRamp===true}),reservedAt,current,institution,merchant:Boolean(merchantSource),...(institution&&site.biome==='temperate'&&input.groveActionBoundary!==undefined&&{groveActionBoundary:{center:structuredClone(input.groveActionBoundary?.center),reach:input.groveActionBoundary?.reach,independentReservedAt:input.groveActionBoundary?.independentReservedAt}})};
 const r=derive(world,selected);if(!r.ok)return r;
 const proof=Object.freeze({schema:'ordinary-theater-native-hill-v1'});
 issued.set(proof,{input:selected,rows:js(r.rows)});
 return {ok:true,proof,view:r.view,rows:structuredClone(r.rows)};
}
export function rederiveOrdinaryTheaterHill(proof,world,{before,site,pose,contract}){
 const row=issued.get(proof);
 if(!row||row.input.before!==before||js(row.input.site)!==js(site)||js(row.input.pose)!==js(pose)||js(row.input.contract)!==js(contract))return null;
 const fresh=derive(world,row.input);
 return fresh.ok&&js(fresh.rows)===row.rows?fresh.rows:null;
}

// Institution receipts are distinct from theater receipts and cannot be serialized.
// The stock authored contract is reconstructed before any terrain is inspected.
const institutionIssued=new WeakMap();
// Pinned compiled-cell source version and exact full authenticated payload digest; no shape or authoring bypass.
const compiledInstitutionPayloads=new Map([['r4:schoolhouse:enchanted-forest:small:02|bf5a68b04d66ad6a4e4d1edcce320ca58111b8ec89344642ffa25480c3a6ddc1','a8c6423095154ea956dabfe38809b9e30ccc958e0cfab4db07b87decde40672f']]);
export const compiledInstitutionPayloadSha256=(id,version)=>compiledInstitutionPayloads.get(id+'|'+version)??null;
export async function authorizeOrdinaryInstitutionHill(site,blueprint,contract){
 if(!supportsOrdinaryInstitutionHillSite(site,contract)||!supportsOrdinaryInstitutionHillBiome(site.biome)||
    blueprint?.biome!==site.biome||!contract||!(/^[a-f0-9]{64}$/).test(contract.sourceVersion))return null;
 const serialized=js(blueprint), expectedContract=js(contract);
 try{
  const townTailor=registeredTownTailorHillSource(site,contract);
  if(townTailor){
    const digest=async s=>[...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
    if(blueprint.id!==townTailor.canonicalId||blueprint.category!=='tailor'||await digest(serialized)!==(townTailor.payloadSha256??townTailor.sourceVersion)||await digest(expectedContract)!==townTailor.placementSha256||!await prepareReviewedGeneralStore(blueprint,contract.sourceVersion)||serialized!==js(blueprint)||expectedContract!==js(contract))return null;
    return {source:serialized,contract:expectedContract};
  }
  const source=JSON.parse(serialized), exactStable=exactHearthHillPolicies().find(p=>p.placementContractSha256&&p.canonicalId===contract.canonicalId&&p.sourceVersion===contract.sourceVersion&&(p.settlement??'village')===site.classification&&p.canonicalId.split(':')[2]===site.biome);
  // The trade receiver already authenticates the paired bank doors. Only the
  // matching settlement, physical contract and original payload can issue a hill.
  const bank=bankSource(contract);
  if(bank){
    if(site.classification!==(bank.size==='large'?'town':'village')||
       (!bankHillSource(contract)&&site.biome!=='mountain')||bank.biome!==site.biome||
       source.category!=='bank'||source.id!==bank.canonicalId||!allowsNewAlphaBuilding(contract))return null;
    const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),
      b=>b.toString(16).padStart(2,'0')).join('');
    if(await digest(serialized)!==bank.sourceVersion||await digest(expectedContract)!==bank.placementSha256||
       serialized!==js(blueprint)||expectedContract!==js(contract))return null;
    return {source:serialized,contract:expectedContract};
  }
  if(exactStable?.category==='pet-shop'&&!await prepareReviewedGeneralStore(blueprint,contract.sourceVersion))return null;
  if(exactStable){const digest=async s=>[...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');return source.id===contract.canonicalId&&['stable','inn','farm-barn','greenhouse','butcher','bookshop','bakery','bathhouse','tavern','pet-shop'].includes(source.category)&&source.category===exactStable.canonicalId.split(':')[1]&&allowsNewAlphaBuilding(contract)&&await digest(serialized)===(exactStable.payloadSha256??contract.sourceVersion)&&await digest(expectedContract)===exactStable.placementContractSha256&&serialized===js(blueprint)&&expectedContract===js(contract)?{source:serialized,contract:expectedContract}:null;}
  const gate=deriveOriginalGatehouseGate(source,contract.sourceVersion);
  const lookout=lookoutSources.find(s=>s.canonicalId===source.id&&s.sourceVersion===contract.sourceVersion&&s.biome===site.biome&&s.settlement===site.classification);
  const townForge=registeredTownForgeHillPolicy(site,contract);
  if(townForge){
   const digest=async text=>[...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');
   if(source.type!=='blacksmith'||source.id!==(townForge.producerId??townForge.canonicalId)||await digest(serialized)!==townForge.sourceVersion||await digest(expectedContract)!==townForge.placementContractSha256)return null;
  }
  const craft = Boolean(townForge)||allowsNewAlphaBuilding(contract) && matchesModuleProducer(contract, source.id) &&
    [...villageLumberyards, ...materialWorkshops, ...armorers, ...smallForgeCandidates.filter(r => r.classification === 'village')].some(r =>
      r.classification === site.classification && r.canonicalId === contract.canonicalId &&
      r.sourceVersion === contract.sourceVersion && r.biome === site.biome);
  const barracks=site.classification==='village'&&allowsNewAlphaBuilding(contract)&&smallBarracksSource(source.id,contract.sourceVersion,site.biome);
   const workshopFamily=[...stonemasons,...materialWorkshops].find(r=>r.canonicalId===contract.canonicalId);
   if(workshopFamily){
    const registered=[...stonemasons,...materialWorkshops].find(r=>r.canonicalId===contract.canonicalId&&r.sourceVersion===contract.sourceVersion&&r.classification===site.classification&&r.biome===site.biome&&r.turns===0);
    const digest=async text=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');
    if(!registered||!allowsNewAlphaBuilding(contract)||js(contract.orientations)!=='[0]'||!matchesModuleProducer(contract,source.id)||source.type!==registered.occupation||await digest(serialized)!==registered.sourceVersion||await digest(expectedContract)!==registered.placementContractSha256)return null;
   }
  const mason=source.type==='stonemason' && exactTownMasonHill(site,contract) &&
    matchesModuleProducer(contract,source.id) && allowsNewAlphaBuilding(contract);
  const original=mason||gate||lookout||craft||barracks?originalModulePlacement(source,contract.sourceVersion,site.biome):originalInstitutionPlacement(source,contract.sourceVersion).placement;
  if(Object.keys(original).some(k=>k!=='orientations'&&js(original[k])!==js(contract[k]))||
     !Array.isArray(contract.orientations)||!contract.orientations.length||
     js(contract.orientations)!==js(original.orientations.filter(turn=>contract.orientations.includes(turn))))return null;
  const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(serialized));
  const hash=[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
  return (hash===original.sourceVersion||compiledInstitutionPayloadSha256(blueprint.id,original.sourceVersion)===hash)&&expectedContract===js(contract)&&serialized===js(blueprint)
   ?{source:serialized,contract:expectedContract}:null;
 }catch{return null;}
}
export async function prepareOrdinaryInstitutionHill(world,input){
 const {site,blueprint,contract}=input??{};
 const binding=await authorizeOrdinaryInstitutionHill(site,blueprint,contract);
 if(!binding)return fail('unverified-original-institution-source');
 const outcome=prepareHill(world,input,true);
 if(!outcome.ok)return outcome;
 const proof=Object.freeze({schema:'ordinary-institution-native-hill-v1'});
 institutionIssued.set(proof,{binding,terrain:outcome.proof});
 return {...outcome,proof};
}
export function rederiveOrdinaryInstitutionHill(proof,world,{blueprint,...expected}){
 const entry=institutionIssued.get(proof);
 if(!entry||entry.binding.source!==js(blueprint)||entry.binding.contract!==js(expected.contract))return null;
 return rederiveOrdinaryTheaterHill(entry.terrain,world,expected);
}
// Read-only road grades are literal coordinates on one exterior ray. Nothing
// here installs road or issues a paving token.
export function planInstitutionExteriorGrade(world,view,site,options){
 return gradeInstitutionTreads(world,view,site,options,world);
}
function gradeInstitutionTreads(world,view,site,{course,facing,reservedAt,current,existingFills=[]},cleared){
 const delta={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[facing];
 if(!delta||!supportsOrdinaryInstitutionHillBiome(site?.biome)||!Array.isArray(course)||course.length<3||course.length>9||
    typeof reservedAt!=='function'||typeof current!=='function'||course.some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isSafeInteger)))
   return fail('invalid-institution-exterior-grade');
 const owned=new Map(existingFills.map(r=>[key(r.at),r]));
 const rows=[],wet=new Map(),[surface,subsoil]=({desert:[257,258],mountain:[402,400],snow:[272,278],temperate:[1,3],'enchanted-forest':[405,403]})[site.biome];
 for(let i=1;i<course.length;i++){
   const [x,feet,z]=course[i],prior=course[i-1],at=[x,feet-1,z];
   if(!current()||x-prior[0]!==delta[0]||z-prior[2]!==delta[1]||Math.abs(feet-prior[1])>1||reservedAt(...at)!==false)
     return fail('reserved-or-discontinuous-institution-grade',at);
   for(let a=x-1;a<=x+1;a++)for(let c=z-1;c<=z+1;c++){
     const k=key([a,c,feet-11]);
     if(!wet.has(k)){
       let unsafe=false;
       for(let y=feet-11;y<=PHYSICAL_MAX_Y;y++){
         const id=world.get(a,y,c);
         if(!Number.isSafeInteger(id)||id===76||world.getPack2State?.(a,y,c)?.id===76){unsafe=true;break;}
       }
       wet.set(k,unsafe);
     }
     if(wet.get(k))return fail('institution-road-water-halo',at);
   }
   if(i===course.length-1){
     const natural=readSettlementPlotBearing(world,x,z,site.biome);
     if(!natural||natural.water||natural.topY!==at[1]||view.get(...at)!==natural.id||settlementCellProtected(world,...at))
       return fail('missing-natural-institution-outlet',at);
     continue;
   }
   // A verified whole-tree removal can expose an intermediate tread.
   // Water, natural supports and the final outlet always use the raw world.
   if(cleared.get(...at)!==BLOCK.AIR)return fail('institution-road-would-overwrite',at);
   let ground;
   for(let y=feet-2;y>=feet-11;y--){
     const id=cleared.get(x,y,z);
     if(id===BLOCK.AIR)continue;
     const below=world.get(x,y-1,z),solid=id=>isCandidateGeologyMaterial(id)||site.biome==='mountain'&&mountainV8Material(id)?.terrain===true;
     if(!solid(id)||!solid(below)||reservedAt(x,y,z)!==false||settlementCellProtected(world,x,y,z)||
        reservedAt(x,y-1,z)!==false||settlementCellProtected(world,x,y-1,z))
       return fail('missing-grounded-institution-road',at);
     ground=y;break;
   }
   if(ground===undefined)return fail('institution-road-fill-depth',at);
   for(let y=ground+1;y<feet;y++){
     const at=[x,y,z];
     const id=y===feet-1?surface:subsoil, existing=owned.get(key(at));
     if(view.get(...at)!==BLOCK.AIR){
       if(existing?.prior===BLOCK.AIR&&[surface,subsoil].includes(existing.state.id)&&view.get(...at)===existing.state.id)continue;
       return fail('institution-road-foreign-projection',at);
     }
     const standard=site.biome==='snow'?inspectSnowHillFillCell(cleared,at,{reservedAt}):inspectTerrainPreparationCell(cleared,at,'fill',{reservedAt});
     const check=standard.ok?standard:inspectPrestigeOrdinaryCaveFill(cleared,at,{reservedAt});
     if(!check.ok)return fail(check.reason,check.at??at);
     rows.push({at,prior:BLOCK.AIR,state:{id:y===feet-1?surface:subsoil,rotation:0}});
   }
 }
 const projected=prestigeBearingGapView(view,rows.map(({at,state})=>({at,fill:state.id})));
 if(!verifyPavedVillageConnections(projected,[course]).ok)return fail('institution-road-projected-walk-refused');
 return {ok:true,rows,view:projected};
}
// Source-bound merchant hill. Arithmetic only nominates a pad; every actual
// cut/fill, original physical cell and natural support still passes stock derive.
export function chooseMerchantHillBase({low,high}={}){
 if(!Number.isSafeInteger(low)||!Number.isSafeInteger(high)||low>high)return null;
 const baseY=Math.max(low+1,high-4),padY=baseY-1;
 return high-padY<=5&&padY-low<=10?{baseY,padY,maxCut:Math.max(0,high-padY),maxFill:Math.max(0,padY-low)}:null;
}
// Existing Mountain/Temperate scope is unchanged. Forest is admitted only for an exact
// registered Village potion merchant with the stock north public lane at turn zero.
export function supportsOrdinaryMerchantHillSource(site,source,turns){
 if(!source||site?.biome!==source.biome)return false;
 // Registered Snow Town magic and Forest Town large potion retail, using authenticated original public doors.
 if(site.classification==='town'){
  if(!['snow','enchanted-forest'].includes(site.biome)||turns!==0)return false;
  const row=generalStoreSources.find(r=>r.canonicalId===source.canonicalId&&r.sourceVersion===source.sourceVersion&&r.placementSha256===source.placementSha256);
  if(!row||row.biome!==site.biome||row.settlement!=='town'||(row.occupation??'shopkeeper')!=='shopkeeper'||!row.stockPolicyRevision)return false;
  if(site.biome==='snow'?(row.category!=='magic-shop'||row.itemId!=='artifice:material:frontier-cliff-light-dust'):(row.category!=='potion-shop'||row.size!=='large'||source.size!==row.size||row.itemId!=='artifice:material:frontier-meadow-dawn-dew'||!row.paired?.entrances))return false;
  if(js([source.biome,source.settlement,source.category,source.occupation,source.stockPolicyRevision,source.itemId,source.frontWing,source.entrance,source.paired?.entrances])!==js([row.biome,row.settlement,row.category,row.occupation,row.stockPolicyRevision,row.itemId,row.frontWing,row.entrance,row.paired?.entrances]))return false;
  const doors=row.paired?.entrances??((row.frontWing??'north')==='north'&&row.entrance?.[2]===0?[{at:row.entrance,facing:'north',road:true}]:null);
  return Array.isArray(doors)&&[1,2].includes(doors.length)&&doors.every(d=>d.road===true&&d.facing==='north'&&d.at?.length===3&&d.at.every(Number.isSafeInteger))&&
   (doors.length===1||doors[0].at[1]===doors[1].at[1]&&doors[0].at[2]===doors[1].at[2]&&Math.abs(doors[0].at[0]-doors[1].at[0])===1);
 }
 if(site.classification!=='village')return false;
 if(['mountain','temperate'].includes(source.biome))return true;
 if(turns!==0||!['snow','enchanted-forest'].includes(source.biome))return false;
 const row=generalStoreSources.find(r=>r.canonicalId===source.canonicalId&&r.sourceVersion===source.sourceVersion&&r.placementSha256===source.placementSha256);
 // A Snow tailor enters the same stock issuer; no terrain permission changes.
 // Bind a real registered tailor, approved stock policy, and original north door(s).
 if(source.biome==='snow'){
  const frostmist=row?.canonicalId==='r2:potion-shop:snow:small:02'&&
   row.sourceVersion==='2ac6c77567d189fa4d1ee0ae6534c046e1a310069d897f06ea67a0993660d120'&&
   row.placementSha256==='0f0dd31ab2cde8d063253c8aeb7762406f7fbfb411ce8975ac19fd5cd152ef98'&&
   row.category==='potion-shop'&&(row.occupation??'shopkeeper')==='shopkeeper'&&
   row.stockPolicyRevision==='adventure:ad6:frostmist-daily-v1'&&row.itemId==='artifice:material:frontier-meadow-dawn-dew';
  const tailor=row?.category==='tailor'&&row.occupation==='tailor';
  if(!row||row.biome!==site.biome||!(tailor||frostmist)||(row.settlement??'village')!=='village'||!row.stockPolicyRevision||!row.itemId)return false;
  if(js([source.category,source.occupation,source.stockPolicyRevision,source.itemId,source.frontWing,source.entrance,source.paired?.entrances])!==js([row.category,row.occupation,row.stockPolicyRevision,row.itemId,row.frontWing,row.entrance,row.paired?.entrances]))return false;
  const doors=row.paired?.entrances??(row.frontWing==='north'&&row.entrance?[{at:row.entrance,facing:row.frontWing,road:true}]:null);
  return Array.isArray(doors)&&[1,2].includes(doors.length)&&doors.every(d=>d.road===true&&d.facing==='north'&&d.at?.length===3&&d.at.every(Number.isSafeInteger))&&
   (doors.length===1||doors[0].at[1]===doors[1].at[1]&&doors[0].at[2]===doors[1].at[2]&&Math.abs(doors[0].at[0]-doors[1].at[0])===1);
 }
 const forestMagic=row?.category==='magic-shop'&&row.itemId==='artifice:material:frontier-cliff-light-dust'&&
  row.canonicalId==='r2:magic-shop:enchanted-forest:medium:02'&&
  row.sourceVersion==='2dbbf010d52bfd646757fbca30ba9200a1db1922f7d7272283510c2370927602'&&
  row.placementSha256==='3d902aa2b01c1169844d8f7f166c9af8016d8515c579573fb1b7cda7aa4e8a5c'&&
  row.stockPolicyRevision==='adventure:ad6:moonspindle-daily-v1'&&
  js([source.category,source.occupation,source.stockPolicyRevision,source.itemId,source.paired?.entrances,source.settlement])===js([row.category,row.occupation,row.stockPolicyRevision,row.itemId,row.paired?.entrances,row.settlement]);
 if(!row||row.biome!==site.biome||(row.category!=='potion-shop'&&!forestMagic)||(row.settlement??'village')!=='village'||(row.occupation??'shopkeeper')!=='shopkeeper')return false;
 const doors=row.paired?.entrances;
 return Array.isArray(doors)&&[1,2].includes(doors.length)&&doors.every(d=>d.road===true&&d.facing==='north'&&d.at?.length===3&&d.at.every(Number.isSafeInteger))&&
   (doors.length===1||doors[0].at[1]===doors[1].at[1]&&doors[0].at[2]===doors[1].at[2]&&Math.abs(doors[0].at[0]-doors[1].at[0])===1);
}
const merchantIssued=new WeakMap();
export async function prepareOrdinaryMerchantHill(world,input){
 const {site,blueprint,contract}=input??{},source=generalStoreSources.find(s=>s.canonicalId===blueprint?.id&&s.sourceVersion===contract?.sourceVersion);
 if(!supportsOrdinaryMerchantHillSource(site,source,input?.pose?.turns)||!await prepareReviewedGeneralStore(blueprint,source.sourceVersion))return fail('unverified-original-merchant-source');
 const bytes=js(contract),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(bytes)))].map(v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==source.placementSha256||bytes!==js(contract)||input.exteriorGrade!==undefined)return fail('unverified-original-merchant-contract');
 const outcome=prepareHill(world,input,true,source);if(!outcome.ok)return outcome;
 const proof=Object.freeze({schema:'ordinary-merchant-native-hill-v1'});merchantIssued.set(proof,{source:js(blueprint),contract:bytes,terrain:outcome.proof});return {...outcome,proof};
}
export function rederiveOrdinaryMerchantHill(proof,world,{blueprint,...expected}){
 const entry=merchantIssued.get(proof);if(!entry||entry.source!==js(blueprint)||entry.contract!==js(expected.contract))return null;
 return rederiveOrdinaryTheaterHill(entry.terrain,world,expected);
}

/** Minimal additive height profile between immutable grounded endpoints.
 * Input is exact projected terrain, never an authority or a cut permit. */
export function merchantGradeProfile(columns){
 if(!Array.isArray(columns)||columns.length<3||columns.length>9||columns.some(c=>!Number.isSafeInteger(c.feet)||c.clear!==true))return null;
 const n=columns.length-1,a=columns[0].feet,b=columns[n].feet;
 if(Math.abs(a-b)>n)return null;
 const target=columns.map((c,i)=>Math.max(c.feet,a-i,b-(n-i),...columns.map((p,j)=>p.feet-Math.abs(i-j))));
 if(target[0]!==a||target[n]!==b||target.some((h,i)=>h-columns[i].feet>10||i>0&&Math.abs(h-target[i-1])>1))return null;
 return target;
}
/** Two actual original exterior rays may receive bounded, real AIR hill support.
 * The existing stock grade authorizer verifies the support, owner, water and
 * bidirectional physics. Neither source openings nor paver proof is changed. */
function planMerchantExteriorRamps(world,view,site,{pose,contract,reservedAt,current,existingFills}){
 const [x,y,z]=pose.origin,[w,,d]=contract.dimensions,dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]},rows=[],courses=[];
 let projected=view;
 for(const entry of contract.entrances){
  const [u,,v]=entry.at,dir=dirs[entry.facing];if(!dir||!current())return fail('unverified-merchant-road-direction');
  const [dx,dz]=dir,edge=entry.facing==='east'?[x+w,z+v]:entry.facing==='west'?[x-1,z+v]:entry.facing==='north'?[x+u,z-1]:[x+u,z+d];
  const cols=[];let chosen;
  for(let i=0;i<9;i++){
   const a=edge[0]+dx*i,b=edge[1]+dz*i,p=readSettlementPlotBearing(projected,a,b,site.biome),old=readSettlementPlotBearing(world,a,b,site.biome);
   if(!p||p.water||reservedAt(a,p.topY,b)!==false||settlementCellProtected(world,a,p.topY,b))break;
   cols.push({at:[a,p.topY+1,b],feet:p.topY+1,clear:true,old});
   if(i<2||!old||old.water||old.topY!==p.topY||old.id!==p.id)continue;
   const heights=merchantGradeProfile(cols);if(!heights)continue;
   if(heights.every((feet,j)=>feet===cols[j].feet)){chosen={ok:true,rows:[],view:projected,course:cols.map(c=>c.at)};break;}
   // Only the contiguous gap needing new support is sent to stock exterior
   // grade. Existing unchanged intermediates remain real grounded endpoints.
   let lo=1;while(lo<i&&heights[lo]===cols[lo].feet)lo++;
   let hi=i-1;while(hi>0&&heights[hi]===cols[hi].feet)hi--;
   if(lo>hi||hi>=i||lo<=0||heights.slice(lo,hi+1).some((h,j)=>h===cols[lo+j].feet))continue;
   const lane=cols.map((r,j)=>[r.at[0],heights[j],r.at[2]]),segment=lane.slice(lo-1,hi+2);
   const grade=planInstitutionExteriorGrade(world,projected,site,{course:segment,facing:entry.facing,reservedAt,current,existingFills:[...existingFills,...rows]});
   if(!grade.ok)continue;
   if(!verifyPavedVillageConnections(grade.view,[lane]).ok)continue;
   chosen={...grade,course:lane};break;
  }
  if(!chosen)return fail('no-supported-merchant-exterior-ramp',[edge[0],y,edge[1]]);
  rows.push(...chosen.rows);projected=chosen.view;courses.push(chosen.course);
 }
 if(!verifyPavedVillageConnections(projected,courses).ok)return fail('merchant-exterior-ramp-not-bidirectional');
 return {ok:true,rows,view:projected,courses};
}

/** Source-authenticated ordinary hill fallback: extend only a failed downhill
 * approach to an actual natural landing. No terrain mutation or broad waiver. */
export function planAutomaticInstitutionExteriorRamp(world,view,site,options){
 return gradeDownhillApproach(world,view,site,options,world);
}
function gradeDownhillApproach(world,view,site,{pose,contract,reservedAt,current,existingFills=[]},cleared){
 if(!contract?.orientations?.includes(pose?.turns))return fail('institution-auto-grade-unsupported-turn');
 let projected=view;const all=[],courses=[];
 const failures=[],approaches=inspectExactTradePlotApproaches(projected,site,contract,pose,{isReserved:()=>false,onApproachRefusal:r=>failures.push(r)});
 if(!approaches)return fail('institution-auto-grade-no-exact-approaches');
 for(const failure of failures){
  if(!current()||failure.reason!=='road-grade'||failure.fromY>=failure.previousY)return fail('institution-auto-grade-not-downhill',failure.at);
  const prior=failure.route.at(-1),[x,feet,z]=prior??[],delta={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[failure.anchor.facing];
  if(!delta||!prior)return fail('institution-auto-grade-no-previous-tread',failure.at);
  const start=readSettlementPlotBearing(projected,x,z,site.biome);
  if(!start||start.water||start.topY+1!==feet)return fail('institution-auto-grade-previous-tread-unverified',prior);
  const cols=[{at:prior,feet,clear:true}],dx=delta[0],dz=delta[1];let chosen;
  for(let i=1;i<=8&&current();i++){
   const a=x+dx*i,b=z+dz*i,p=readSettlementPlotBearing(projected,a,b,site.biome),old=readSettlementPlotBearing(world,a,b,site.biome);
   if(!p||p.water||reservedAt(a,p.topY,b)!==false||settlementCellProtected(world,a,p.topY,b))break;
   cols.push({at:[a,p.topY+1,b],feet:p.topY+1,clear:true});
   if(i<2||!old||old.water||old.topY!==p.topY||old.id!==p.id)continue;
   const heights=merchantGradeProfile(cols);
   if(!heights||heights.slice(1,-1).some((h,j)=>h===cols[j+1].feet))continue;
   const course=cols.map((c,j)=>[c.at[0],heights[j],c.at[2]]);
   const grade=gradeInstitutionTreads(world,projected,site,{course,facing:failure.anchor.facing,reservedAt,current,existingFills:[...existingFills,...all]},cleared);
   if(grade.ok){chosen={...grade,course};break;}
  }
  if(!chosen)return fail('institution-auto-grade-no-natural-landing',failure.at);
  projected=chosen.view;all.push(...chosen.rows);courses.push(chosen.course);
 }
 const after=inspectExactTradePlotApproaches(projected,site,contract,pose,{isReserved:()=>false});
 if(!after||after.some(a=>a.route.length<5)||!verifyPavedVillageConnections(projected,courses).ok)return fail('institution-auto-grade-still-unwalkable');
 return {ok:true,rows:all,view:projected,courses};
}

