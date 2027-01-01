import {ownerMask,nativeOwnerGeometry} from './prestige-owner-claims.mjs';
import {addTheaterHillChoice,rankTheaterHillChoices} from './theater-hill-choice.mjs';
import {keepLegacyGroveTree} from '../../src/manual-biomes/environment-v7.mjs';
import {sourcePairedRecess} from '../../src/civilization/deep-paired-recess.mjs';
import {highpassAuthoredPassage,highpassRecessCellBlocks} from '../../src/civilization/highpass-passage.mjs';
import {attachCanopyGateTreeReservation} from './prestige-canopy-gate-tree-volume.mjs';
import {discoverTemperateTheaterTreeContacts} from './nominate-temperate-theater-tree-contacts.mjs';
import {isGeneratedTreeCutRetryReason,planExactGeneratedTreeCutRetry} from './plan-exact-generated-tree-cut-retry.mjs';
import {planExactForestFillRetry} from './plan-exact-forest-fill-retry.mjs';
import {createPrestigeLotBudget,createFrontageTrancheBudget} from './prestige-lot-budget.mjs';
import {planPrestigeBearingGap,prestigeBearingGapView,readPrestigeOpenDryGround,rederivePrestigeBearingGaps} from '../../src/civilization/prestige-bearing-gap.mjs';
import {createGeneratedTreeBearingReader,planGeneratedTreeClearance,generatedTreeClearanceView,isSuppressedForestGrove,isForestCanopyClearanceMaterial} from '../../src/civilization/prestige-generated-trees.mjs';
import {createSnowTreeBearingReader,inspectPrestigeSnowBearing,planSnowTreeClearance} from '../../src/civilization/prestige-snow-bearing.mjs';
import {FourRegionWorld} from '../../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {planVoxelTree,TREE_VARIANTS} from '../../src/voxel-trees.mjs';
import {isCandidateGeologyMaterial} from '../../src/living-underworld/protected-entrance-envelope.mjs';
import {isOpenRecess,authoredBareRecessFacing} from './open-hearth-recess.mjs';
import {contractTurn,orientPrestigeContract} from './prestige-turn.mjs';
import {authoredCutDepth,clearOf,findHillWaysOut,findNaturalLane,meetsBrushRefusal} from './prestige-frontage-detour.mjs';
import assert from 'node:assert/strict';
import { prepareHearthVillagePlacement, prepareHearthTownPlacement } from '../../src/civilization/village-plot.mjs';
import { prepareSettlementMaterializer, mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { prepareVillageRoadPlacement, prepareTownRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { previewInitialHill } from './preview-initial-prestige-grade.mjs';
import { createHash } from 'node:crypto';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { PHYSICAL_MAX_Y } from '../../src/world-height.mjs';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { voxelLandmarksForChunk } from '../../src/voxel-landmarks.mjs';
import { BLOCK, baseBlock, terrainHeight, worldKey } from '../../src/voxel.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { preparePrestigeSettlement, prestigeProposalKind } from '../../src/civilization/settlement-prestige.mjs';
import { maxPrestigeTerrainCutDepth, prestigeFootprintCutBudget, prepareHillsideReceiver } from '../../src/civilization/settlement-hillside.mjs';
import { maxSettlementFootprintCuts } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { discoverProceduralSettlementSite, settlementBiomeAt, settlementCellProtected, settlementRegionAt,
  settlementRegionContains, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { retainDisjointTheaterGrove } from './theater-grove-selection.mjs';
import { inspectTemperateGrove, inspectTemperateGroveBatch } from '../../src/civilization/terrain-preparation-protection.mjs';
import { endpointConflict, pavingProtection } from '../../src/civilization/prestige-road-detour.mjs';
import { prepareCityRoad, prepareTownRoad, prepareVillageRoad } from '../../src/civilization/village-road.mjs';
import { verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { inspectForestTownCandidateReview,verifyForestTownCandidateStagePair,addHeldForestTownReservations } from './forest-town-candidate-receiver.mjs';
import { inspectDesertTownPassiveReview,verifyDesertTownPassiveStagePair } from './desert-town-passive-receiver.mjs';

const hash = obj => createHash('sha256').update(JSON.stringify(obj ?? null)).digest('hex');
const inRange = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;
const key = (x,z) => x + ',' + z;
const landmarks = ['court','rotunda','rotundaApproach','twinwood','canopyGate','archwood','fallenGiant'];

// A legacy Desert grove can be absent in the live v120 profile. Remove only
// its coarse XZ mask, never a voxel. Require the entire original seeded tree
// and a positive live provenance decision for every cell, including its roots.
function suppressedGrove(world, district, tree) {
  try {
    const base=world.base;
    if (!(world instanceof Pack2LiveWorld) || !(base instanceof FourRegionWorld) ||
        base.generationProfile?.generator!=='mythwrought-world-ascension-v120' ||
        base.authoredTerrain || base.seed!==world.seed || district.seed!==world.seed ||
        base.edits.size || world.edits.size || world.pack2Cells.size ||
        world.manual14Layer.world!==world || world.manual14Layer.size() ||
        world.pack3Runtime.size() || world.pack5Layer.snapshot().entries.length ||
        !TREE_VARIANTS.includes(tree.variant) || !district.trees.includes(tree) ||
        tree.blockCount!==tree.cells.length || tree.seed!==base.seed) return false;
    const fresh=planVoxelTree({seed:base.seed,get:(...at)=>base.legacyBlockAt(...at)},
      tree.origin[0],tree.origin[2],{variant:tree.variant,leafId:tree.leafId});
    if (!fresh || JSON.stringify(fresh.origin)!==JSON.stringify(tree.origin) ||
        JSON.stringify(fresh.cells)!==JSON.stringify(tree.cells)) return false;
    for (const [x,y,z,id] of fresh.cells) {
      const at=[x,y,z], legacy=base.legacyBlockAt(...at);
      const dungeon=world.ownsForgottenDepthsConstructionCell?.(...at);
      if (legacy!==BLOCK.AIR || baseBlock(x,y,z,base.seed)!==legacy || district.get(x,y,z,legacy)!==id ||
          FourRegionWorld.prototype.suppressesOrdinaryGroveCell.call(base,x,y,z,district,id)!==true ||
          settlementCellProtected(world,x,y,z) || world.getPack2State(x,y,z)!==null ||
          world.manual14Layer.supportsLegacyCell(at)!==false || world.pack5Layer.supportsLegacyCell(at)!==false ||
          (dungeon!==false && (dungeon!==undefined || world.forgottenDepthsSource))) return false;
      const live=world.get(...at);
      if (live!==base.naturalAndLandmarkBlock(...at) || !isCandidateGeologyMaterial(live)) return false;
    }
    return true;
  } catch { return false; }
}

export function snowLegacyGroveSuppressedByClimate(seed,tree) {
 return tree?.seed===seed&&Array.isArray(tree.origin)&&Array.isArray(tree.cells)&&
  settlementBiomeAt(tree.origin[0],tree.origin[2],seed)==='snow'&&!keepLegacyGroveTree(seed,tree);
}

/** Snow's strong climate source suppresses some legacy groves. Do
 * not equate missing cells with absence: require regenerated exact old rows
 * and the live stock source to expose no matching tree or other owner. */
export function suppressedSnowLegacyGrove(world,district,tree) {
 try {
  const base=world?.base;
  if(!(world instanceof Pack2LiveWorld)||!(base instanceof FourRegionWorld)||
     base.generationProfile?.generator!=='mythwrought-world-ascension-v120'||base.authoredTerrain||
     world.seed!==base.seed||district.seed!==base.seed||!district.trees.includes(tree)||
     !TREE_VARIANTS.includes(tree.variant)||tree.blockCount!==tree.cells.length||tree.seed!==base.seed||
     !snowLegacyGroveSuppressedByClimate(base.seed,tree)||
     base.edits.size||world.edits.size||world.pack2Cells.size||world.manual14Layer?.size()!==0||
     world.pack3Runtime?.size()!==0||world.pack5Layer?.snapshot().entries.length!==0)return false;
  const fresh=planVoxelTree({seed:base.seed,get:(...at)=>base.legacyBlockAt(...at)},tree.origin[0],tree.origin[2],
    {variant:tree.variant,leafId:tree.leafId});
  if(!fresh||JSON.stringify(fresh.origin)!==JSON.stringify(tree.origin)||JSON.stringify(fresh.cells)!==JSON.stringify(tree.cells))return false;
  for(const [x,y,z,id] of fresh.cells){
   const at=[x,y,z], legacy=base.legacyBlockAt(...at);
   if(legacy!==BLOCK.AIR||baseBlock(...at,base.seed)!==BLOCK.AIR||district.get(...at,legacy)!==id||
      district.trees.some(t=>t!==tree&&t.cells?.some(([a,b,c])=>a===x&&b===y&&c===z))||
      landmarks.some(k=>district[k]?.cells?.some(([a,b,c])=>a===x&&b===y&&c===z))||
      settlementBiomeAt(x,z,base.seed)!=='snow'||settlementCellProtected(world,...at)||world.getPack2State(...at)!==null||
      world.manual14Layer.supportsLegacyCell(at)!==false||world.pack5Layer.supportsLegacyCell(at)!==false)
      return false;
   const dungeon=world.ownsForgottenDepthsConstructionCell?.(...at);
   if(dungeon!==false&&(dungeon!==undefined||world.forgottenDepthsSource))return false;
   const live=world.get(...at);
   if(live===id||live!==base.naturalAndLandmarkBlock(...at)||
      live!==BLOCK.AIR&&!isCandidateGeologyMaterial(live))return false;
  }
  return true;
 }catch{return false;}
}

// Cheap conservative rejection only. A claimed district column cannot be a shortcut through an unseen crown.
export function claimedColumns(base, x0, z0, x1, z1, world, owners, released, suppressedLegacy=false, claimRecords) {
  const districts = new Set(), blocked = new Set();
  const claim = (x,z,why,record) => { const k=key(x,z); blocked.add(k); if (owners && owners.get(k)!=='landmark') owners.set(k,why);
    if(claimRecords){const rows=claimRecords.get(k)??[];if(!rows.some(r=>r.kind===record.kind&&r.plan===record.plan))rows.push(record);claimRecords.set(k,rows);} };
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) districts.add(base.liveDistrictAt(x,z));
  for (const district of districts) {
    if (!Array.isArray(district?.trees)) return null;
    for (const tree of district.trees) {
      if (!Array.isArray(tree?.cells)) return null;
      if (released?.has(String(tree.origin))) continue;
      if (suppressedLegacy && world?.base===base && isSuppressedForestGrove(base,district,tree)) continue;
      if (world && world.base===base && tree.cells.some(([a,,b])=>a>=x0&&a<=x1&&b>=z0&&b<=z1) &&
          (suppressedGrove(world,district,tree)||suppressedSnowLegacyGrove(world,district,tree))) continue;
      for (const [x,,z] of tree.cells) claim(x,z,'district-tree',{kind:'district-tree',plan:tree});
    }
    for (const kind of landmarks) {
      const plan=district[kind];if(!plan)continue;
      if (!Array.isArray(plan.cells)) return null;
      for (const [x,,z] of plan.cells) claim(x,z,'landmark',{kind,plan});
    }
  }
  // The older voxel landmark layer is distinct from district courts and trees.
  // Index only real, still-present authored landmark cells before lot ranking.
  // The stock receiver remains responsible for exact collision/protection checks.
  if(base instanceof FourRegionWorld)for(let cz=Math.floor(z0/16);cz<=Math.floor(z1/16);cz++)for(let cx=Math.floor(x0/16);cx<=Math.floor(x1/16);cx++){
    const shape=voxelLandmarksForChunk(cx,cz,base.seed,{heightAt:terrainHeight,baseAt:baseBlock,maxY:WORLD_MAX_Y,
      grass:BLOCK.GRASS,air:BLOCK.AIR,stone:BLOCK.STONE,wood:BLOCK.WOOD,crystal:BLOCK.CRYSTAL,ore:BLOCK.ORE});
    for(const [cell,id] of shape.blocks){const [x,y,z]=cell.split(',').map(Number);if(x<x0||x>x1||z<z0||z>z1)continue;
      if(base.legacyBlockAt(x,y,z)===id&&base.naturalAndLandmarkBlock(x,y,z)===id)claim(x,z,'landmark',{kind:'legacy-landmark'});}
  }
  return blocked;
}

// v120 Mountain Villages and reviewed Towns use the same source-owned legacy-grove suppression as Forest.
// This removes only the extinct seeded owner from the coarse mask; actual new
// conifers, named landmarks, water, saved owners and per-cell collision remain
// the native receiver's independent checks.
const mountainLegacyMask=site=>site.biome==='mountain'&&['village','town'].includes(site.classification);
const suppressedLegacyMask=site=>site.biome==='enchanted-forest'||mountainLegacyMask(site);
// Same district owners as reservedAt. This index can only exclude columns.
// Neither bearing, water nor height-dependent owner state is inferred here.
export function theaterReservationIndex(base,site,placement,radius,world,released) {
  const [x,,z]=site.center, [w,,d]=placement.dimensions;
  const extent=Math.ceil(Math.max(w,d)/2)+radius+placement.setbacks+8;
  // Desert retains its existing stricter live-grove proof; Forest and Mountain use exact source suppression.
  const owners=new Map(), claimed=claimedColumns(base,x-extent,z-extent,x+extent,z+extent,(site.biome==='desert'||site.biome==='snow'&&site.classification==='village'||suppressedLegacyMask(site))?world:undefined,owners,released,suppressedLegacyMask(site));
  if(!claimed)return null;
  const {regionX,regionZ}=settlementRegionAt(x,z);
  const reasons=new Map();
  const reasonAt=(a,b)=>{
    const k=key(a,b);
    if(!reasons.has(k))reasons.set(k,owners.get(k) ?? (!settlementRegionContains(regionX,regionZ,a,b) ? 'outside-region' :
      settlementBiomeAt(a,b,base.seed)!==site.biome ? 'outside-biome' : null));
    return reasons.get(k);
  };
  return {claimed,reasonAt,blockedXZ:(a,b)=>reasonAt(a,b)!==null};
}

// Read exactly the proven tree cells as air. Every other owner and reader stays live, and nothing is written.
export const treesCleared = (world,has) => {
  // Stable identity matters: the source-revision guard tracks collision callback
  // identity. Manufacturing a different bound function on every property read
  // made an untouched cleared-tree preview look stale before any bearing read.
  const methods=new Map(),read=(x,y,z)=>has(worldKey(x,y,z))?BLOCK.AIR:world.get(x,y,z);
  return new Proxy(world,{get(target,name) {
    if(name==='get')return read;
    const value=Reflect.get(target,name,target);
    if(typeof value!=='function')return value;
    const prior=methods.get(name);if(prior?.value===value)return prior.bound;
    const bound=value.bind(target);methods.set(name,{value,bound});return bound;
  }});
};

/** Developer proposals only. Caller supplies an authenticated source catalog, site, primary world with
 * mounted, empty construction owners. Reservations are read from that pristine world. Detached stages only.
 * Default path supports Hearths at turn zero or their contract's one proven turn. Frozen paired trade fixtures use the
 * ordinary plot owner. */
// Cheap owner/biome footprint survey only. A shortlist grants no build or road authority.
export async function rankResidentialTurns(world,site,contracts,bounds) {
  const radius=bounds.radius;
  assert(inRange(radius,48) && contracts.length && contracts.length<=4);
  const [cx,,cz]=site.center, {regionX,regionZ}=settlementRegionAt(cx,cz);
  const extent=radius+8+Math.max(...contracts.map(c=>Math.ceil(Math.max(c.dimensions[0],c.dimensions[2])/2)+c.setbacks));
  const hasGeneratedOwners=site.biome==='desert'||suppressedLegacyMask(site);
  const claimed=claimedColumns(world.base,cx-extent,cz-extent,cx+extent,cz+extent,hasGeneratedOwners?world:undefined,
    undefined,undefined,suppressedLegacyMask(site));
  if(!claimed)return [];
  const {theaterFootprintMask}=await import('./paired-theater-frontage.mjs');
  const seen=new Map(),blocked=(a,b)=>{
    const k=key(a,b);
    if(!seen.has(k))seen.set(k,claimed.has(k)||!settlementRegionContains(regionX,regionZ,a,b)||
      settlementBiomeAt(a,b,world.seed)!==site.biome);
    return seen.get(k);
  };
  const scores=[];
  for(const contract of contracts){
    const turn=contractTurn(contract),{w,d,column}=orientPrestigeContract(contract,turn);
    const mask=theaterFootprintMask(contract,site.center,radius,blocked);
    const x0=cx-Math.floor(w/2),z0=cz-Math.floor(d/2);
    const [a,b]=column(-1),[u,v]=column(-5);
    let open=0,outlets=0;
    for(let z=z0-radius;z<=z0+radius;z++)for(let x=x0-radius;x<=x0+radius;x++){
      if(bounds.exactOrigin&&(x!==bounds.exactOrigin[0]||z!==bounds.exactOrigin[2]))continue;
      if(mask.refuses(x,z,turn)||blocked(x+a,z+b))continue;
      open++;
      if(!blocked(x+u,z+v))outlets++;
    }
    scores.push({turn,open,outlets});
  }
  return scores.sort((a,b)=>b.outlets-a.outlets||b.open-a.open||a.turn-b.turn);
}

export async function planInitialPrestigeFrontage({ world, storage, site, catalog, source, beforeSha256,
  ownerSnapshot,ownerPairs,queueRevision,owners:preparedOwners,
  siteSha256, buildHearthsDoorSuccessor, bounds, pendingTheater, nativeUpperReview, inspectPriorRenderFailure, cityFirstRoad=false, forestTownCandidate, desertTownPassive, stageVillageHill=false, lotBudget=createPrestigeLotBudget(), onPhase, exactSourceLocalPrestige } = {}) {
  const { radius, maxColumns, targetScores, maxChecks } = bounds ?? {};
  const metrics = { poses:0, columns:0, bearingRequests:0, supported:0, scored:0, checks:0, waterColumns:0, refusals:{} };
  const refuse = state => ({ ok:false, state, metrics });
  const reject = reason => { metrics.refusals[reason] = (metrics.refusals[reason] ?? 0) + 1; };
  if (!inRange(radius,48) || !inRange(maxColumns,40960) || !inRange(targetScores,128) || !inRange(maxChecks,64))
    return refuse('invalid-bounds');
  const { canonicalId, sourceVersion, placementContractSha256 } = source ?? {};
  const seed = world?.seed, generator = world?.base?.generationProfile?.generator;
  const town = desertTownPassive ? inspectDesertTownPassiveReview(desertTownPassive,{world,site,catalog,source}) :
    forestTownCandidate ? inspectForestTownCandidateReview(forestTownCandidate,{world,site,catalog,source}) : null;
  const reviewedResidentialTown=Boolean(town&&desertTownPassive?.role==='residence');
  const reviewedPassiveTown=Boolean(town&&desertTownPassive?.role==='passive-public-access');
  if(desertTownPassive&&(!town||forestTownCandidate||cityFirstRoad||pendingTheater||nativeUpperReview||stageVillageHill&&!reviewedResidentialTown))
    return refuse('unverified-desert-town-passive');
  if(forestTownCandidate&&!town || town&&(cityFirstRoad||pendingTheater||nativeUpperReview||stageVillageHill&&!reviewedResidentialTown))return refuse('unverified-forest-town-candidate');
  if (typeof buildHearthsDoorSuccessor !== 'function' || !world?.base?.edits || !world?.edits || !world?.manual14Layer || !world.pack3Runtime || !world.pack5Layer ||
      !storage || world.base.authoredTerrain || generator !== 'mythwrought-world-ascension-v120' ||
      !Array.isArray(site?.center) || site.classification !== (town ? 'town' : cityFirstRoad ? 'city' : pendingTheater?.classification ?? 'village') || cityFirstRoad && (site.biome !== 'desert' || pendingTheater) || hash(site) !== siteSha256)
    return refuse('unverified-initial-owners-or-site');
  const owners=ownerMask(seed,{ownerSnapshot,ownerPairs,queueRevision,owners:preparedOwners});
  if(owners)metrics.ownerObservation=owners.stamp;
  const revision = createMobSourceRevision(world), epoch = revision();
  const read = () => readVillagePlacementSave(storage,seed,{includePack3:true});
  const before = read();
  const current = () => revision() === epoch && hash(read()) === beforeSha256 &&
    JSON.stringify(world.save()) === before.base[0] && !world.base.edits.size && !world.save().edits.length && !world.pack2Snapshot().cells.length;
  if (!current() || !['pack2','pack3','manual14','pack5'].every(k => before[k]?.length && before[k].every(v => v === null)))
    return refuse('changed-or-occupied-before-image');
  const [cx,,cz] = site.center, {regionX,regionZ} = settlementRegionAt(cx,cz) ?? {};
  if (!town && hash(discoverProceduralSettlementSite(world,regionX,regionZ)) !== siteSha256) return refuse('different-stock-site');
  let theater, entry = catalog?.get(canonicalId);
  if (pendingTheater) {
    const {theaterInputs} = await import('./paired-theater-frontage.mjs');
    theater = theaterInputs(pendingTheater,source,site);
    entry = theater.entry;
  }
  const contract = theater?.placement ?? entry?.placement;
  if (!contract || !allowsNewAlphaBuilding(entry) || !isSettlementSizeEligible(site.classification,entry.size) ||
      entry.biome !== site.biome || entry.canonicalId !== canonicalId || entry.sourceVersion !== sourceVersion || contract.canonicalId !== canonicalId ||
      contract.sourceVersion !== sourceVersion || hash(contract) !== placementContractSha256 ||
      (!theater && (!entry.settlements.includes(site.classification) || contractTurn(contract) === undefined ||
      typeof catalog.planPlacement !== 'function'))) return refuse('different-contract');
  const blueprint = theater?.blueprint ?? await catalog.loadBlueprint(canonicalId,{version:sourceVersion, settlement:site.classification});
  const exactPayloadPin=entry.authenticatedPayloadSha256??sourceVersion; if (blueprint?.id !== canonicalId || blueprint.biome !== site.biome || hash(blueprint) !== exactPayloadPin ||
      !current() || hash(site) !== siteSha256 || hash(contract) !== placementContractSha256) return refuse('changed-source-or-before');
  const s = contract.setbacks;
  const wet = new Map();
  let claimed;const treeClaimRecords=new Map();
  function inside(x,z) { return settlementRegionContains(regionX,regionZ,x,z) && settlementBiomeAt(x,z,seed) === site.biome; }
  const twoDoor = !theater && contract.entrances.length === 2;
  if (twoDoor && (town || cityFirstRoad || nativeUpperReview || entry.category !== 'greenhouse' || contractTurn(contract) !== 0))
    return refuse('unsupported-frontage');
  if (theater || twoDoor) {
    onPhase?.('paired-site-protection-mask');
    // Explicit whole trees only. Their own claims are released; other trees and landmarks on the same columns stay.
    let contacts=bounds.temperateTreeContacts;
    const owner=([x,y,z])=>world.base.liveDistrictAt(x,z)?.trees?.filter(t=>
      t.cells.some(([a,b,c])=>a===x&&b===y&&c===z)).map(t=>String(t.origin))??[];
    if (contacts!==undefined && (!Array.isArray(contacts) || !contacts.length ||
        !contacts.every(at=>Array.isArray(at) && at.length===3 && at.every(Number.isSafeInteger)))) return refuse('invalid-grove-contacts');
    let index=theaterReservationIndex(world.base,site,contract,radius,world,new Set(contacts?.flatMap(owner)));
    const staticClaims=metrics.staticClaims={};
    if (!index) return refuse('unknown-district');
    claimed=index.claimed;
    if(theater){
      onPhase?.('paired-site-hard-footprint-preflight');
      const {pairedTheaterHardPreflight}=await import('./paired-theater-frontage.mjs');
      metrics.hardFootprintPreflight=pairedTheaterHardPreflight({placements:theater.placements??[contract],
        center:site.center,radius,reasonAt:index.reasonAt,exactOrigin:bounds.exactOrigin,exactTurns:bounds.exactTurns,current});
      if(metrics.hardFootprintPreflight.noRoom)return refuse('hard-footprint-no-room');
    }
    const inspect=hits=>hits.length===1 ? inspectTemperateGrove(world,site,hits[0],reservedAt) :
      inspectTemperateGroveBatch(world,site,hits,reservedAt);
    let grove=contacts && inspect(contacts);
    if(contacts===undefined && site.biome==='temperate' && site.classification==='village' && !bounds.exactOrigin){
      const {theaterFootprintMask}=await import('./paired-theater-frontage.mjs');
      let pending;
      const nomination=discoverTemperateTheaterTreeContacts({placements:theater?.placements??[contract],center:site.center,radius,
        reasonAt:index.reasonAt,districtAt:(x,z)=>world.base.liveDistrictAt(x,z),footprintMask:theaterFootprintMask,
        expired:()=>lotBudget.overallExpired(),authenticate(hits,roots){
          if(!current()||lotBudget.overallExpired())return null;
          const draft=theaterReservationIndex(world.base,site,contract,radius,world,new Set(roots));
          if(!draft)return null;
          const prior=claimed;claimed=draft.claimed;
          try{const proof=inspect(hits);if(proof.ok&&current())pending={draft,proof};return proof;}
          finally{claimed=prior;}
        }});
      if(nomination&&pending){
          contacts=nomination.contacts;index=pending.draft;claimed=index.claimed;grove=pending.proof;
          metrics.temperateTreeNomination={contacts:contacts.length,cells:grove.record.cells.length,pose:nomination.pose};
      }
    }
    if (grove && !grove.ok) return {...refuse(grove.reason),at:grove.at};
    // The survey asks once per column, so these are exact column counts by owner.
    const blockedXZ=(a,b)=>{ const why=owners?.occupied(a,b)?'queue-owner':index.reasonAt(a,b); if(why)staticClaims[why]=(staticClaims[why]??0)+1; return why!==null; };
    if (twoDoor) {
      const {planTwoDoorFrontage}=await import('./two-door-frontage.mjs');
      return planTwoDoorFrontage({ground:grove?treesCleared(world,grove.has):world,world,storage,site,source,contract,blueprint,catalog,before,
        beforeSha256,grove,contacts,buildHearthsDoorSuccessor,current:()=>current() && hash(site)===siteSha256,reservedAt,blockedXZ,bounds,metrics,lotBudget});
    }
    return planInitialTheater({handle:pendingTheater,source,site,world,storage,before,grove,contacts,
      lotBudget,onPhase,current:()=>current() && hash(site)===siteSha256,reservedAt,blockedXZ,bounds,metrics,roadBiomeAllowed:(a,b)=>index.reasonAt(a,b)==='outside-biome',roadReservedAt:(a,y,b)=>reservedTerrainAt(a,y,b,true)});
  }
  const [door] = contract.entrances, h = contract.dimensions[1];
  if (contract.entrances.length !== 1 || !door.road || !['north','east','south','west'].includes(door.facing) || door.at[1] !== 1 ||
      !Array.isArray(blueprint.placements) || !contract.dimensions.every(v=>inRange(v,128)) ||
      !Number.isSafeInteger(s) || s < 0 || s > 8 || !inRange(contract.foundations.length,maxColumns-7))
    return refuse('unsupported-frontage');
  // From here every world read uses the turned footprint, contacts and doorway. The authored source stays as it is.
  const {turns,w,d,foundations,out:[ox,oz],inset,authored,column} = orientPrestigeContract(contract,contractTurn(contract));
  const pairedProof=turns===0&&ox===0&&oz===-1&&sourcePairedRecess(blueprint);
  const pairedDeep=pairedProof&&pairedProof.at[2]===inset;
  const bareRecess=authoredBareRecessFacing(blueprint);
  const exactBareRecess=bareRecess?.facing===door.facing&&bareRecess.inset===inset;
  if (inset > 3 && !pairedDeep && !exactBareRecess) return refuse('unsupported-frontage');
  const onDoorway = step => { const [a,b] = authored(step); return ([x,,z]) => x === a && z === b; };
  // A recessed opening may have no authored porch. Only the stock natural landing or
  // a single stock-supported infill can connect it. Allow at most one additional
  // stock-supported exterior step and rank against both surfaces.
  const porch = inset === 1 && blueprint.walkable.some(at=>onDoorway(0)(at) && at[1]===1) &&
    blueprint.placements.some(p=>['floor','foundation'].includes(p.role) && p.occupancy?.kind==='full-cell' &&
      onDoorway(0)(p.at) && p.at[1]===0);
  if (inset===3 && !pairedDeep && !exactBareRecess && (entry.category!=='greenhouse' || !isOpenRecess(blueprint) ||
      !blueprint.portals.some(p=>p.from==='outside'&&p.at.join()===door.at.join())))return refuse('unverified-open-recess');
  const outerCount = Math.max(0,inset-1), deepEntry = outerCount>0;
  const needsLanding = inset > 0 && !porch;
  const extraLaneColumns=pairedDeep?(2*inset-1):outerCount>=2?outerCount:0;
  if ((outerCount>=2||pairedDeep) && maxColumns<contract.foundations.length+8+extraLaneColumns) return refuse('insufficient-contact-and-lane-budget');
  // Beyond the lip only consecutive, unoccupied natural treads are eligible.
  const authoredPassage=highpassAuthoredPassage(blueprint,contract,turns);
  if (deepEntry && Array.from({length:inset},(_,step)=>onDoorway(step)).some(open=>blueprint.placements.some(({at})=>open(at)&&
      highpassRecessCellBlocks(authoredPassage,at))))
    return refuse('occupied-recess');
  const searchCenter=bounds.searchCenter??[cx,cz];
  if(bounds.searchCenter!==undefined&&(!(reviewedResidentialTown||reviewedPassiveTown||(!town&&!cityFirstRoad&&site.classification==='village'))||!Array.isArray(searchCenter)||searchCenter.length!==2||
      !searchCenter.every(Number.isSafeInteger)||!settlementRegionContains(regionX,regionZ,...searchCenter)))
    return refuse('invalid-reviewed-town-search-center');
  const [searchX,searchZ]=searchCenter;
  const x0 = searchX-Math.floor(w/2), z0 = searchZ-Math.floor(d/2), pad = radius+s;
  const desertWorld=site.biome==='desert'||site.biome==='snow'?world:undefined; // prove extinct legacy Snow trees in every eligible class; never release a live tree
  const coarseOwners=new Map();
  claimed = claimedColumns(world.base,x0-pad+Math.min(0,7*ox),z0-pad+Math.min(0,7*oz),x0+w+pad+Math.max(0,7*ox),z0+d+pad+Math.max(0,7*oz),suppressedLegacyMask(site)?world:desertWorld,coarseOwners,undefined,suppressedLegacyMask(site),site.biome==='enchanted-forest'?treeClaimRecords:undefined);
  if (!claimed) return refuse('unknown-district');
  // Candidate reservations only add protections; generated owners and water remain stock checks.
  if(town)addHeldForestTownReservations(claimed,town.heldLots);
  if(owners){
    // Protect shifts and bent routes, even where stock tree clearance may release
    // a generated claim. Never merge these columns into tree provenance.
    for(let z=z0-pad-7;z<z0+d+pad+7;z++)for(let x=x0-pad-7;x<x0+w+pad+7;x++){
      if(owners.occupied(x,z)){claimed.add(key(x,z));coarseOwners.set(key(x,z),'queue-owner');}
    }
  }
  const ownerReview=pair=>{
    if(!owners)return true;
    const review=owners.review(nativeOwnerGeometry(pair,contract));
    if(review.state!=='pending-root-reservation'){reject(review.state);return false;}
    metrics.ownerReview=review;
    return true;
  };
  onPhase?.('rank-frontage-ground');
  const startRanking = performance.now(), trancheBudget=createFrontageTrancheBudget(lotBudget);
  const columns = new Map(), scores = [], deferred = [];
  const snowTree=site.biome==='snow'&&(site.classification==='village'||Boolean(town));
  const mountainTree=site.biome==='mountain'&&(site.classification==='village'||Boolean(town));
  const treeField=snowTree?'snowTreeContacts':mountainTree?'mountainTreeContacts':'forestTreeContacts';
  const planTrees=probes=>snowTree?planSnowTreeClearance(world,site,{probes,reservedAt}):
    planGeneratedTreeClearance(world,{probes,reservedAt,biome:site.biome});
  const forestSurvey=site.biome === 'enchanted-forest' || mountainTree ? createGeneratedTreeBearingReader(world,{reservedAt,biome:site.biome}) : snowTree?createSnowTreeBearingReader(world,site,{reservedAt}):null;
  const forestRepairs=new Map(), caveRepairs=new Map(),brushHints=new Map();if(forestSurvey)metrics.forestTreeSurvey=forestSurvey.metrics;
  function bearing(x,z) {
    metrics.bearingRequests++;
    const k = key(x,z);
    if (!columns.has(k)) {
      let observed=inside(x,z) ? readSettlementPlotBearing(world,x,z,site.biome) : null;
      if(!observed&&forestSurvey&&inside(x,z)&&!claimed.has(k)&&!lotBudget.overallExpired()){
        const repair=forestSurvey.read(x,z);
        if(repair.ok&&repair.plan){observed=repair.bearing;forestRepairs.set(k,repair.probes??[repair.probe]);}
        else if(!repair.ok){const counts=metrics.treeRefusalReasons??={};counts[repair.reason]=(counts[repair.reason]??0)+1;const samples=metrics.treeRefusalSamples??=[];if(samples.length<12&&repair.reason!=='no-ordinary-tree-bearing')samples.push({column:[x,z],reason:repair.reason,at:repair.at,probe:repair.probe});}
      }
      if(!observed&&inside(x,z)&&!claimed.has(k)&&!lotBudget.overallExpired()){
        const result=planPrestigeBearingGap(world,site,x,z,{reservedAt});
        if(result.ok&&result.fills.length){observed=result.bearing;caveRepairs.set(k,result);}
        else if(result.reason==="unverified-natural-cap"){
          const hint=readPrestigeOpenDryGround(world,x,z,{reservedAt});if(hint)brushHints.set(k,hint);
        }
      }
      columns.set(k,observed);
      metrics.columns++;
    }
    const b = columns.get(k);
    return b && !b.water ? b.topY+1 : null;
  }
  function water(x,z) {
    const k = key(x,z);
    if (!wet.has(k)) {
      metrics.waterColumns++;
      let blocked = !settlementRegionContains(regionX,regionZ,x,z);
      for (let y=0; !blocked && y<=PHYSICAL_MAX_Y; y++) {
        const id = world.get(x,y,z);
        blocked = !Number.isSafeInteger(id) || id===76 || world.getPack2State(x,y,z)?.id===76;
      }
      wet.set(k,blocked);
    }
    return wet.get(k);
  }
  function reservedAt(x,y,z) { return reservedTerrainAt(x,y,z,false); }
  function reservedTerrainAt(x,y,z,roadOnly,treeGateException=false) {
    if (owners?.occupied(x,z) || !(roadOnly ? settlementRegionContains(regionX,regionZ,x,z) : inside(x,z)) || claimed.has(key(x,z))&&!treeGateException || world.edits.has(worldKey(x,y,z)) ||
        world.base.edits.has(worldKey(x,y,z)) ||
        world.getPack2State(x,y,z)!==null || settlementCellProtected(world,x,y,z)) return true;
    for(let i=x-1;i<=x+1;i++) for(let j=z-1;j<=z+1;j++) if(water(i,j)) return true;
    return false;
  }
  // Only stock whole-generated-tree clearance invokes this scoped callback.
  // Keep the original coarse mask for every lot, terrain cut, foundation and road.
  if(site.biome==='enchanted-forest')attachCanopyGateTreeReservation(reservedAt,{claimed,claimRecords:treeClaimRecords,
    heldAt:(x,y,z)=>owners?.occupied(x,z)||Boolean(town?.heldLots.some(([a,b,c,d])=>x>=a&&x<c&&z>=b&&z<d)),
    reservedExceptClaim:(x,y,z)=>reservedTerrainAt(x,y,z,false,true)});
  // Exact retained private source-local proposal: rederive on the same authenticated
  // original world with the production owner/tree provenance/water readers above;
  // no independent new origin selection or legacy compact receiver.
  if(exactSourceLocalPrestige?.retainedProposal){
    const proposal=structuredClone(exactSourceLocalPrestige.retainedProposal);
    if(exactSourceLocalPrestige.captureOnly===true||!current()||
        proposal.beforeSha256!==beforeSha256||proposal.scope.site!==site.id||proposal.scope.seed!==seed||proposal.scope.generator!==generator||
        proposal.original.canonicalId!==canonicalId||proposal.original.sourceVersion!==sourceVersion||
        typeof exactSourceLocalPrestige.retainedExpectedPlanBytes!=='string')return refuse('different-retained-source-local-frontage');
    onPhase?.('reprove-exact-retained-source-local-frontage');
    const result=await preparePrestigeSettlement({world,storage,site,catalog,proposal,reservedAt,buildHearthsDoorSuccessor,
      expectedPlanBytes:exactSourceLocalPrestige.retainedExpectedPlanBytes,exactSourceLocalPrestige});
    if(!current()||hash(site)!==siteSha256||hash(catalog.get(canonicalId).placement)!==placementContractSha256)return refuse('stale-retained-source-local-frontage');
    if(!result.ok||!result.placement||!result.paving)return {...refuse(result.state??'retained-source-local-missing-pair'),reason:result.reason,proposal};
    const pair={scope:proposal.scope,proposal,planBytes:result.planBytes,placement:result.placement,paving:result.paving};
    if(!ownerReview(pair))return {...refuse('retained-source-local-owner-refusal'),proposal};
    return {ok:true,state:'detached-exact-retained-source-local-prestige',metrics,planSha256:result.planSha256,pair};
  }
  function clear(x,z,blocked) {
    for(let j=z-s;j<z+d+s;j++) for(let i=x-s;i<x+w+s;i++) if(blocked(i,j)) return false;
    return true;
  }
  function outlet(x,z) {
    const lane = [];
    for(let step=-1;step>=-7;step--) {
      const [a,b] = column(step), u = x+a, v = z+b;
      const feet = bearing(u,v);
      if (feet===null || claimed.has(key(u,v)) || lane.length && Math.abs(feet-lane.at(-1)[1])>1) break;
      lane.push([u,feet,v]);
    }
    return lane;
  }
  // Same dry natural ground and one-block steps as outlet(), allowed to turn, or to leave a raised pad along its own edge.
  // The real water halo and owner readers then see every natural cell. A column they refuse stays closed for later lots too.
  const refused=new Set(), raised=[], detour=metrics.detour={natural:0,scored:0,checks:0};
  const footprintAt=(x,z)=>({min:[x,z],max:[x+w,z+d]});
  function proven(find,naturalCells) {
    for(let tries=0;tries<4;tries++) {
      const found=find(), bad=found && naturalCells(found).find(at=>endpointConflict(world,site,at,false,reservedAt));
      if(!bad) return found;
      refused.add(key(bad[0],bad[2]));
    }
    return null;
  }
  const openColumn=spare=>(a,b)=>!claimed.has(key(a,b)) && !refused.has(key(a,b)) && (columns.has(key(a,b)) || columns.size<spare);
  // Spend no column that a full contact read may still need.
  const laneStart=(x,z)=>{const [a,b]=column(-1);return [x+a,z+b];};
  const bend=(x,z)=>proven(()=>findNaturalLane({start:laneStart(x,z),footprint:footprintAt(x,z),setback:s,feetAt:bearing,
    open:openColumn(maxColumns-contract.foundations.length)}),lane=>lane);
  const waysOff=(x,z,padFeet)=>proven(()=>findHillWaysOut({start:laneStart(x,z),footprint:footprintAt(x,z),padFeet,feetAt:bearing,out:[ox,oz],
    open:openColumn(maxColumns)}),ways=>ways.flatMap(way=>way.path.slice(way.edge))) ?? [];
  const footings=new Set(foundations.map(([a,b])=>key(a,b)));
  const cutDepth=authoredCutDepth(blueprint,contract.foundations), platform=[], skirt=[];
  const reach={mountain:1,snow:2,'enchanted-forest':2}[site.biome]??3; // slope rings that every stock brush plan includes
  for(let j=-1-reach;j<=d+reach;j++)for(let i=-1-reach;i<=w+reach;i++)
    (clearOf({min:[0,0],max:[w,d]},i,j)<=1?platform:skirt).push([i,j]);
  const focus=bounds.exactOrigin;
  if(focus!==undefined&&(!Array.isArray(focus)||focus.length!==3||!focus.every(Number.isSafeInteger)))
    return refuse('invalid-exact-origin');
  const offsets = [], deep = [];
  for(let dz=-radius;dz<=radius;dz++) for(let dx=-radius;dx<=radius;dx++)
    if(!focus||focus[0]===x0+dx&&focus[2]===z0+dz)offsets.push({x:x0+dx,z:z0+dz,dist:dx*dx+dz*dz});
  // Rank the existing bounded window by shared, sparse reads of real contacts. A sample can
  // rule a pose out but can never accept one. Leave room for a complete exact placement.
  // Exact same coarse reservation check already required before full placement.
  // Apply it before sparse bearing reads so a protected footprint does not spend
  // thousands of probes on trees or terrain it can never use.
  const {theaterFootprintMask,summarizeEmptyParcelMask}=await import('./paired-theater-frontage.mjs');
  const parcelMask=theaterFootprintMask({...contract,orientations:[turns]},[searchX,site.center[1],searchZ],radius,(a,b)=>claimed.has(key(a,b))||!inside(a,b));
  const laneColumns=[1].map(offset=>column(-offset)), laneClaimed=(x,z)=>laneColumns.some(([a,b])=>claimed.has(key(x+a,z+b)));
  const order0=offsets.filter(({x,z})=>!parcelMask.refuses(x,z,turns)&&!laneClaimed(x,z));
  metrics.coarseParcelRefusals=offsets.length-order0.length;metrics.coarseParcelSurvivors=order0.length;
  if(!order0.length&&offsets.length&&!lotBudget.overallExpired()){
    const causeAt=(x,z)=>{
      const k=key(x,z),causes=[];
      if(!settlementRegionContains(regionX,regionZ,x,z))causes.push('outside-region');
      else if(!inside(x,z))causes.push('outside-biome');
      if(claimed.has(k))causes.push(coarseOwners.get(k)??'held-reservation');
      return causes;
    };
    const diagnosticEnds=performance.now()+75;
    metrics.coarseParcelCauseDetail=summarizeEmptyParcelMask({
      placement:{...contract,orientations:[turns]},center:[searchX,site.center[1],searchZ],radius,
      offsets,causeAt,approachOffsets:laneColumns,expired:()=>performance.now()>=diagnosticEnds||lotBudget.overallExpired(),
    });
  }
  let order = order0.sort((a,b)=>a.dist-b.dist);
  const edge = column(0);
  if (needsLanding && contract.foundations.length >= 64) {
    const ranked = [];
    const limit = Math.min(Math.floor(maxColumns/3),maxColumns-contract.foundations.length-(8+extraLaneColumns));
    const pitch = Math.max(3,Math.ceil(Math.sqrt((2*radius+w)*(2*radius+d)/Math.max(1,limit))));
    let scanned=0;
    sparse: for (const option of order) {
      if(trancheBudget.sparseExpired())break;
      scanned++;
      const {x,z,dist} = option;
      const samples = [];
      let edgeDistance = Infinity, edgeFeet;
      for (const [a,b] of foundations) {
        if ((x+a)%pitch || (z+b)%pitch) continue;
        if(trancheBudget.sparseExpired()){scanned--;break sparse;}
        if (columns.size>=limit && !columns.has(key(x+a,z+b))) break;
        const feet = bearing(x+a,z+b);
        if (feet===null) { const k=key(x+a,z+b); const failed=metrics.sampleRefusals??=[]; if(failed.length<12&&!failed.some(r=>r.at.join(",")===k)){let top;for(let y=PHYSICAL_MAX_Y;y>=0;y--){const id=world.get(x+a,y,z+b);if(id!==BLOCK.AIR){top={y,id,below:world.get(x+a,y-1,z+b),protected:settlementCellProtected(world,x+a,y,z+b)};break;}}failed.push({at:[x+a,z+b],reason:!inside(x+a,z+b)?"outside-biome-or-region":claimed.has(k)?"district-claim":columns.get(k)?.water?"water":"no-bearing",top});} if(brushHints.has(k)&&deep.length<12)deep.push(option);samples.push(null);break; }
        samples.push(feet);
        if (deepEntry) {
          const distance=(a-edge[0])**2 + (b-edge[1])**2;
          if(distance<edgeDistance){edgeDistance=distance;edgeFeet=feet;}
        }
      }
      if (samples.includes(null)) continue;
      const min = Math.min(...samples), max = Math.max(...samples);
      if (max-min > contract.maxFoundationDepth+maxPrestigeTerrainCutDepth) {
        // Outside the shallow range, but still within the stock brush depth.
        if(max-min<=10 && deep.length<12)deep.push(option);
        continue;
      }
      const nearest = samples.length ? max-min : 0;
      // Reuse actual samples, with no new terrain reads. A low entrance on a
      // large parcel can require far more cuts than a slightly steeper site.
      // This only orders the queue. Score every contact again on the real lane.
      let priority=Math.sqrt(dist)+12*nearest;
      if (deepEntry && samples.length) {
        const earth=samples.reduce((sum,v)=>sum+(v>edgeFeet?6*(v-edgeFeet):edgeFeet-v),0);
        priority=Math.sqrt(dist)/4 + nearest*3 + earth*20/samples.length;
      }
      ranked.push({...option,priority});
    }
    metrics.sampledColumns = columns.size;
    metrics.sampleSurvivors = ranked.length;
    // A partial sparse survey is only a sort hint. All untouched poses retain
    // their original order and can still reach the complete stock checks.
    metrics.sparseRankedPoses=scanned;metrics.sparseUnvisitedPoses=order.length-scanned;
    order = ranked.sort((a,b)=>a.priority-b.priority).concat(order.slice(scanned));
  }
  let emitted=0, rankClock=startRanking, rankElapsed=0;
  function* rankedTranches(){
    const emit=()=>{
      rankElapsed+=Math.round(performance.now()-rankClock);
      metrics.rankMs=rankElapsed;metrics.caveRepairColumns=caveRepairs.size;metrics.brushHintColumns=brushHints.size;
      const batch=scores.slice(emitted);emitted=scores.length;return batch;
    };
    const resumed=()=>{rankClock=performance.now();trancheBudget.resume();};
  for(const {x,z,dist} of order) {
    if(lotBudget.overallExpired())break;
    if(trancheBudget.ready(scores.length-emitted)||scores.length-emitted>=maxAttempts){yield emit();resumed();}
    const lot=key(x,z);
    if(lotBudget.expired(lot,'rank'))continue;
    // Adjacent placements share most of their real samples. Charge only new
    // columns, reserving every possible lane and recess read before probing.
    const room=maxColumns-columns.size;
    const laneBudget=7+Number(needsLanding)+outerCount;
    if (room<contract.foundations.length+laneBudget+(pairedDeep?inset:0)) {
      let needed=pairedDeep?inset:0;
      for(let step=-7;step<laneBudget-7;step++) {
        const [a,b]=column(step);
        if (!columns.has(key(x+a,z+b))) needed++;
      }
      if (needed>room || foundations.some(([a,b])=>
        !columns.has(key(x+a,z+b)) && ++needed>room)) continue;
    }
    if (!clear(x,z,(i,j)=>claimed.has(key(i,j))) || laneClaimed(x,z)) continue;
    metrics.poses++;
    const straight=outlet(x,z), bent=straight.length<5, lane=bent ? bend(x,z) : straight;
    const tread=step=>{const [a,b]=column(step);return bearing(x+a,z+b);};
    if(!lane){reject('no-straight-outlet');raised.push({x,z,dist});continue;}
    if(bent)detour.natural++;
    const landing=needsLanding?tread(outerCount):null;
    let outer=lane[0][1];
    for(let j=0;j<outerCount;j++) {
      const next=tread(j);
      if(next===null||Math.abs(next-outer)>1){outer=null;break}
      outer=next;
    }
    if (outer===null) {
      reject('no-dry-outer-tread'); continue;
    }
    if (needsLanding && (landing === null || landing-1>lane[0][1]+1 || landing+2<lane[0][1])) {
      if (landing!==null) deferred.push({x,z,lane,landing,dist});
      reject('no-dry-door-landing'); continue;
    }
    if(pairedDeep && Array.from({length:inset},(_,j)=>column(j)).some(([a,b],j)=>
      claimed.has(key(x+a+1,z+b)) || bearing(x+a+1,z+b)!==tread(j))) {reject('no-dry-paired-tread');continue;}
    let tooDeep=false;
    if (needsLanding && foundations.some(([dx,dz])=>{
      const k = key(x+dx,z+dz);
      if (!columns.has(k)) return false;
      const b = columns.get(k);
      tooDeep=Boolean(b && !b.water && b.topY+1>Math.min(landing,lane[0][1]+1)+maxPrestigeTerrainCutDepth);
      return !b || b.water || tooDeep ||
        b.topY+1<Math.max(2,lane[0][1]-2,landing-1)-contract.maxFoundationDepth;
    })) {
      if (tooDeep) { reject('prestige-cut-depth'); raised.push({x,z,landing,dist}); continue; }
      // Do not spend another column read on the direct path. Later distinguish
      // shallow height conflicts from a real missing or wet bearing.
      deferred.push({x,z,lane,landing,dist});
      reject('known-contact-conflict'); continue;
    }
    const heights = [];
    let brushOnly = false;
    for (const [dx,dz] of foundations) {
      if(lotBudget.overallExpired())break;
      const feet = bearing(x+dx,z+dz);
      if(feet===null) { brushOnly=brushHints.has(key(x+dx,z+dz));
        const [u,v]=[x+dx,z+dz],samples=metrics.unreadContactSamples??=[];
        if(samples.length<12&&!samples.some(r=>r.at[0]===u&&r.at[2]===v)){
          let top;for(let y=PHYSICAL_MAX_Y;y>=0;y--){const id=world.get(u,y,v);if(id!==BLOCK.AIR){top={y,id,below:world.get(u,y-1,v),protected:settlementCellProtected(world,u,y,v),reserved:reservedAt(u,y,v)};break;}}
          samples.push({at:[u,top?.y??null,v],top,claimed:claimed.has(key(u,v)),inside:inside(u,v),native:columns.get(key(u,v))??null,treeProbe:forestRepairs.has(key(u,v)),caveProbe:caveRepairs.has(key(u,v)),brushOnly});
        }break;}
      heights.push(feet);
    }
    if(lotBudget.expired(lot,'rank'))continue;
    if (heights.length !== contract.foundations.length) {
      if(brushOnly)deferred.push({x,z,lane,landing,dist});
      reject(brushOnly?'brush-only-bearing':'missing-dry-bearing');
      continue;
    }
    metrics.supported++;
    const min = Math.min(...heights), max = Math.max(...heights), front = lane[0][1];
    const highest = needsLanding ? Math.min(landing,front+1) : Math.min(max+1,front+2);
    const lowest = Math.max(2,front-2,needsLanding ? landing-1 : 0);
    if (needsLanding && metrics.supported<=3)
      (metrics.supportSamples ??= []).push({x,z,min,max,front,landing,lowest,highest});
    if (max-(focus?.[1]??highest) > maxPrestigeTerrainCutDepth) { reject('prestige-cut-depth'); raised.push({x,z,landing,dist}); continue; }
    const priorScores=scores.length, complete=heights.reduce((y,feet,i)=>Math.max(y,feet-cutDepth[i]),0);
    for(let y=highest;y>=lowest;y--) {
      if (y<complete) { if(y===highest) reject('incomplete-authored-cut'); break; }
      if (y-min>contract.maxFoundationDepth || max-y>maxPrestigeTerrainCutDepth) continue;
      let cuts=0, fill=0;
      for(const feet of heights) { cuts+=Math.max(0,feet-y); fill+=Math.max(0,y-feet); }
      if(cuts>prestigeFootprintCutBudget(contract) || fill+cuts>contract.maxFoundationCells) {
        if (focus && y===focus[1]) {
          metrics.exactEarthworks={x,y,z,depth:max-y,cuts,fill,
            cutLimit:prestigeFootprintCutBudget(contract),combinedLimit:contract.maxFoundationCells};
          reject(cuts>prestigeFootprintCutBudget(contract)?'footprint-cut-budget':'foundation-budget');
        }
        if (deepEntry && (!metrics.leastExcess || cuts<metrics.leastExcess.cuts))
          metrics.leastExcess={x,y,z,cuts,fill,cutLimit:prestigeFootprintCutBudget(contract)};
        continue;
      }
      const approach = lane.slice(0,3).map(at=>[...at]), rise=y-front;
      if(deepEntry && (rise>0 || Math.abs(y+1-outer)>1) || pairedDeep&&y+1!==landing) continue;
      if(rise===2 && (cuts || lane[1][1]!==front || lane[2][1]!==front) || rise===1 && lane[1][1]<front) continue;
      if(rise===2 && lane.slice(0,3).some(([a,,b],i)=>{const [dx,dz]=column(-1-i);return a!==x+dx||b!==z+dz;})) continue; // the stock two-tread support is straight only
      if(rise>0) approach[0][1]+=rise;
      if(rise===2) approach[1][1]++;
      const addedLanding = needsLanding && y===landing;
      const cost=cuts*6+fill+(rise>0?150:0)+(addedLanding?12:0)+(bent?20:0)+Math.sqrt(dist);
      scores.push({x,y,z,cost,lane,approach,landing,dist,bent});
      metrics.scored++; if(bent) detour.scored++;
      if(!cuts && rise<=0 && !addedLanding && !bent) metrics.naturalEntry=true;
    }
    if (scores.length===priorScores) deferred.push({x,z,lane,landing,dist});
    if (scores.length-detour.scored>=targetScores && metrics.naturalEntry) break;
    if(trancheBudget.ready(scores.length-emitted)||scores.length-emitted>=maxAttempts){yield emit();resumed();}
  }
  const last=emit();if(last.length)yield last;
  }
  // Scores are hints. Only stock road, walk, support and protection readers can return a proposal.
  const held=new Set(), protectedFills=[], rejectedCuts=new Set();
  const footing=deepEntry && new Set(foundations.map(([a,b])=>key(a,b)));
  // A developer can discard previously refused origins in a pinned request.
  // This can only exclude work. All remaining proposals start from scratch.
  const avoid=bounds.avoidOrigins??[];
  if(!Array.isArray(avoid)||avoid.length>maxChecks||
      !avoid.every(at=>Array.isArray(at)&&at.length===3&&at.every(Number.isSafeInteger)))
    return refuse('invalid-exclusions');
  const excluded=new Set(avoid.map(at=>at.join(',')));
  const skip=(x,y,z)=>Boolean(focus&&focus[1]!==y)||excluded.has([x,y,z].join(','));
  const queue=[];
  const maxAttempts=Math.min(maxChecks,targetScores);
  let n=0,lastStockFailure=null;
  if(avoid.length)metrics.excluded=0;
  // After a composed-section failure, take the next cheapest *different*
  // roof alignment along the authored Z before spending another native stage in that band.
  const phases=new Set(), phase=({x,y,z})=>y+','+(((turns%2?x:z)%16+16)%16);
  for(const batch of rankedTranches()){
    onPhase?.('check-ranked-frontage');
    metrics.rankTranches=(metrics.rankTranches??0)+1;
    const eligible=batch.filter(row=>!skip(row.x,row.y,row.z)&&!rejectedCuts.has(key(row.x,row.z)));
    if(avoid.length)metrics.excluded+=batch.length-eligible.length;
    queue.push(...eligible);queue.sort((a,b)=>a.cost-b.cost);
  while(queue.length && n<maxAttempts){
    if(lotBudget.overallExpired())return refuse('search-timed-out');
    const idx=phases.size ? queue.findIndex(row=>!phases.has(phase(row))) : 0;
    const [option]=queue.splice(Math.max(0,idx),1);
    const {x,y,z,lane,approach,landing,dist,bent}=option;
    const lot=key(x,z);
    if(lotBudget.expired(lot))continue;
    n++;lastStockFailure=null;
    if (deepEntry && protectedFills.some(([a,b,c])=>b<y && footing.has(key(a-x,c-z)) &&
        columns.get(key(a,c))?.topY<b)) {
      reject('same-protected-fill'); continue;
    }
    metrics.checks++; if(bent)detour.checks++;
    const forestContacts=[...new Map(foundations.map(([a,b])=>[key(x+a,z+b),forestRepairs.get(key(x+a,z+b))]).concat(lane.map(([a,,b])=>[key(a,b),forestRepairs.get(key(a,b))])).filter(([,at])=>at)).values()].flat();
    let forestPlan=forestContacts.length?planTrees(forestContacts):null;
    if(forestPlan&&!forestPlan.ok){reject(forestPlan.reason);continue;}
    const caveColumns=[...new Map(foundations.map(([a,b])=>[key(x+a,z+b),[x+a,z+b]]).concat(lane.map(([a,,b])=>[key(a,b),[a,b]]))).entries()].filter(([k])=>caveRepairs.has(k)).map(([,at])=>at);
    const caveFills=caveColumns.flatMap(([a,b])=>caveRepairs.get(key(a,b)).fills);
    const caveView=prestigeBearingGapView(world,caveFills);
    const candidateWorld=forestPlan?generatedTreeClearanceView(caveView,forestPlan.cells):caveView;
    if (!clear(x,z,(i,j)=>reservedAt(i,y,j)) || lane.some(at=>endpointConflict(candidateWorld,site,at,false,reservedAt))) {
      reject('protected-parcel-or-approach'); continue;
    }
    if (!verifyPavedVillageConnections(candidateWorld,[lane]).ok) { reject('blocked-natural-lane'); continue; }
    let road;
    for(let n=lane.length;n>=(bent?lane.length:5);n--) {
      const route=lane.slice(2,n);
      const stock=(town?prepareTownRoad:cityFirstRoad?prepareCityRoad:prepareVillageRoad)(candidateWorld,{site,routes:[route],retainNaturalApproaches:true,
        reserved:(u,v)=>{ const feet=bearing(u,v); return feet===null || reservedAt(u,feet-1,v); }});
      if (!stock?.cells.length || !stock.isCurrent() || stock.cells.some(c=>pavingProtection(candidateWorld,c.at))) continue;
      road={route,cells:stock.cells};
      break;
    }
    if(!road) { reject('paving-refused'); continue; }
    const selectedColumns=new Set(foundations.map(([a,b])=>key(x+a,z+b)).concat([...approach,...road.route].map(([a,,b])=>key(a,b))));
    const selectedCaveColumns=caveColumns.filter(([a,b])=>selectedColumns.has(key(a,b)));
    const pose={origin:[x,y,z],turns};
    const receive=(preflight=false)=>prepareHillsideReceiver({world,site,catalog,blueprint,canonicalId,pose,approach,reservedAt,deferredRoad:road,prestige:true,preflight,...(forestPlan&&{[treeField]:forestContacts,treeBefore:JSON.stringify(before)}),...(selectedCaveColumns.length&&{caveBearingColumns:selectedCaveColumns,caveBefore:JSON.stringify(before)})});
    let fit=receive();
    // Repair exact additional source cells discovered by the real receiver,
    // not just the canopy over sampled footing columns. Revalidate all cuts.
    while(forestSurvey&&!fit.ok&&(isGeneratedTreeCutRetryReason(fit.reason)||!snowTree&&fit.reason==='protected-fill')&&Array.isArray(fit.at)&&
          !lotBudget.expired(lot)&&!lotBudget.overallExpired()){
      const at=fit.at;
      if(forestContacts.some(p=>p.join()===at.join()))break;
      const corrected=fit.reason==='protected-fill'&&!mountainTree?planExactForestFillRetry(world,site,fit,forestContacts,reservedAt):
        fit.reason==='protected-fill'?planTrees([...forestContacts,at]):planExactGeneratedTreeCutRetry(fit,forestContacts,planTrees);
      if(!corrected.ok||!corrected.cells.some(c=>c.at.join()===at.join())){(fit.reason==='protected-fill'?(metrics.exactForestFillRefusals??=[]):(metrics.exactCutRefusals??=[])).push({at,contacts:forestContacts.length,reason:corrected.reason,sourceAt:corrected.at,material:world.get(...at)});break;}
      forestContacts.push(at);forestPlan=corrected;
      const count=fit.reason==='protected-fill'?'exactForestFillRepairs':'exactCutRepairs';
      metrics[count]=(metrics[count]??0)+1;
      fit=receive();
    }
    if(lotBudget.expired(lot)||lotBudget.overallExpired())continue;
    if(!fit.ok) {
      reject(fit.reason);
      // Shift to a different ranked parcel. Never keep trying grades or the
      // separate hill preview at a refused cut, even for a pinned request.
      if (['protected-cut','prestige-cut-depth','unsupported-cut-column','incomplete-cut-column',
          'hillside-cut-budget','cut-outside-mask'].includes(fit.reason)) {
        rejectedCuts.add(key(x,z));
        for(let i=queue.length-1;i>=0;i--) if(queue[i].x===x && queue[i].z===z) queue.splice(i,1);
      }
      if (deepEntry && fit.reason==='protected-fill' && fit.at) protectedFills.push(fit.at);
      if (['foundation-depth','foundation-budget','surface-rise','unsupported-floor'].includes(fit.reason) &&
          !held.has(key(x,z))) {
        held.add(key(x,z));
        deferred.push({x,z,lane,landing,dist});
      }
      metrics.firstRefusal ??= {pose,approach,at:fit.at,reason:fit.reason,protection:fit.protection};
      continue;
    }
    if (!current() || hash(site)!==siteSha256 || hash(catalog.get(canonicalId).placement)!==placementContractSha256)
      return refuse('stale-frontage');
    const proposal = { kind:prestigeProposalKind, scope:{site:site.id,seed,generator}, beforeSha256,
      original:{canonicalId,sourceVersion}, pose, road, approach,...(forestPlan&&{[treeField]:forestContacts}),...(selectedCaveColumns.length&&{caveBearingColumns:selectedCaveColumns}) };
    const started = performance.now();
    onPhase?.('stock-materializer-and-road');
    const result = await preparePrestigeSettlement({world, storage, site, catalog, proposal, reservedAt, buildHearthsDoorSuccessor,nativeUpperReview,inspectPriorRenderFailure,...(exactSourceLocalPrestige!==undefined&&{exactSourceLocalPrestige})});
    onPhase?.('check-ranked-frontage');
    metrics.receiverMs = (metrics.receiverMs??0) + Math.round(performance.now()-started);
    if (!current() || hash(site)!==siteSha256 || hash(contract)!==placementContractSha256)
      return refuse('stale-frontage');
    if(lotBudget.expired(lot)||lotBudget.overallExpired())continue;
    if (!result.ok || !result.placement || !result.paving) {
      const failure={...refuse(result.state ?? 'missing-initial-pair'),proposal,at:result.at,
        protection:result.protection,reason:result.reason,sectionKey:result.sectionKey,pack3Budget:result.pack3Budget,nativeUpperMeasurement:result.nativeUpperMeasurement,renderFailure:result.renderFailure,historicalRenderRefusal:result.historicalRenderRefusal};
      if(result.state!=='prestige-stock-refusal') return failure;
      // Only a layout refusal on the unchanged primary may advance to the next
      // independent fit. Never retry a stale input, owner error or failed journal.
      if (deepEntry && result.sectionKey) phases.add(phase(option));
      (metrics.stockRefusals??=[]).push({pose,reason:result.reason,sectionKey:result.sectionKey,pack3Budget:result.pack3Budget,renderFailure:result.renderFailure,historicalRenderRefusal:result.historicalRenderRefusal});
      // Keep the original bounded search budget, but a different ranked lot is not vetoed by three unrelated refusals.
      lastStockFailure=failure;
      if(metrics.checks>=maxAttempts) return failure;
      continue;
    }
    const {planBytes, planSha256, placement, paving} = result;
    if(desertTownPassive&&!verifyDesertTownPassiveStagePair(desertTownPassive,{scope:proposal.scope,planBytes,placement,paving},beforeSha256))
      return refuse('invalid-desert-town-stage-pair');
    if(forestTownCandidate&&!verifyForestTownCandidateStagePair(forestTownCandidate,{scope:proposal.scope,placement,paving},beforeSha256))return refuse('invalid-forest-town-stage-pair');
    if(!ownerReview({placement,paving,proposal}))continue;
    return {ok:true, metrics, planSha256,nativeUpperMeasurement:result.nativeUpperMeasurement,pair:{scope:proposal.scope, proposal, planBytes, placement, paving}};
  }
    if(n>=maxAttempts)break;
    if(!lotBudget.overallExpired())onPhase?.('rank-frontage-ground');
  }
  if(lotBudget.overallExpired())return refuse('search-timed-out');
  if(lastStockFailure&&metrics.checks>=Math.min(scores.length,maxAttempts))return lastStockFailure;
  // A hill preview is unsigned and never an accepted stage pair. Do not
  // increase the receiver check budget or disturb successful shallow plans.
  const limit=Math.min(3,maxChecks-metrics.checks);
  // The paired aperture needs an untouched natural throat, never a speculative hill fill.
  if (!pairedDeep && limit>0 && (deferred.length||deep.length||raised.length) && s===1 && w<=96 && d<=96 && h<=64) {
    const started=performance.now(), attempts=[], blocked=[], shortlist=[], around=[], later=[];
    for(const {x,z,dist} of deep) {
      if(columns.size+8+extraLaneColumns>maxColumns)break;
      if(!clear(x,z,(a,b)=>claimed.has(key(a,b))))continue;
      const lane=outlet(x,z);
      if(lane.length<5){raised.push({x,z,dist});continue;}
      const [a,b]=column(outerCount), landing=bearing(x+a,z+b);
      if(landing!==null)deferred.push({x,z,lane,landing,dist});
    }
    const brush=metrics.brush={attempts,blocked,deepSamples:deep.length,deferred:deferred.length,raised:raised.length,missing:0,tooSteep:0,partialChecks:0,inspected:0,detours:0,noWayOut:0,repeated:0,cliffs:0};
    // Work only in the already visited window. Rank by the actual cached
    // contacts, then try at most twelve incomplete masks within the same read cap.
    // Non-contact cells still face full platform protection and clearance in
    // the brush. They are not structural contacts for sampling or ranking.
    // A pad may stand too high for the natural lane, or have none. Its own edge can still reach level ground elsewhere.
    for (const option of [...deferred,...raised]) {
      const {x,z,lane,dist}=option, front=lane?.[0][1];
      if(rejectedCuts.has(key(x,z))) continue;
      let low=front??Infinity, high=front??-Infinity, samples=0, total=0;
      if(foundations.some(([i,j])=>{
        const b=columns.get(key(x+i,z+j));
        if(b===undefined)return false;
        if(!b||b.water){const hint=brushHints.get(key(x+i,z+j));if(!hint)return true;const feet=hint.topY+1;low=Math.min(low,feet);high=Math.max(high,feet);total+=feet;samples++;return false;}
        const feet=b.topY+1;
        low=Math.min(low,feet);high=Math.max(high,feet);
        total+=feet;samples++;return false;
      })){brush.missing++;continue;}
      if(!samples||high-low>10){brush.tooSteep++;continue;}
      const level=!lane||high-front>3;
      // At a boundary, the protected face next to a necessary fill is often
      // outside the biome. Prefer room on all sides, but let stock decide.
      const edge=Number(![x-2,x+w+1].every(i=>[z-2,z+d+1].every(j=>inside(i,j))));
      (level?around:shortlist).push({...option,samples,edge,level,high,cost:(high-total/samples)*100+Math.sqrt(dist)});
    }
    brush.shortlist=shortlist.length;brush.detours=around.length;
    if(revision()!==epoch)return refuse('stale-frontage');
    const stable=()=>current() && hash(site)===siteSha256 && hash(blueprint)===exactPayloadPin &&
      hash(catalog.get(canonicalId)?.placement)===placementContractSha256;
    const byPriority=(a,b)=>a.edge-b.edge||b.samples-a.samples||a.cost-b.cost;
    shortlist.sort(byPriority);around.sort(byPriority);
    // Straight lanes keep their order. A detour with a proven way out may use the last of the same three attempts, and
    // four of the same twelve incomplete masks. No limit is raised.
    const straightTries=Math.max(1,limit-1), share={straight:around.length?8:12,level:12}, refusals=[];
    // One blocked cell refuses every pad that needs it. A higher pad still meets blocked or bottomless fill, so a lower bound
    // is enough for those. A protrusion depends on the exact level.
    const repeats=({x,z},padFeet,exact)=>refusals.some(row=>(exact||row.reason!=='protrusion') &&
      meetsBrushRefusal(row,{footprint:footprintAt(x,z),padY:padFeet-1,clearHeight:h},site.biome));
    while(shortlist.length||around.length||later.length) {
      if (attempts.length>=limit) break;
      if (brush.inspected>=maxChecks) { shortlist.length=around.length=0; if(!later.length) break; } // these were already counted
      const option=shortlist.length&&(attempts.length<straightTries||!around.length)?shortlist.shift():around.shift()??shortlist.shift()??later.shift();
      if(repeats(option,Math.max(option.high,option.landing??0),false)){brush.repeated++;continue;}
      if(!option.late&&option.samples<contract.foundations.length) {
        if(brush.partialChecks>=(option.level?share.level:share.straight))continue;
        brush.partialChecks++;
      }
      const {x,z,lane}=option, lot=key(x,z);
      if(lotBudget.overallExpired())return refuse('search-timed-out');
      if(lotBudget.expired(lot))continue;
      if(!option.late)brush.inspected++;
      let y=option.level?option.landing??0:Math.max(lane[0][1],option.landing??0),low=option.level?Infinity:y;
      // The stock pad covers every column and a one-cell edge, and must clear them all. Reading only the footings sets it one
      // block too low beside rising ground, which is a certain protrusion.
      const unread=[];
      if(platform.some(([dx,dz])=>{
        const a=x+dx,c=z+dz;
        if(columns.size>=maxColumns&&!columns.has(key(a,c)))return true;
        const feet=bearing(a,c)??(brushHints.has(key(a,c))?brushHints.get(key(a,c)).topY+1:null);
        if(feet===null&&!footings.has(key(dx,dz))){unread.push([a,c]);return false;}
        if(feet===null)return true;
        y=Math.max(y,feet);low=Math.min(low,feet);return false;
      })){brush.missing++;continue;}
      if(skip(x,y,z))continue;
      if(y<3||y-low>10){brush.tooSteep++;continue;}
      // A column without a footing may lack plain ground, but the brush still needs its air. Snow cover may yet be removable.
      if(site.biome!=='snow'&&unread.some(([a,c])=>{for(let v=y;v<y+h;v++)if(world.get(a,v,c)!==BLOCK.AIR)return true;return false;})){
        brush.missing++;continue;
      }
      const level=option.level||y-lane[0][1]>3; // too high above its own lane: look for level ground beside the pad
      if(repeats(option,y,true)){brush.repeated++;continue;}
      const ways=waysOff(x,z,y);
      if(level&&!ways.length){brush.noWayOut++;continue;}
      // The brush also slopes the ground just outside the pad, and gives up where that drops more than ten blocks. Try such a
      // pad last: a protected or wet fringe column can still excuse it.
      if(!option.late&&skirt.some(([i,j])=>{
        if(columns.size>=maxColumns&&!columns.has(key(x+i,z+j)))return false; // unread is not known to be a cliff
        const feet=bearing(x+i,z+j);return feet!==null&&feet<y-10;
      })){
        brush.cliffs++;later.push({...option,late:true});continue;
      }
      const pose={origin:[x,y,z],turns}, row={pose,anchor:(level?ways[0].path:lane).at(-1),...(level&&{detour:true})};
      if (revision()!==epoch) return refuse('stale-frontage');
      let conflict;
      clear(x,z,(i,j)=>{
        if (!reservedAt(i,y,j)) {
          // An immovable legacy feature on the face the stock brush must
          // clear cannot be repaired by trying a neighboring overlapping pad.
          if (world.get(i,y,j)!==BLOCK.AIR && world.base.legacyBlockAt(i,y,j)!==baseBlock(i,y,j,seed)) {
            conflict={reason:'legacy-landmark',at:[i,y,j]};return true;
          }
          // Every raised platform column needs a clear original face halo.
          if(world.get(i,y-1,j)===BLOCK.AIR)for(const [u,v] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]) {
            if(!inside(u,v)){conflict={reason:'outside-biome-fill-neighbor',at:[u,y-1,v]};return true;}
            if(reservedAt(u,y-1,v)){conflict={reason:'reserved-fill-neighbor',at:[u,y-1,v]};return true;}
          }
          return false;
        }
        conflict={at:[i,y,j],reason:!inside(i,j)?'outside-region-or-biome':'reserved-parcel'};
        for (let a=i-1;a<=i+1;a++) for(let c=j-1;c<=j+1;c++) if(water(a,c)) {
          conflict={at:[i,y,j],reason:'water-or-unknown-halo',column:[a,c]};
          return true;
        }
        return true;
      });
      if(!level)for(const point of lane) conflict??=endpointConflict(world,site,point,false,reservedAt);
      if (conflict) { blocked.push({...row,conflict}); continue; }
      if(!stable())return refuse('stale-frontage');
      attempts.push(row);
      // Include the whole Snow emitter envelope and each cell's face neighbors.
      const r=site.biome==='snow'?17:7;
      const district=claimedColumns(world.base,x-r+Math.min(0,ox),z-r+Math.min(0,oz),x+w+r+Math.max(0,ox),z+d+r+Math.max(0,oz),mountainLegacyMask(site)?world:desertWorld,undefined,undefined,mountainLegacyMask(site));
      if (!district) return refuse('unknown-district');
      const outcome=previewInitialHill({world,site,source,contract,catalog,blueprint,before,beforeSha256,pose,ways,...(!level&&{lane}),
        reservedAt:(a,b,c)=>district.has(key(a,c)) || reservedAt(a,b,c),current:()=>revision()===epoch});
      metrics.brush.ms=Math.round(performance.now()-started);
      if (!stable()) return refuse('stale-frontage');
      if(lotBudget.expired(lot)||lotBudget.overallExpired())continue;
      if (outcome.ok) {
        const hillPreview=outcome.proposal;
        row.proposalSha256=hash(hillPreview);if(hillPreview.detour)row.detour=hillPreview.detour.kind;
        onPhase?.('grade-or-hill-road');
        if (stageVillageHill && (site.classification==='village'||reviewedResidentialTown) && !hillPreview.snowCover) {
          const {stageInitialPrestigeHill}=await import('./stage-initial-prestige-hill.mjs');
          const stage=await stageInitialPrestigeHill({world,storage,site,catalog,preview:hillPreview,buildHearthsDoorSuccessor});
          if(!stable())return refuse('stale-frontage');
          if(stage.ok && ownerReview(stage) && (!reviewedResidentialTown||verifyDesertTownPassiveStagePair(desertTownPassive,{scope:stage.scope,planBytes:stage.planBytes,placement:stage.placement,paving:stage.paving},beforeSha256)) && !lotBudget.overallExpired() && !lotBudget.expired(lot))
            return {ok:true,state:stage.state,metrics,planSha256:stage.planSha256,hill:stage.hill,hillPreview,
              pair:{scope:stage.scope,proposal:stage.proposal,planBytes:stage.planBytes,placement:stage.placement,paving:stage.paving}};
          const mountRefusals=brush.mountRefusals??=[];
          mountRefusals.push({pose,state:stage.state,detail:stage.detail});
          continue;
        }
        return {...refuse('hill-proposal-needs-independent-review'),hillPreview};
      }
      Object.assign(row,outcome);
      if(outcome.at&&clearOf(footprintAt(x,z),outcome.at[0],outcome.at[2])<=1)refusals.push({reason:outcome.reason,at:outcome.at,padY:y-1});
    }
    metrics.brush.ms=Math.round(performance.now()-started);
    if(!stable())return refuse('stale-frontage');
  }
  if(lotBudget.timedOut.size)metrics.timedOutLots=[...lotBudget.timedOut];
  return refuse(lotBudget.overallExpired()?'search-timed-out':lotBudget.timedOut.size?'lot-timed-out':'no-verified-frontage-within-bounds');
}

// Private, after the same original six banks, v120 descriptor and reservation checks as the Hearth path.
// The ordinary records are never returned as a Prestige proposal or an install token.
async function planInitialTheater({handle,source,site,world,storage,before,grove,contacts,current,reservedAt,blockedXZ,bounds,metrics,lotBudget,roadBiomeAllowed,roadReservedAt,onPhase}) {
  const {theaterInputs,surveyPairedTheater,checkTheaterSupport,verifyMountedTheater,describePairedTheaterStageRefusal,theaterTurnBasisLabel}=await import('./paired-theater-frontage.mjs');
  const original=theaterInputs(handle,source,site);
  const {planBuildingPlacement,blueprint}=original;
  // Tree clearance, cave fill and hill support are stock Village owners. A Town lot has to stand without them.
  const village=site.classification==='village';
  const preparePlacement=village?prepareHearthVillagePlacement:prepareHearthTownPlacement;
  const prepareRoadPlacement=village?prepareVillageRoadPlacement:prepareTownRoadPlacement;
  const snow=village && site.biome==='snow' && !grove;
  const forest=village && site.biome==='enchanted-forest' && !grove;
  const naturalTrees=forest||snow;
  const snowProbes=new Map();
  const forestProofs=new Map(), forestDenied=new Set();
  const forestMetrics=naturalTrees&&(metrics[ snow?'snowTheaterTrees':'forestTheaterTrees' ]={sourceProofs:0,denied:0});
  // Lazily query exact source provenance only for trees contacted by evaluated parcels.
  // The survey is read-only and never exports these broad cached air projections.
  const cleared=grove ? treesCleared(world,grove.has) : !naturalTrees ? world : generatedTreeClearanceView(world,(x,y,z)=>{
    const k=worldKey(x,y,z);
    if(forestProofs.has(k))return true;
    if(forestDenied.has(k))return false;
    if(snow){
      const id=world.get(x,y,z);
      if(![BLOCK.WOOD,271,273,274,281,283,306,369,370,371,372,406,407,408].includes(id)&&!isForestCanopyClearanceMaterial(id,world,x,y,z))return false;
      const row=inspectPrestigeSnowBearing(world,site,x,z,{reservedAt,cutAt:[x,y,z]});
      if(!row.ok||!row.plan?.cells?.length){forestDenied.add(k);forestMetrics.denied++;return false;}
      snowProbes.set(k,[x,y,z]);
      for(const {at} of row.plan.cells)forestProofs.set(worldKey(...at),at);
      forestMetrics.sourceProofs++;
      return forestProofs.has(k);
    }
    if(!isForestCanopyClearanceMaterial(world.get(x,y,z),world,x,y,z))return false;
    const proof=planGeneratedTreeClearance(world,{probes:[[x,y,z]],reservedAt});
    if(!proof.ok||!proof.cells.length){forestDenied.add(k);forestMetrics.denied++;return false;}
    for(const {at} of proof.cells)forestProofs.set(worldKey(...at),at);
    forestMetrics.sourceProofs++;
    return forestProofs.has(k);
  });
  const hillChoices=[];
  const canTryHill=forest||village && site.biome==='mountain';
  onPhase?.('paired-theater-stock-survey');
  let result=surveyPairedTheater({input:original,site,world:cleared,pavingWorld:world,reservedAt,blockedXZ,bounds,metrics,lotBudget,roadBiomeAllowed,roadReservedAt,
    onFootingRefused:canTryHill?(pose,contract)=>addTheaterHillChoice(hillChoices,pose,contract,4*(2*(bounds.radius??48)+1)**2):undefined,repairBearing:village?(x,z)=>planPrestigeBearingGap(world,site,x,z,{reservedAt,view:cleared}):undefined});
  let firstFailure;
  while(result.candidate){
    const {candidate,road,options,placement}=result;
    const useCave=Boolean(result.gapFills?.length);
    const input={...original,placement};
    const {plan,approaches}=candidate;
    if(lotBudget.overallExpired())return {ok:false,state:'search-timed-out',metrics};
    const lot=key(plan.origin[0],plan.origin[2]);
    function advanceTimedOut(){
      metrics.timedOutLots=[...lotBudget.timedOut];
      return result.next?.()??{};
    }
    if(lotBudget.expired(lot)){result=advanceTimedOut();continue;}
    const contractPin=original.placements ? source.turnContracts.find(p=>p.turns===plan.turns)?.placementContractSha256 :
      source.placementContractSha256;
    const basis=original.placements ? {basis:theaterTurnBasisLabel(handle),turnBasisSha256:handle.turnBasisSha256,
      placementContractSha256:contractPin,turns:plan.turns} : undefined;
    const currentSource=()=>current() && hash(blueprint)===source.sourceVersion && hash(placement)===contractPin &&
      (!basis || hash(source.turnContracts)===handle.turnBasisSha256);
    if(!currentSource())return {ok:false,state:'changed-source-or-before',metrics};
    try {
      // A surveyed tree release is optional. Retain every authenticated tree if
      // the selected exact footprint, lanes, road and proposed gap fills are disjoint.
      // Restoring its raw collision and claims is mandatory before any recheck/write.
      const retained=retainDisjointTheaterGrove({grove,candidate,road,setbacks:placement.setbacks,gapFills:result.gapFills});
      const selectedGrove=retained?undefined:grove,selectedContacts=retained?undefined:contacts;
      const selectedReservedAt=retained?(x,y,z)=>retained.has(key(x,z))||reservedAt(x,y,z):reservedAt;
      const selectedRoadReservedAt=retained?(x,y,z)=>retained.has(key(x,z))||roadReservedAt(x,y,z):roadReservedAt;
      const selectedRoadReserved=retained?(x,z)=>retained.has(key(x,z))||road.reserved(x,z):road.reserved;
      if(retained)metrics.retainedUnrelatedGroveColumns=(metrics.retainedUnrelatedGroveColumns??0)+retained.size;
      // Every actually released tree must stand on this plot, its lanes or street end.
      // Mixed/ambiguous groups retain the original strict unrelated-tree refusal.
      const {min,max}=plan.bounds, s=placement.setbacks, lanes=new Set([...approaches.flat(),...road.route].map(([a,,b])=>key(a,b)));
      for(const at of selectedContacts??[])assert((selectedContacts.length===1?selectedGrove.record.cells:world.base.liveDistrictAt(at[0],at[2]).trees.find(t=>
        t.cells.some(([a,b,c])=>a===at[0]&&b===at[1]&&c===at[2])).cells).some(([a,,b])=>lanes.has(key(a,b)) ||
        a>=min[0]-s && a<max[0]+s && b>=min[2]-s && b<max[2]+s),'unrelated-grove');
      let exactWorld=retained?world:cleared, forestTrees;
      if(naturalTrees){
        const {min,max}=plan.bounds, edge=placement.setbacks, lanes=[...approaches.flat(),...road.route];
        const laneKeys=new Set(lanes.map(([a,,b])=>key(a,b)));
        const inScope=(a,b,c)=>(a>=min[0]-edge&&a<max[0]+edge&&c>=min[2]-edge&&c<max[2]+edge)||laneKeys.has(key(a,c));
        const contacts=[...(snow?snowProbes:forestProofs).values()].filter(at=>inScope(...at));
        if(contacts.length){
          const p=snow?planSnowTreeClearance(world,site,{probes:contacts,reservedAt}):planGeneratedTreeClearance(world,{probes:contacts,reservedAt});
          assert(p.ok && p.cells.length,p.reason??'missing-selected-forest-proof');
          exactWorld=generatedTreeClearanceView(world,p.cells);
          forestTrees={kind:snow?'ordinary-snow-theater':'ordinary-forest-theater',contacts,reservedAt,
            record:JSON.stringify({...(snow?{groups:p.groups}:{trees:p.trees}),cells:p.cells.map(({at,material})=>[...at,material])}),before:JSON.stringify(before)};
        }else exactWorld=world;
      }
      let ordinaryTheaterCave;
      if(useCave){
        assert(!selectedGrove,'mixed-temperate-grove-and-cave');
        const proven=rederivePrestigeBearingGaps(world,site,result.gapFills,{reservedAt:selectedReservedAt,view:exactWorld});
        assert(proven,'stale-theater-cave-fill');
        ordinaryTheaterCave={...proven,before:JSON.stringify(before),reservedAt:selectedReservedAt};
        exactWorld=prestigeBearingGapView(exactWorld,proven.fills);
      }
      checkTheaterSupport(exactWorld,candidate,selectedReservedAt,selectedGrove?.inspectFill);
      const exactBearing=(x,z)=>readSettlementPlotBearing(exactWorld,x,z,settlementBiomeAt(x,z,world.seed));
      const exactReserved=(x,z,road=false)=>{
        const foreign=settlementBiomeAt(x,z,world.seed)!==site.biome;
        if(foreign&&(!road||roadBiomeAllowed(x,z)!==true))return true;
        const col=exactBearing(x,z);
        return !col||col.water||(foreign?selectedRoadReservedAt:selectedReservedAt)(x,col.topY,z)!==false;
      };
      const replay=naturalTrees||useCave||retained?{...options,bearingColumnAt:exactBearing,isReserved:exactReserved,
        approachReserved:(x,z)=>exactReserved(x,z,true),approachSurfaceAt:(x,z)=>exactReserved(x,z,true)?null:
          {topY:exactBearing(x,z).topY,bearing:true,kind:settlementBiomeAt(x,z,world.seed)}}:options;
      // Re-evaluate the exact selected threshold, footprint and outlet without remote trial trees.
      if(naturalTrees||useCave||retained)assert(road.route.every(([a,b,c])=>!endpointConflict(exactWorld,site,[a,b,c],false,
          (x,y,z)=>settlementBiomeAt(x,z,world.seed)===site.biome?selectedReservedAt(x,y,z):selectedRoadReservedAt(x,y,z),roadBiomeAllowed)) &&
        verifyPavedVillageConnections(exactWorld,[road.route]).ok,'theater-exact-road-refused');
      if(retained){
        const rawRoad=prepareVillageRoad(world,{site,routes:[road.route],retainNaturalApproaches:true,reserved:selectedRoadReserved,roadBiomeAllowed:road.roadBiomeAllowed});
        assert(rawRoad?.isCurrent()&&rawRoad.cells.every(c=>!pavingProtection(world,c.at)),'retained-grove-raw-road-refused');
        assert.deepEqual(rawRoad.cells,road.cells,'retained-grove-changed-paving');
      }
      const fresh=preparePlacement(()=>exactWorld,site,placement,planBuildingPlacement,candidate,replay);
      assert(fresh.ok,fresh.reason);
      const stable=()=>currentSource() && !fresh.checkRevision();
      onPhase?.('theater-stock-materializer');
      const materializer=await prepareSettlementMaterializer({world,...(!selectedGrove && !forestTrees && !ordinaryTheaterCave && {priorSave:before}),
        survey:{site,plots:[{candidate}],isCurrent:stable,
          ...(selectedGrove && {trees:{contacts:selectedContacts,reservedAt:selectedReservedAt,record:JSON.stringify(selectedGrove.record),before:JSON.stringify(before)}}),...(forestTrees && {trees:forestTrees}),...(ordinaryTheaterCave&&{ordinaryTheaterCave})},
        catalog:{get:id=>id===source.canonicalId?{sourceVersion:source.sourceVersion,placement}:null,loadBlueprint:async(id,o)=>id===source.canonicalId && o.version===source.sourceVersion &&
          o.settlement===site.classification?blueprint:null}});
      if(lotBudget.expired(lot)||lotBudget.overallExpired()){result=advanceTimedOut();continue;}
      const placed=materializer.stage(storage);
      assert(placed.ok,placed.state);
      const {scope,record}=placed;
      function reopen(bytes) {
        const {stage}=openVillagePlacementStage(bytes,scope);
        const bank=draftVillagePlacementStorage(world.seed,stage.staged);
        const opened=openM2World(bank,planM2WorldChoice(String(world.seed)));
        assert.equal(opened.source,'primary');
        mountSettlementConstruction(opened.world,bank,{includePack3:true,allowCompactPack1:true});
        assert.deepEqual(readVillagePlacementSave(bank,world.seed,{includePack3:true}),stage.staged);
        return {bank,loaded:opened.world,stage};
      }
      const {bank,loaded,stage}=reopen(record);
      assert.deepEqual(stage.before,before);
      assert.deepEqual(stage.plots,[{canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,origin:plan.origin,turns:plan.turns}]);
      onPhase?.('theater-stock-road');
      const paved=prepareRoadPlacement({getWorld:()=>loaded,storage:bank,site,plots:[plan],
        routes:[road.route],retainNaturalApproaches:true,verifyNavigation:true,retainPack3Owner:true,reserved:selectedRoadReserved,roadBiomeAllowed:road.roadBiomeAllowed});
      assert(paved.ok,paved.state);
      assert(consecutiveVillageRoadStages(record,paved.record,scope));
      const final=reopen(paved.record);
      assert.deepEqual(final.stage.road,road.cells);
      if(retained)for(const [x,y,z] of grove.record.cells){
        assert.equal(final.loaded.get(x,y,z),world.get(x,y,z),'retained-grove-physical-cell-changed');
        assert(!final.loaded.base.edits.has(worldKey(x,y,z))&&!final.loaded.edits.has(worldKey(x,y,z)),
          'retained-grove-was-edited');
      }
      if(ordinaryTheaterCave)for(const {at,fill} of ordinaryTheaterCave.fills)
        assert.equal(final.loaded.get(...at),fill,'lost theater cave fill on cold reopen');
      const walks=verifyMountedTheater(final.loaded,input,candidate,road.route);
      assert(stable() && fresh.recheck().ok,'stale theater draft');
      if(lotBudget.expired(lot)||lotBudget.overallExpired()){result=advanceTimedOut();continue;}
      return {ok:true,state:'detached-ordinary-theater',metrics,...(basis && {selectedContract:basis}),pose:{origin:plan.origin,turns:plan.turns},
        foundationCells:plan.foundationCells,contacts:placement.foundations.length,approaches,route:road.route,
        ...(ordinaryTheaterCave&&{caveFill:{columns:ordinaryTheaterCave.columns,cells:ordinaryTheaterCave.fills.length}}),
        entrances:walks.map(w=>({door:w.entrance,forward:w.forward.ok,reverse:w.reverse.ok})),
        ordinary:{placement:record,paving:paved.record,scope}};
    } catch(e) {
      const refusal=describePairedTheaterStageRefusal(e,plan);
      if(!currentSource())return {ok:false,state:'changed-source-or-before',metrics};
      firstFailure??={ok:false,state:'paired-theater-stage-refused',...refusal,metrics};
      // An authenticated archived fixed turn can try another actual plot too.
      // The source and overall lot budget are rechecked above on every draft.
      (metrics.stageRefusals??=[]).push(refusal);
      if(!result.next)break;
      result=result.next();
    }
  }
  metrics.hillCandidateCount=hillChoices.length;
  for(const hillChoice of rankTheaterHillChoices(hillChoices,forest?4:8)){
    if(lotBudget.overallExpired())break;
    try{
      const {stageOrdinaryTheaterHill}=await import('./stage-ordinary-theater-hill.mjs');
      const hill=await stageOrdinaryTheaterHill({world,site,before,source,handle,input:original,...hillChoice,forestProofs,
        current,reservedAt,blockedXZ,roadBiomeAllowed,roadReservedAt,bounds,lotBudget});
      if(hill.ok)return {...hill,metrics:{...metrics,ordinaryTheaterHill:hill.metrics}};
      (metrics.ordinaryTheaterHillAttempts??=[]).push({origin:hillChoice.pose.origin,reason:hill.reason,at:hill.at});metrics.ordinaryTheaterHill={reason:hill.reason,at:hill.at};
    }catch(e){metrics.ordinaryTheaterHill={reason:e.message};}
  }
  return lotBudget.overallExpired()?{ok:false,state:'search-timed-out',metrics}:lotBudget.timedOut.size?{ok:false,state:'lot-timed-out',metrics}:
    firstFailure??{ok:false,state:'no-paired-theater-frontage',metrics};
}

