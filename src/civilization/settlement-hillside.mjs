import {authoredBareRecessFacing} from './authored-bare-recess.mjs';
import {sourcePairedRecess,verifyDeepPairedTreads} from './deep-paired-recess.mjs';
import {highpassAuthoredPassage,previewHighpassPassage} from './highpass-passage.mjs';
import {matchesComposedHillJointRoad,readComposedHillJointRoadBearing,isInitialHillJointRoad} from './prestige-hill-composed.mjs';
import { bindReviewedHillFooting, isReviewedHillFooting } from './reviewed-hill-footing.mjs';
import { derivePrestigeFirstExteriorFooting, deriveRetainedTwoTread, deriveInitialTwoTread, retainedFirstTreadLane } from './settlement-first-exterior-footing.mjs';
import { hasExactPrestigeApproachFill, projectPrestigeApproachFill } from './prestige-approach-fill.mjs';
import { matchesPrestigePavedRoute } from './prestige-paved-route.mjs';
import { connectorRoadPointLimit, endpointConflict, pavingProtection } from './prestige-road-detour.mjs';
import { STEP_HEIGHT } from '../physics.mjs';
import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { physicalCellY, PHYSICAL_MAX_Y } from '../world-height.mjs';
import { orientFoundationContact } from './settlement-foundation-centers.mjs';
import { inSettlementSiteRegion, maxSettlementEntranceCuts, maxSettlementTerrainCutDepth,
  previewSettlementEntranceCuts } from './settlement-entrance-cuts.mjs';
import { planPrestigeBearingGap, prestigeBearingGapView, planPrestigeAdjacentCaveFills, inspectPrestigeCaveFoundationColumn } from './prestige-bearing-gap.mjs';

import { settlementFootingContacts } from './settlement-footing-fills.mjs';
import { maxSettlementFootprintCuts } from './settlement-footprint-cuts.mjs';
import { readSettlementPlotBearing, settlementBiomeAt, settlementCellProtected } from './site-discovery.mjs';
import { inspectTemperateGrove, inspectTemperateGroveBatch, inspectTerrainPreparationCell, inspectPrestigeOrdinaryCaveAdjacentCut } from './terrain-preparation-protection.mjs';
import { maxPrestigeBrushEdits } from './prestige-hill-brush.mjs';
import { planGeneratedTreeClearance, generatedTreeClearanceView, maxGeneratedTreeClearanceCells } from './prestige-generated-trees.mjs';
import {planSnowTreeClearance} from './prestige-snow-bearing.mjs';
import { isSharedYardEdge, proveSoftYardBorder, softMarginGeometry } from './prestige-soft-border.mjs';
import { hasWalkableSettlementEntrance, verifyPavedVillageConnections } from './village-connection.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

const issued = new WeakMap();

// Prestige only. This limits the depth of actual authorized intersections,
// never the size of the excavation or the amount of foundation fill.
export const maxPrestigeTerrainCutDepth = 5;
// Prestige's authenticated original sets the total earthwork budget; ordinary
// settlement's legacy 24-cell preparation policy remains unchanged.
export function prestigeFootprintCutBudget(contract){return Number.isSafeInteger(contract?.maxFoundationCells)&&contract.maxFoundationCells>0?Math.min(contract.maxFoundationCells,maxPrestigeBrushEdits):0;}

// This is the existing direct short-road shape, not a reviewed long-route permit.
// Preserve the submitted town geometry. The returned lane is a support probe only.
export function shortConnectorTreadLane({world,site,approach,road,local,reservedAt}) {
  if(!Array.isArray(approach)||approach.length<3||
     !deferredRoadMatchesInput(road,approach.at(-1),local,site)||
     road.route.length!==3||road.cells.length!==1) return null;
  const [start,middle,anchor]=road.route,{at,prior}=road.cells[0];
  const steps=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[2]-b[2])===1;
  if(!steps(start,middle)||!steps(middle,anchor)||
     same([start[0],start[2]],[anchor[0],anchor[2]])||
     !same(at,[middle[0],middle[1]-1,middle[2]])||
     world.get(...at)!==prior||world.getPack2State?.(...at)!==null||
     reservedAt(...at)!==false||pavingProtection(world,at)||
     approach.some(a=>[middle,anchor].some(b=>a[0]===b[0]&&a[2]===b[2]))) return null;
  const floor=[anchor[0],anchor[1]-1,anchor[2]];
  if(world.get(...floor)!==VILLAGE_ROAD_PAVING_ID||world.base?.get(...floor)!==BLOCK.AIR||
     world.getPack2State?.(...floor)?.id!==VILLAGE_ROAD_PAVING_ID)return null;
  return [...approach,middle,anchor];
}
const directions = ['north', 'east', 'south', 'west'];
const vector = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fail = (reason, at) => ({ ok: false, reason, ...(at && { at }) });
const tuple = at => Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger);

function roadFeet(world, at) {
  const [x, feet, z] = at;
  return world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID
    ? pavedRoadPosition(world, x, feet, z).feet : feet;
}

function groundedLane(world, lane, threshold) {
  let last = threshold[1];
  for (const [x, y, z] of lane) {
    const feet = roadFeet(world, [x, y, z]);
    if (Math.abs(feet - last) > STEP_HEIGHT ||
        collides(world, x + .5, feet, z + .5) ||
        !collides(world, x + .5, feet - .002, z + .5)) return false;
    last = feet;
  }
  return true;
}

function exactPorts(world, site, bounds, threshold, lane, reservedAt, occupied, hillFooting, walkingWorld=world) {
  return {
    isClear(box) {
      const full = occupied && same(box, bounds);
      if (full) return occupied.every(at => world.get(...at) === BLOCK.AIR);
      for (let z = box.min[2]; z < box.max[2]; z++) for (let x = box.min[0]; x < box.max[0]; x++) {
        for (let y = box.min[1]; y < box.max[1]; y++)
          if (reservedAt(x, y, z) !== false || world.get(x, y, z) !== BLOCK.AIR) return false;
      }
      return true;
    },
    surfaceAt(x, z) {
      if (settlementBiomeAt(x, z, world.seed) !== site.biome) return null;
      const raised = hillFooting?.surfaceAt(world, x, z);
      if (raised) return raised;
      const bearing = readSettlementPlotBearing(world, x, z, site.biome);
      return bearing && !bearing.water ? { ...bearing, bearing: true,
        kind: site.biome === 'enchanted-forest' ? 'enchanted' : site.biome } : null;
    },
    canUseEntrance(anchor) {
      return same(anchor.at, threshold) && groundedLane(walkingWorld, lane.slice(0, 1), threshold);
    },
    canConnectRoad(anchor) {
      return same(anchor.at, threshold) && groundedLane(walkingWorld, lane, threshold);
    },
  };
}

// New streets and other unanchored paving keep the original short-road limit.
const shortRoadPoints = 9;
function deferredRoadMatchesInput(road, terminal, local, site, pointLimit = shortRoadPoints) {
  return Array.isArray(road?.route) && road.route.length >= 3 && road.route.length <= pointLimit &&
    road.route.every(at => tuple(at) && !local(at[0], at[2]) && inSettlementSiteRegion(site, at[0], at[2])) &&
    same(road.route[0], terminal) && Array.isArray(road.cells) && road.cells.length > 0 &&
    road.cells.length < road.route.length - 1 && road.cells.every(cell =>
      tuple(cell?.at) && Number.isSafeInteger(cell.prior) &&
      cell.state?.id === VILLAGE_ROAD_PAVING_ID && [0, 1].includes(cell.state.rotation));
}

/** Explicit, fixed-pose receiver for one admitted Hearth layout. The caller
 * supplies the exact catalog blueprint and an owner-reviewed road-facing lane.
 * Only the existing Builder planner can validate the resulting placement.
 */
export function prepareHillsideReceiver(input) {
  const {caveBearingColumns,world,site,catalog,canonicalId,pose,approach,deferredRoad,reservedAt,preflight,caveBefore,prestige}=input;
  if(caveBearingColumns===undefined)return prepareHillsideTreeReceiver(input);
  const contract=catalog?.get(canonicalId)?.placement;
  if(!prestige||!contract||!tuple(pose?.origin)||!Array.isArray(approach)||!Array.isArray(caveBearingColumns)||
     !caveBearingColumns.length||caveBearingColumns.length>contract.foundations.length+approach.length+(deferredRoad?.route?.length??0)||
     caveBearingColumns.some(at=>!Array.isArray(at)||at.length!==2||!at.every(Number.isSafeInteger))||
     new Set(caveBearingColumns.map(at=>at.join(","))).size!==caveBearingColumns.length||typeof reservedAt!=="function"||
     !preflight&&typeof caveBefore!=="string"||input.reviewedHillFooting||input.sharedYardEdge||input.pavedRoute||
     input.composedHillJointRoad||input.temperateTreeAt!==undefined||input.temperateTreeContacts!==undefined)return fail("unsupported-cave-bearing-receiver");
  const supported=new Set([...settlementFootingContacts(contract,pose),...approach.map(([x,,z])=>[x,z]),...(deferredRoad?.route??[]).map(([x,,z])=>[x,z])].map(at=>at.join(",")));
  if(caveBearingColumns.some(at=>!supported.has(at.join(","))))return fail("unrelated-cave-bearing");
  const columns=[],fills=[];
  for(const [x,z] of caveBearingColumns){
    const proof=planPrestigeBearingGap(world,site,x,z,{reservedAt});
    if(!proof.ok||!proof.fills.length)return fail(proof.reason??"unverified-cave-bearing",[x,0,z]);
    columns.push({x,z,topY:proof.cap,cells:proof.fills.map(({at,material,fill})=>[...at,material,fill])});fills.push(...proof.fills);
  }
  if(fills.length>maxPrestigeBrushEdits)return fail("cave-bearing-budget");
  const result=prepareHillsideTreeReceiver({...input,caveBearingColumns:undefined,caveBefore:undefined,world:prestigeBearingGapView(world,fills)});
  if(!result.ok||preflight)return result;
  const proof=issued.get(result.candidate);
  if(!proof)return fail("unverified-cave-bearing-placement");
  const cuts=JSON.parse(proof.cuts),plan=JSON.parse(proof.plan),keys=new Set(fills.map(row=>worldKey(...row.at)));
  if(cuts.some(({at})=>keys.has(worldKey(...at)))||plan.foundation.some(({x,z,fromY,toYExclusive})=>fills.some(({at:[a,b,c]})=>x===a&&z===c&&b>=fromY&&b<toYExclusive))||
     fills.length+cuts.length+JSON.parse(proof.cutCaveFills??"[]").length+plan.foundationCells+(deferredRoad?.cells?.length??0)+(proof.grove?JSON.parse(proof.grove).cells.length:0)>maxPrestigeBrushEdits)
    return fail("cave-bearing-overlap-or-budget");
  issued.set(result.candidate,{...proof,cave:JSON.stringify({kind:"cave-bearing-gap-v1",columns}),inputs:{...proof.inputs,site:structuredClone(site),caveBearingColumns:structuredClone(caveBearingColumns),caveBefore}});
  return result;
}

function prepareHillsideTreeReceiver(input) {
  const {forestTreeContacts,snowTreeContacts,mountainTreeContacts,world,site,catalog,canonicalId,pose,approach,deferredRoad,reservedAt,treeBefore,prestige,preflight}=input;
  const requested=[forestTreeContacts,snowTreeContacts,mountainTreeContacts].filter(v=>v!==undefined);
  if(!requested.length)return prepareHillsideReceiverCore(input);
  if(requested.length!==1)return fail('mixed-tree-receiver');
  const snow=snowTreeContacts!==undefined, mountain=mountainTreeContacts!==undefined, [contacts]=requested;
  const biome=snow?'snow':mountain?'mountain':'enchanted-forest';
  const field=snow?'snowTreeContacts':mountain?'mountainTreeContacts':'forestTreeContacts';
  const entry=catalog?.get(canonicalId),contract=entry?.placement;
  if(!prestige||site?.biome!==biome||mountain&&!['village','town'].includes(site.classification)||entry?.biome!==site.biome||!contract||!tuple(pose?.origin)||
     !Array.isArray(contacts)||!contacts.length||!contacts.every(tuple)||
     !Array.isArray(approach)||typeof reservedAt!=='function'||!preflight&&!treeBefore||
     input.temperateTreeAt!==undefined||input.temperateTreeContacts!==undefined||input.reviewedHillFooting||
     input.sharedYardEdge||input.pavedRoute||input.composedHillJointRoad)return fail('unsupported-forest-tree-receiver');
  const [x,y,z]=pose.origin,[width,height,depth]=contract.dimensions,[w,d]=pose.turns%2?[depth,width]:[width,depth];
  const foundation=new Set(contract.foundations.map(([a,b])=>{const [u,v]=orientFoundationContact(a,b,width,depth,pose.turns);return (x+u)+','+(z+v)}));
  const lanes=new Set([...approach,...(deferredRoad?.route??[])].map(([a,,b])=>a+','+b));
  // Only tree groups intersecting actual authored building contacts/volume or
  // the exact access lane may be requested. No arbitrary forest clearing.
  if(contacts.some(([a,b,c])=>!foundation.has(a+','+c)&&!(a>=x&&a<x+w&&c>=z&&c<z+d&&b>=y&&b<y+height)&&!lanes.has(a+','+c)))
    return fail('unrelated-forest-tree');
  const clearance=snow?planSnowTreeClearance(world,site,{probes:contacts,reservedAt}):planGeneratedTreeClearance(world,{probes:contacts,reservedAt,biome});
  if(!clearance.ok||!clearance.cells.length)return fail(clearance.reason??'empty-forest-tree-repair',clearance.at);
  const view=generatedTreeClearanceView(world,clearance.cells);
  const result=prepareHillsideReceiverCore({...input,forestTreeContacts:undefined,snowTreeContacts:undefined,mountainTreeContacts:undefined,treeBefore:undefined,world:view});
  if(!result.ok||preflight)return result;
  const proof=issued.get(result.candidate);
  if(!proof)return fail('unverified-forest-tree-placement');
  const terrain=JSON.parse(proof.plan),cuts=JSON.parse(proof.cuts);
  if(!Number.isSafeInteger(terrain.foundationCells)||clearance.cells.length+cuts.length+terrain.foundationCells+(deferredRoad?.cells?.length??0)>maxGeneratedTreeClearanceCells)return fail('forest-brush-budget');
  const record={...(snow?{kind:'snow-tree-bearing-v1',groups:clearance.groups}:{kind:mountain?'generated-mountain-conifer-v1':'generated-forest-tree-v1',trees:clearance.trees}),cells:clearance.cells.map(({at,material})=>[...at,material])};
  issued.set(result.candidate,{...proof,grove:JSON.stringify(record),inputs:{...proof.inputs,site:structuredClone(site),[field]:structuredClone(contacts),treeBefore}});
  return result;
}

function prepareHillsideReceiverCore({ world, site, catalog, blueprint, canonicalId, pose, approach,
  reservedAt, deferredRoad, knownEmptyOwners = [], enabled = true, prestige = false, pavedRoute, approachFill, preflight = false,
  sharedYardEdge, reviewedHillFooting, hillFootingStorage, composedHillJointRoad, raisedBeforeSha256, temperateTreeAt, temperateTreeContacts, treeBefore }) {
  if(composedHillJointRoad!==undefined&&(!prestige||!deferredRoad||pavedRoute!==undefined||approachFill!==undefined||
    !matchesComposedHillJointRoad(composedHillJointRoad,{scope:{site:site?.id,seed:world?.seed,generator:world?.base?.generationProfile?.generator},
      original:{canonicalId,sourceVersion:catalog?.get(canonicalId)?.sourceVersion},pose,footing:reviewedHillFooting,
      road:deferredRoad,approach,raisedBeforeSha256})))return fail('unverified-composed-hill-joint-road');
  if (reviewedHillFooting !== undefined && (!prestige || deferredRoad && composedHillJointRoad===undefined || !isReviewedHillFooting(reviewedHillFooting))) return fail('unverified-hill-footing');
  if (sharedYardEdge !== undefined && (!prestige || !isSharedYardEdge(sharedYardEdge))) return fail('hillside-input');
  if (approachFill !== undefined && (!prestige || !pavedRoute || !deferredRoad))
    return fail('unverified-approach-fill');
  if (preflight && !prestige) return fail('invalid-hillside-preflight');
  const requestedApproachFill = approachFill;
  let derivedApproachFill = false, recessLanding;
  const conflicts = preflight ? [] : null;
  function record(refusal, kind, writeAt) {
    if (!conflicts) return refusal;
    conflicts.push({ kind, reason: refusal.reason, ...(refusal.at && { at: refusal.at }),
      ...(writeAt && { writeAt }), ...(refusal.protection && { protection: refusal.protection, observedAt: refusal.observedAt }) });
    return null;
  }
  const entry = catalog?.get(canonicalId);
  const contract = entry?.placement;
  if (!contract || blueprint?.id !== canonicalId || !tuple(pose?.origin) ||
      !contract.orientations.includes(pose.turns) || !entry.settlements.includes(site?.classification) ||
      !['village', 'town', 'city'].includes(site.classification) || typeof reservedAt !== 'function' ||
      contract.entrances.length !== 1 || !contract.entrances[0].road ||
      !Array.isArray(approach) || approach.length < 3 || approach.length > 5 ||
      !approach.every(at => tuple(at) && (!preflight || physicalCellY(at[1])))) return fail('hillside-input');
  const { origin, turns } = pose;
  const [x, y, z] = origin;
  const hillFooting = reviewedHillFooting === undefined ? undefined : bindReviewedHillFooting({
    proof: reviewedHillFooting, world, storage: hillFootingStorage, site, pose, contract, reservedAt,
    scope: { site: site.id, seed: world.seed, generator: world.base.generationProfile.generator },
    original: { canonicalId, sourceVersion: entry.sourceVersion },
  });
  if (reviewedHillFooting !== undefined && !hillFooting) return fail('unverified-hill-footing');

  const [width, height, depth] = contract.dimensions;
  const setback = contract.setbacks;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  const bounds = { min: [x - setback, y, z - setback], max: [x + w + setback, y + height, z + d + setback] };
  const toWorld = ([lx, ly, lz]) => {
    const [dx, dz] = orientFoundationContact(lx, lz, width, depth, turns);
    return [x + dx, y + ly, z + dz];
  };
  const threshold = toWorld(contract.entrances[0].at);
  const facing = (directions.indexOf(contract.entrances[0].facing) + turns) % 4;
  const local = (a, b) => a >= x && a < x + w && b >= z && b < z + d;
  const [dx, dz] = vector[facing];
  const lip = [threshold[0] + dx, threshold[1], threshold[2] + dz];
  const recessed = local(lip[0], lip[2]);
  const authoredPassage=prestige&&deferredRoad&&!reviewedHillFooting&&!sharedYardEdge&&!pavedRoute&&site.classification==='village'?highpassAuthoredPassage(blueprint,contract,turns):null;
  const pairedSource=prestige&&deferredRoad&&!reviewedHillFooting&&!sharedYardEdge&&!pavedRoute&&(site.classification==='village'||site.classification==='town'&&entry.category==='greenhouse')&&turns===0&&dx===0&&dz===-1?sourcePairedRecess(blueprint):null;
  const pairedDeep=pairedSource&&same(toWorld(pairedSource.at),threshold);
  const bareRecess=prestige&&deferredRoad&&!reviewedHillFooting&&!sharedYardEdge&&!pavedRoute&&site.classification==='village'?authoredBareRecessFacing(blueprint):null;
  const exactBareRecess=bareRecess?.facing===contract.entrances[0].facing&&blueprint.portals.some(p=>p.from==='outside'&&same(toWorld(p.at),threshold));
  let pairedTreads;
  let recessProof;
  const outerTreads = [];
  if (recessed) {
    const porchFloor = [lip[0], lip[1] - 1, lip[2]];
    const hasPorch = blueprint.portals?.some(portal => portal.from === 'outside' &&
      portal.passable === true && same(toWorld(portal.at), threshold)) &&
      blueprint.walkable?.some(at => same(toWorld(at), lip)) &&
      blueprint.placements?.some(cell => ['floor', 'foundation'].includes(cell.role) &&
        cell.occupancy?.kind === 'full-cell' && same(toWorld(cell.at), porchFloor));
    if (reservedAt(...lip) !== false) return fail('unverified-porch', lip);
    if (!hasPorch) {
      let outside = [lip[0] + dx, lip[1], lip[2] + dz];
      const inside = [threshold[0] - dx, threshold[1], threshold[2] - dz];
      const floorAt = at => [at[0], at[1] - 1, at[2]];
      const headAt = at => [at[0], at[1] + 1, at[2]];
      const fullAuthored = at => blueprint.placements?.some(cell =>
        ['floor', 'foundation'].includes(cell.role) && cell.occupancy?.kind === 'full-cell' &&
        same(toWorld(cell.at), at));
      const shaft = [porchFloor, lip, headAt(lip), threshold, headAt(threshold), inside, headAt(inside)];
      const claimed = (blueprint.placements ?? []).map(cell => cell.at)
        .concat((blueprint.footprintReservations ?? []).flatMap(item => item.extraCells));
      // Beyond the lip every vacant tread must use untouched, independently verified ground.
      // The stock approach still starts outside and never supplies this height.
      if(pairedDeep){
        pairedTreads=verifyDeepPairedTreads({anchor:threshold,depth:pairedSource.at[2],
          readBearing:(a,b)=>inSettlementSiteRegion(site,a,b)&&settlementBiomeAt(a,b,world.seed)===site.biome&&
            readSettlementPlotBearing(world,a,b,site.biome),
          isClear:(at,support)=>physicalCellY(at[1])&&reservedAt(...at)===false&&
            (support||world.get(...at)===BLOCK.AIR)&&
            inspectTerrainPreparationCell(world,at,support?'cut':'fill',{reservedAt,knownEmptyOwners}).ok});
        if(!pairedTreads)return fail('unverified-paired-recess-tread',lip);
      }
      while (local(outside[0], outside[2])) {
        const [a,,b] = outside;
        if (!prestige || !deferredRoad || reviewedHillFooting || sharedYardEdge ||
            (site.classification !== 'village' && !(site.classification==='town'&&entry.category==='greenhouse')) || outerTreads.length>=(exactBareRecess?bareRecess.inset-1:pairedDeep?pairedSource.outerTreads:2) ||
            (!pairedDeep && !exactBareRecess && outerTreads.length===1 && (entry.category!=='greenhouse' || turns!==0 || dx!==0 || dz!==-1 ||
              threshold[1]!==y+1 || threshold[2]!==z+3 || blueprint.walkable.some(at=>{
                const [px,,pz]=toWorld(at);return px===a&&pz>=z&&pz<threshold[2];
              }))) ||
            !inSettlementSiteRegion(site,a,b) || settlementBiomeAt(a,b,world.seed)!==site.biome ||
            !blueprint.portals?.some(p=>p.from==='outside' && p.passable===true &&
              (p.opening==='two-high-physical-opening'||pairedDeep&&p.opening==='three-high paired aperture'||authoredPassage&&p.opening==='passage') && same(toWorld(p.at),threshold)) ||
            claimed.some(at=>!tuple(at) || (toWorld(at)[0]===a && toWorld(at)[2]===b)) ||
            contract.foundations.some(([i,j])=>{const [u,,v]=toWorld([i,0,j]);return u===a && v===b;}))
          return fail('unverified-porch',outside);
        const surface = readSettlementPlotBearing(world,a,b,site.biome);
        if (!surface || surface.water || Math.abs(surface.topY+1-(outerTreads.at(-1)??lip)[1])>1)
          return fail('unverified-outer-tread',outside);
        const outerTread = [a,surface.topY+1,b];
        const cells = [floorAt(outerTread),outerTread,headAt(outerTread)];
        if (cells.some((at,i)=>!physicalCellY(at[1]) || reservedAt(...at)!==false ||
            (i>0 && world.get(...at)!==BLOCK.AIR) ||
            !inspectTerrainPreparationCell(world,at,i===0?'cut':'fill',{reservedAt,knownEmptyOwners}).ok))
          return fail('unverified-outer-tread',outerTread);
        outerTreads.push(outerTread);
        outside=[a+dx,lip[1],b+dz];
      }
      if (!prestige || requestedApproachFill !== undefined || pavedRoute !== undefined ||
          !local(inside[0], inside[2]) ||
          !blueprint.portals?.some(portal => portal.from === 'outside' && portal.passable === true &&
            same(toWorld(portal.at), threshold)) ||
          !blueprint.walkable?.some(at => same(toWorld(at), inside)) ||
          !fullAuthored(floorAt(threshold)) || !fullAuthored(floorAt(inside)) ||
          claimed.some(at => !tuple(at) || shaft.some(cell => same(toWorld(at), cell)&&!(authoredPassage&&same(cell,porchFloor))))) return fail('unverified-porch', lip);
      if(!authoredPassage)recessProof = { porchFloor, shaft, authoredFloors: [floorAt(threshold), floorAt(inside)] };
    }
  }
  const prefix = [lip,...outerTreads];
  let previous = recessed ? prefix.at(-1) : threshold;
  const laneColumns = new Set();
  for (const [i, at] of approach.entries()) {
    const column = `${at[0]},${at[2]}`;
    if (!inSettlementSiteRegion(site, at[0], at[2]) || local(at[0], at[2]) || laneColumns.has(column) ||
        i < approach.length - 1 && reservedAt(...at) !== false ||
        (i === 0 ? at[0] !== previous[0] + dx || at[2] !== previous[2] + dz :
          Math.abs(at[0] - previous[0]) + Math.abs(at[2] - previous[2]) !== 1)) {
      const failure = record(fail('blocked-entry', at), 'approach');
      if (failure) return failure;
    }
    laneColumns.add(column);
    previous = at;
  }
  const options = { settlement: site.classification, version: entry.sourceVersion, origin, turns };
  const stock = terrain => catalog.planPlacement(canonicalId, options, terrain);
  let baseline = 'prestige';
  if (!prestige) {
    const base = stock(exactPorts(world, site, bounds, threshold, approach, reservedAt, undefined, hillFooting));
    if (base?.ok && deferredRoad === undefined)
      return { ok: true, mode: 'stock', candidate: { plan: base, approaches: [approach] } };
    baseline = base?.ok ? 'road' : base?.reason ?? 'catalog-refused';
  }
  if (!enabled || !prestige && !['clearance', 'entrance', 'road'].includes(baseline)) return fail(baseline);
  const terminal = approach.at(-1);
  if (deferredRoad?.retainedLanding!==undefined&&composedHillJointRoad===undefined) return fail('unverified-composed-hill-joint-road');
  if (deferredRoad !== undefined) {
    const pointLimit = prestige ? connectorRoadPointLimit(contract, approach) : shortRoadPoints;
    if (prestige && deferredRoad?.route?.length > pointLimit) return fail('connector-too-long', terminal);
    // Only a final link to a real, unreserved retained cobble gets the extra reach.
    // Initial paving and the authenticated permit path retain their own checks.
    const verifiedRoad = pavedRoute === undefined
      ? deferredRoadMatchesInput(deferredRoad, terminal, local, site, pointLimit) &&
        (deferredRoad.route.length <= shortRoadPoints ||
          !endpointConflict(world, site, terminal, false, reservedAt) &&
          !endpointConflict(world, site, deferredRoad.route.at(-1), true, reservedAt))
      : matchesPrestigePavedRoute(pavedRoute, { world, site, canonicalId, sourceVersion: entry.sourceVersion,
        pose, approach, terminal, road: deferredRoad, approachFill }) &&
        deferredRoad.route.every(at => !local(at[0], at[2]) && inSettlementSiteRegion(site, at[0], at[2]));
    if (!verifiedRoad) {
      const failure = record(fail('unverified-paving', terminal), 'road');
      if (failure) return failure;
    }
    // Review and permits never authorize a paver on a standing protected
    // source. Only planned writes are tested; an unpaved crossing is read-only.
    for (const { at } of Array.isArray(deferredRoad?.cells) ? deferredRoad.cells.filter(cell => tuple(cell?.at)) : []) {
      if (reservedAt(...at) !== false || settlementCellProtected(world, ...at)) continue; // stock road refusal
      const protection = pavingProtection(world, at);
      if (protection==='unknown-natural-occupancy' && isInitialHillJointRoad(composedHillJointRoad) &&
          readComposedHillJointRoadBearing(composedHillJointRoad,world,at[0],at[2],site.biome)?.topY===at[1]) continue;
      if (!protection) continue;
      const failure = record({ ...fail('protected-paving', at), protection, observedAt: at }, 'paving', at);
      if (failure) return failure;
    }
  }
  const [roadX, roadY, roadZ] = terminal;
  if (deferredRoad === undefined && (world.get(roadX, roadY - 1, roadZ) !== VILLAGE_ROAD_PAVING_ID ||
      world.getPack2State?.(roadX, roadY - 1, roadZ)?.id !== VILLAGE_ROAD_PAVING_ID)) {
    const failure = record(fail('missing-paved-socket', terminal), 'approach');
    if (failure) return failure;
  }

  if (!Array.isArray(blueprint.placements) || !Array.isArray(blueprint.walkable) ||
      !blueprint.walkable.length || !blueprint.walkable.every(at=>tuple(at)&&(at[1]===1||authoredPassage)) ||
      !blueprint.placements.every(p=>tuple(p.at))) return fail('hillside-layout-unsupported');
  const slots = new Set(blueprint.placements.filter(p=>['floor','foundation'].includes(p.role))
    .map(({ at })=>worldKey(...at)));
  const interior = [];
  const contacts = new Set(contract.foundations.map(([lx, lz]) => worldKey(lx, 0, lz)));
  // The original foundation also occupies authored cells outside the walk grid.
  if (recessed || prestige) {
    for (const cell of blueprint.placements) {
      const key = worldKey(...cell.at);
      if (slots.has(key) && contacts.has(key)) interior.push(toWorld(cell.at));
    }
  }
  const floors = blueprint.walkable.filter(at=>!authoredPassage||at[1]===1).map(([a, b, c])=>[a, b-1, c]);
  if (floors.some(at=>!slots.has(worldKey(...at)))) return fail('unsupported-authored-floor');
  for (const at of floors) interior.push(toWorld(at), toWorld([at[0], at[1]+1, at[2]]),
    toWorld([at[0], at[1]+2, at[2]]));
  interior.push(threshold, [threshold[0], threshold[1]+1, threshold[2]]);
  if(authoredPassage)interior.push(lip,[lip[0],lip[1]+1,lip[2]]);
  let volume;
  if (prestige) {
    const authored = blueprint.placements.map(({ at }) => at)
      .concat((blueprint.footprintReservations ?? []).flatMap(({ extraCells }) => extraCells));
    for (const at of authored) {
      if (!tuple(at) || at[0] < 0 || at[0] >= width || at[1] < 0 || at[1] >= height || at[2] < 0 || at[2] >= depth)
        return fail('unsupported-occupied-volume', at);
      interior.push(toWorld(at));
    }
    for (const at of interior) {
      if (!local(at[0], at[2]) || at[1] < y || at[1] >= y + height || !physicalCellY(at[1]))
        return fail('unsupported-walk-volume', at);
    }
    volume = [...new Map(interior.map(at => [worldKey(...at), at])).values()];
  }
  // A neighbor's reserved yard edge may be shared only where both parcels prove plain, unused grass (prestige-soft-border).
  const shared = new Map();
  const ownMargin = { bounds, footprint: { min: [x, z], max: [x + w, z + d] }, facing: directions[facing], threshold, lip,
    lanes: approach.concat(Array.isArray(deferredRoad?.route) ? deferredRoad.route : []) };
  for (let pz = bounds.min[2]; pz < bounds.max[2]; pz++) for (let px = bounds.min[0]; px < bounds.max[0]; px++) {
    if (!inSettlementSiteRegion(site, px, pz) || settlementBiomeAt(px, pz, world.seed) !== site.biome ||
        reservedAt(px, y, pz) !== false) {
      if (sharedYardEdge && inSettlementSiteRegion(site, px, pz) && settlementBiomeAt(px, pz, world.seed) === site.biome &&
          softMarginGeometry(ownMargin, px, pz) && sharedYardEdge.allows(px, pz)) {
        shared.set(px + ',' + pz, [px, pz]);
        continue;
      }
      const failure = record(fail('protected-parcel', [px, y, pz]), 'setback');
      if (failure) return failure;
    }
  }
  // Never authorize an envelope, yard reservation, vacant notch or road endpoint.
  let grove;
  const inTreeLane = (lane,[x,y,z]) => lane.slice(0,-1).some(([a,h,b]) =>
    a === x && b === z && (h === y || h+1 === y));
  const batch = temperateTreeContacts !== undefined;
  const hits = batch ? temperateTreeContacts : [temperateTreeAt];
  if (temperateTreeAt !== undefined || batch) {
    if (!prestige || batch && (temperateTreeAt !== undefined || !Array.isArray(hits) ||
        hits.length < 2 || hits.length > maxPrestigeBrushEdits) || !Array.from(hits).every(tuple) || !preflight && !treeBefore ||
        reviewedHillFooting || sharedYardEdge || pavedRoute || composedHillJointRoad ||
        contract.canonicalId !== canonicalId || contract.sourceVersion !== entry.sourceVersion ||
        blueprint.biome !== 'temperate' || entry.biome !== 'temperate')
      return fail('unsupported-grove-receiver');
    const socket = deferredRoad === undefined ? terminal : deferredRoad?.route?.at?.(-1);
    if (!tuple(socket)) return fail('unverified-paving',terminal);
    const [sx,sy,sz] = socket;
    const conflict = endpointConflict(world,site,socket,!deferredRoad ||
      world.get(sx,sy-1,sz) === VILLAGE_ROAD_PAVING_ID,reservedAt);
    if (conflict) return fail(conflict.reason,conflict.at);
    for (const contact of hits) {
      const hit = at => same(toWorld(at), contact);
      // Multiple trees require actual occupied foundation voxels or the
      // required body clearance of the road approach. No general roof trim.
      const occupied = blueprint.placements.some(p => hit(p.at) && (!batch ||
        p.role === 'foundation' && contacts.has(worldKey(...p.at))));
      if (!occupied && !inTreeLane(approach,contact) &&
          (batch || !blueprint.walkable.some(([a,h,b]) => hit([a,h,b]) || hit([a,h+1,b]))))
        return fail('unrelated-grove',contact);
    }
    grove = batch ? inspectTemperateGroveBatch(world,site,hits,reservedAt) :
      inspectTemperateGrove(world,site,temperateTreeAt,reservedAt);
    if (!grove.ok) return fail(grove.reason, grove.at);
  }
  const cuts = new Map(), depthByColumn = new Map();
  // Diagnostic projections can expose later independent failures. Only the
  // accepted cuts can ever enter the materializer's issued candidate.
  const proposedCuts = preflight ? new Map() : null;
  let interiorCount = 0, laneCount = 0;
  function authorize(at, kind) {
    const key = worldKey(...at);
    const material = world.get(...at);
    if (material === BLOCK.AIR || grove?.has(key) || cuts.has(key) || proposedCuts?.has(key)) return null;
    proposedCuts?.set(key, { at, material });
    const [px, py, pz] = at;
    if (!inSettlementSiteRegion(site, px, pz) ||
        settlementBiomeAt(px, pz, world.seed) !== site.biome ||
        kind === 'interior' && !local(px,pz)) return fail('cut-outside-mask',at);
    const col = px + ',' + pz;
    const count = (depthByColumn.get(col) ?? 0) + 1;
    const footprint = prestige && kind === 'interior';
    if (footprint && py - y >= maxPrestigeTerrainCutDepth) return fail('prestige-cut-depth', at);
    if (count > (footprint ? maxPrestigeTerrainCutDepth : maxSettlementTerrainCutDepth) ||
        (kind === 'interior' ? ++interiorCount > (footprint?prestigeFootprintCutBudget(contract):maxSettlementFootprintCuts) : ++laneCount > maxSettlementEntranceCuts))
      return fail('hillside-cut-budget', at);
    const check = prestige ? inspectPrestigeOrdinaryCaveAdjacentCut(world,[px,py,pz],{reservedAt,knownEmptyOwners}) : inspectTerrainPreparationCell(world, [px, py, pz], 'cut', { reservedAt, knownEmptyOwners });
    if (!check.ok) return { ...fail('protected-cut', at), protection: check.reason,
      ...(preflight && { observedAt: check.at }) };
    cuts.set(key, { at, material: check.material });
    depthByColumn.set(col, count);
    return null;
  }
  for (const at of volume ?? interior) {
    const refusal = authorize(at,'interior');
    if (refusal && record(refusal, 'cut', at)) return refusal;
  }
  for (const [px,py,pz] of approach.slice(0,-1)) for (const level of [py,py+1]) {
    const at = [px, level, pz];
    const refusal = authorize(at,'lane');
    if (refusal && record(refusal, 'cut', at)) return refusal;
  }
  const cleared = new Set((proposedCuts ?? cuts).keys());
  if (grove) for (const cell of grove.record.cells) cleared.add(worldKey(...cell));
  // A missing natural cave block beside a cut is fillable when it carries the
  // parcel or its exterior. Never fill the building's body or the walking lane.
  const routeCells=[...approach,...(deferredRoad?.route??[])];
  const cutCaveFills=prestige?planPrestigeAdjacentCaveFills(world,site,[...cuts.values()],{
    reservedAt,knownEmptyOwners,canFillAt:([a,b,c])=>
      a>=bounds.min[0]&&a<bounds.max[0]&&c>=bounds.min[2]&&c<bounds.max[2]&&
      inSettlementSiteRegion(site,a,c)&&settlementBiomeAt(a,c,world.seed)===site.biome&&
      (!local(a,c)||b<y)&&!routeCells.some(([u,v,w])=>a===u&&c===w&&b>=v-1)}):[];
  const filledWorld=prestigeBearingGapView(world,cutCaveFills);
  let view = { ...previewSettlementEntranceCuts(filledWorld, cleared), seed: world.seed,
    base: filledWorld.base ?? filledWorld, manual14Layer: filledWorld.manual14Layer, pack5Layer: filledWorld.pack5Layer };
  // The source mask, never a rectangle or a desired depth, selects the cells.
  // A deeper column must already be complete from the base through natural top.
  // A floating remainder or hole is a refusal, never permission to add a cut.
  if (prestige) for (const [column, count] of depthByColumn) {
    const [px, pz] = column.split(',').map(Number);
    if (!local(px, pz)) continue;
    const at = [px, y, pz];
    for (let level = y; level < y + count; level++)
      if (!cuts.has(worldKey(px, level, pz))) return fail('incomplete-cut-column', at);
    if (count <= maxSettlementTerrainCutDepth && world.get(px, y + count, pz) === BLOCK.AIR) continue;
    const before = readSettlementPlotBearing(world, px, pz, site.biome);
    if (before?.topY !== y + count - 1 || readSettlementPlotBearing(view, px, pz, site.biome)?.topY !== y - 1 ||
        !inspectTerrainPreparationCell(world, [px, y - 1, pz], 'cut', { reservedAt, knownEmptyOwners }).ok)
      return fail('unsupported-cut-column', at);
    for (let a = px - 1; a <= px + 1; a++) for (let b = pz - 1; b <= pz + 1; b++) {
      for (let level = y - 1; level <= y + count; level++) {
        const material = world.get(a, level, b);
        if (!Number.isSafeInteger(material) || material === 76 || world.getPack2State(a, level, b)?.id === 76)
          return fail('protected-cut', [a, level, b]);
      }
    }
  }
  const occupied = volume ?? blueprint.placements.map(p=>toWorld(p.at)).concat(interior);
  const authoredCells = preflight ? new Map(blueprint.placements.map(({ at }) => {
    const location = toWorld(at);
    return [worldKey(...location), location];
  })) : null;
  for (const at of occupied) {
    if (reservedAt(...at) === false && !settlementCellProtected(world,...at)) continue;
    const key = worldKey(...at);
    // A protected cut already reports this exact write and its protecting cell.
    if (proposedCuts?.has(key) && !cuts.has(key)) continue;
    const isWrite = authoredCells?.has(key);
    const failure = record(fail('protected-parcel', at), isWrite ? 'mount' : 'clearance', isWrite ? at : undefined);
    if (failure) return failure;
  }
  if (recessProof) {
    const { porchFloor: put, shaft, authoredFloors } = recessProof;
    const [px, py, pz] = put, support = [px, py - 1, pz];
    const options = { reservedAt, knownEmptyOwners };
    const originalLane = [...prefix, ...approach];
    if(pairedTreads?.some(at=>depthByColumn.has(at[0]+','+at[2])||cuts.has(worldKey(...at))||view.get(...at)!==world.get(...at)))
      return fail('changed-paired-recess-tread',lip);
    if (outerTreads.length>=2) for (const [a,,b] of outerTreads)
      if (depthByColumn.has(a+','+b)) return fail('changed-outer-tread',[a,b]);
    // Existing natural ground wins. Otherwise exactly one block may close the
    // recess, with the same protected terrain rules as a first exterior tread.
    const natural = inspectTerrainPreparationCell(world, put, 'cut', options);
    const source = readSettlementPlotBearing(world, px, pz, site.biome);
    const validSupport = at => {
      const proof = inspectTerrainPreparationCell(world, at, 'cut', options);
      return proof.ok && !cuts.has(worldKey(...at)) && view.get(...at) === proof.material &&
        collides(view, px + .5, at[1] + 1 - .002, pz + .5);
    };
    if (!inSettlementSiteRegion(site, px, pz) || settlementBiomeAt(px, pz, world.seed) !== site.biome ||
        !source || source.water || shaft.slice(0, 3).some(at =>
          !physicalCellY(at[1]) || reservedAt(...at) !== false || cuts.has(worldKey(...at))) ||
        !shaft.slice(1, 3).every(at => inspectTerrainPreparationCell(world, at, 'fill', options).ok))
      return fail('unverified-porch', lip);
    if (natural.ok && source.topY === py && validSupport(put)) {
      recessLanding = { at: put, kind: 'natural' };
    } else {
      if (source.topY !== py - 1 || !validSupport(support) || world.get(...put) !== BLOCK.AIR ||
          !inspectTerrainPreparationCell(world, put, 'fill', options).ok) return fail('unverified-porch', lip);
      const rows = [{ x: px, z: pz, fromY: py, toYExclusive: py + 1 }];
      const projection = projectPrestigeApproachFill({ world, view, site, approach: originalLane, rows,
        reservedAt, knownEmptyOwners, cuts });
      if (!projection.ok) return fail('unverified-porch', lip);
      view = projection.view;
      approachFill = rows;
      recessLanding = { at: put, kind: 'one-block', rows };
    }
    // A recessed opening still has a first exterior step. If the two columns descend
    // by one, compose the existing projections and keep both independently checked rows.
    if (!outerTreads.length && deferredRoad && composedHillJointRoad === undefined && (!preflight || !conflicts.length) &&
        approach[0][1] === lip[1]-1 && !groundedLane(view,originalLane,threshold)) {
      const tread = derivePrestigeFirstExteriorFooting({ world, view, site, approach, road:deferredRoad,
        inFootprint:local, reservedAt, knownEmptyOwners, cuts });
      if (tread && groundedLane(tread.view,originalLane,threshold) && groundedLane(tread.view,deferredRoad.route,terminal)) {
        const rows = [...(approachFill ?? []), ...tread.rows];
        for (const {x,z} of rows) for (let a=x-1;a<=x+1;a++) for (let b=z-1;b<=z+1;b++)
          for (let level=0;level<=PHYSICAL_MAX_Y;level++) {
            const id = world.get(a,level,b);
            if (!Number.isSafeInteger(id) || id===76 || world.getPack2State(a,level,b)?.id===76)
              return fail('protected-approach-fill',[a,level,b]);
          }
        approachFill = rows;
        view = tread.view;
        derivedApproachFill = true;
      }
    }
    // Only exact full authored threshold/next tile are previewed here. Stock
    // player traversal re-checks both ways again on the actual mounted asset.
    const preview = { ...view, get: (x,y,z) => authoredFloors.some(at => same(at,[x,y,z])) ? BLOCK.STONE : view.get(x,y,z) };
    const anchor = { at: threshold, facing: directions[facing] };
    if (!hasWalkableSettlementEntrance(preview, { plan: { entrances: [anchor] }, approaches: [originalLane] }, anchor))
      return fail('blocked-entry', lip);
  } else if (approachFill !== undefined) {
    const projection = projectPrestigeApproachFill({ world, view, site, approach, rows: approachFill,
      reservedAt, knownEmptyOwners, cuts });
    if (!projection.ok) return projection;
    view = projection.view;
  } else if (prestige && (!preflight || conflicts.length === 0) && pavedRoute === undefined && deferredRoad &&
      !groundedLane(view, approach, threshold)) {
    const support = derivePrestigeFirstExteriorFooting({ world, view, site, approach, road: deferredRoad,
      inFootprint: local, reservedAt, knownEmptyOwners, cuts });
    if (support && groundedLane(support.view, approach, threshold) &&
        groundedLane(support.view, deferredRoad.route, terminal)) {
      approachFill = support.rows;
      view = support.view;
      derivedApproachFill = true;
    }
  }
  let visibleApproach = approach;
  if (prestige && deferredRoad && pavedRoute === undefined && requestedApproachFill === undefined &&
      composedHillJointRoad === undefined && (!preflight || conflicts.length === 0) &&
      !recessLanding && !groundedLane(view, approach, threshold)) {
    const lane=shortConnectorTreadLane({world,site,approach,road:deferredRoad,local,reservedAt});
    const inputs={world,view,site,threshold,inFootprint:local,reservedAt,knownEmptyOwners,cuts};
    const two=lane ? deriveRetainedTwoTread({...inputs,approach:lane}) :
      deriveInitialTwoTread({...inputs,approach,road:deferredRoad,heading:[dx,dz]});
    const mounted=two?.approach.slice(0,approach.length);
    // Preserve the exact connector and endpoint. Only the exterior treads change.
    // Stock deferred paving is rederived/verified later on the staged ground.
    if (two && groundedLane(two.view,mounted,threshold) && groundedLane(two.view,deferredRoad.route,terminal)) {
      visibleApproach=mounted;
      approachFill=two.rows;
      view=two.view;
      derivedApproachFill=true;
    }
  }
  if (prestige && !deferredRoad && pavedRoute === undefined && requestedApproachFill === undefined &&
      !recessLanding && !groundedLane(view, approach, threshold)) {
    const adjusted = retainedFirstTreadLane(world, approach, threshold);
    if (adjusted) {
      // No pavement proposal or write. This single immutable endpoint is
      // already authenticated above by the native retained-paver branch.
      const support = derivePrestigeFirstExteriorFooting({ world, view, site, approach: adjusted,
        road: { route: [terminal], cells: [] }, inFootprint: local, reservedAt, knownEmptyOwners, cuts });
      if (support && groundedLane(support.view, adjusted, threshold) &&
          verifyPavedVillageConnections(support.view, [adjusted]).ok) {
        visibleApproach = adjusted;
        approachFill = support.rows;
        view = support.view;
        derivedApproachFill = true;
      }
    } else {
      const two = deriveRetainedTwoTread({ world, view, site, approach, threshold,
        inFootprint: local, reservedAt, knownEmptyOwners, cuts });
      if (two && groundedLane(two.view, two.approach, threshold) &&
          verifyPavedVillageConnections(two.view, [two.approach]).ok) {
        visibleApproach = two.approach;
        approachFill = two.rows;
        view = two.view;
        derivedApproachFill = true;
      }
    }
  }
  if (grove) for (const at of hits)
    if (inTreeLane(approach,at) && !inTreeLane(visibleApproach,at)) return fail('changed-grove-approach',at);
  const checkedApproach = recessLanding||authoredPassage ? [...prefix, ...visibleApproach] : visibleApproach;
  const authoredFloorCells=authoredPassage?.floors.map(toWorld)??[];
  // Preview the exact known stock floor only for walking; the placement
  // receiver still sees unoccupied construction cells and plans real footing.
  const walkingWorld=authoredPassage?previewHighpassPassage({world:view,reservedAt,authoredFloorCells,
    lane:checkedApproach,threshold,facing:directions[facing]}):view;
  if(!walkingWorld)return fail('blocked-entry',lip);
  const ports = exactPorts(view, site, bounds, threshold, checkedApproach, reservedAt, occupied, hillFooting, walkingWorld);
  if (deferredRoad === undefined && !prestige) {
    for (const [px, py, pz] of floors.map(toWorld)) {
      if (ports.surfaceAt(px, pz)?.topY !== py - 1) return fail('unsupported-floor', [px, py - 1, pz]);
    }
  }
  const grounded = groundedLane(walkingWorld, checkedApproach, threshold);
  if (!grounded && record(fail('blocked-entry'), 'approach')) return fail('blocked-entry');
  // On a refused path, still ask the stock planner for its foundation diagnostics.
  const plan = stock(preflight && !grounded ? { ...ports,
    canUseEntrance: () => true, canConnectRoad: () => true } : ports);
  if (grove && plan?.ok && (plan.canonicalId !== canonicalId || plan.sourceVersion !== entry.sourceVersion ||
      !same(plan.origin,origin) || plan.turns !== turns)) return fail('different-grove-placement');
  const inspected = preflight && { bounds, groundPlanComplete: plan?.ok === true, conflicts,
    terrain: { cuts: [...proposedCuts.values()], foundation: plan?.foundation ?? [] },
    ...(grove && { temperateTree: grove.record }),
    readOnlyPath: visibleApproach, entrance: plan?.entrances?.[0], mountCells: [...authoredCells.values()],
    // The separate landing advisory already accounts for the prefix of this projection.
    ...(derivedApproachFill && { derivedApproachFill: structuredClone(approachFill.slice(recessLanding?.rows?.length ?? 0)) }),
    ...(recessLanding && { recessLanding: structuredClone(recessLanding) }) };
  if (!plan?.ok) {
    const failure = fail(plan?.reason ?? 'catalog-refused');
    if (!preflight) return failure;
    record(failure, 'placement');
    if (['surface', 'foundation-depth', 'foundation-clearance'].includes(failure.reason)) {
      for (const [px, pz] of settlementFootingContacts(contract, pose)) {
        const bearing = ports.surfaceAt(px, pz);
        const gap = y - (bearing?.topY ?? y) - 1;
        if (!bearing || !contract.surfaceKinds.includes(bearing.kind))
          record(fail('unverified-bearing-column', [px, y - 1, pz]), 'bearing');
        else if (gap < 0 || gap > contract.maxFoundationDepth)
          record(fail('foundation-depth', [px, bearing.topY, pz]), 'bearing');
        else if (gap && !ports.isClear({ min: [px, bearing.topY + 1, pz], max: [px + 1, y, pz + 1] }))
          record(fail('foundation-clearance', [px, bearing.topY + 1, pz]), 'bearing');
      }
    }
    return { ...failure, inspection: inspected };
  }
  if (approachFill?.some(fill => plan.foundation.some(footing => fill.x === footing.x && fill.z === footing.z &&
      fill.fromY < footing.toYExclusive && footing.fromY < fill.toYExclusive))) return fail('overlapping-approach-fill');
  const caveFoundation=[];
  if (prestige) {
    for (const foundation of plan.foundation) {
      const { x:px,z:pz,fromY,toYExclusive }=foundation;
      for (let py = fromY; py < toYExclusive; py++) {
        const at = [px, py, pz];
        const check = grove ? grove.inspectFill(at) :
          inspectTerrainPreparationCell(world, at, 'fill', { reservedAt, knownEmptyOwners });
        if (!check.ok) {
          if(!grove&&!pavedRoute&&!reviewedHillFooting&&!composedHillJointRoad&&!sharedYardEdge&&
             check.reason==='district-feature'){
            const proven=inspectPrestigeCaveFoundationColumn(world,site,foundation,
              {reservedAt,knownEmptyOwners,maxDepth:contract.maxFoundationDepth});
            if(proven){caveFoundation.push(proven);break;}
          }
          const failure = record({ ...fail('protected-fill', at), protection: check.reason, observedAt: check.at }, 'fill', at);
          if (failure) return { ...fail('protected-fill', at), protection: check.reason };
        }
      }
    }
  }
  for (const [px, py, pz] of floors.map(toWorld)) {
    const bearing = ports.surfaceAt(px, pz);
    if (bearing?.topY !== py - 1 && !plan.foundation.some(fill => fill.x === px && fill.z === pz &&
        fill.fromY === bearing?.topY + 1 && fill.toYExclusive === py))
      if (record(fail('unsupported-floor', [px, py - 1, pz]), 'bearing')) return fail('unsupported-floor', [px, py - 1, pz]);
  }
  if (shared.size) {
    const writes = [...cuts.values(), ...(proposedCuts?.values() ?? []),...cutCaveFills].map(({ at }) => at)
      .concat(plan.foundation.map(({ x: fx, z: fz }) => [fx, 0, fz]), (approachFill ?? []).map(({ x: fx, z: fz }) => [fx, 0, fz]),
        Array.isArray(deferredRoad?.cells) ? deferredRoad.cells.map(({ at }) => at) : []);
    for (const at of writes) if (shared.has(at[0] + ',' + at[2])) {
      if (record(fail('soft-border-write', at), 'setback')) return fail('soft-border-write', at);
    }
  }
  const sharedEdge = [...shared.values()];
  if (inspected && shared.size) inspected.sharedYardEdge = sharedEdge;
  const landingCells = (approachFill ?? []).reduce((n, row) => n + row.toYExclusive - row.fromY, 0);
  if(prestige&&plan.foundationCells+(proposedCuts??cuts).size+landingCells+cutCaveFills.length+(deferredRoad?.cells?.length??0)>maxPrestigeBrushEdits)return fail("prestige-combined-brush-budget");
  if (plan.foundationCells + (proposedCuts ?? cuts).size + landingCells + cutCaveFills.length > contract.maxFoundationCells &&
      record(fail('foundation-budget'), 'placement')) return fail('foundation-budget');
  // Several whole trees share one edit budget with the cuts, support and paving around them.
  if (batch && grove.record.cells.length + (proposedCuts ?? cuts).size + plan.foundationCells + landingCells + cutCaveFills.length +
      (Array.isArray(deferredRoad?.cells) ? deferredRoad.cells.length : 0) > maxPrestigeBrushEdits &&
      record(fail('grove-budget'), 'placement')) return fail('grove-budget');
  if (preflight) return conflicts.length ? { ...fail(conflicts[0].reason), inspection: inspected } :
    { ok: true, inspection: inspected };
  const mountedApproach = recessed ? [...prefix, ...visibleApproach] : visibleApproach;
  const candidate = Object.freeze({ plan, approaches: [structuredClone(mountedApproach)], approachFill: structuredClone(approachFill ?? []), hillside: true });
  issued.set(candidate, { source: JSON.stringify(blueprint), floorFeet: blueprint.walkable.filter(at=>!authoredPassage||at[1]===1).map(toWorld),
    grove: grove && JSON.stringify(grove.record),
    inputs: { site: grove ? structuredClone(site) : site, catalog, blueprint: structuredClone(blueprint),
    ...(grove && { ...(batch ? {temperateTreeContacts:structuredClone(hits)} : {temperateTreeAt:[...temperateTreeAt]}), treeBefore }),
    canonicalId, pose:structuredClone(pose), approach:structuredClone(approach), reservedAt, deferredRoad: structuredClone(deferredRoad), knownEmptyOwners:[...knownEmptyOwners], prestige, pavedRoute, approachFill:structuredClone(requestedApproachFill), sharedYardEdge, reviewedHillFooting, composedHillJointRoad, raisedBeforeSha256 },
    derivedApproachFill, recessLanding: JSON.stringify(recessLanding), mountedApproach: JSON.stringify([mountedApproach]), approachFill: JSON.stringify(candidate.approachFill), deferredRoad: structuredClone(deferredRoad),
    plan: JSON.stringify(plan), cuts: JSON.stringify([...cuts.values()]), cutCaveFills:JSON.stringify(cutCaveFills), caveFoundation:JSON.stringify(caveFoundation), volume: JSON.stringify(volume),
    sharedYardEdge: JSON.stringify(sharedEdge), setback });
  return {ok:true,mode:'hillside',baseline,candidate,cutCells:cuts.size,cutColumns:depthByColumn.size,
    ...(sharedEdge.length && { sharedYardEdge: sharedEdge })};
}

/** Soft yard border of an issued Prestige candidate, from its own typed plan only (prestige-soft-border.mjs). */
export function proveHillsideSoftBorder(candidate, world) {
  const proof = issued.get(candidate);
  if (!proof?.inputs.prestige || proof.grove || proof.cave || JSON.parse(proof.caveFoundation??"[]").length || JSON.parse(proof.cutCaveFills??"[]").length) return null;
  const { plan, approaches, approachFill } = candidate;
  const { min, max } = plan.bounds, s = proof.setback, entrance = plan.entrances[0];
  const [vx, vz] = vector[directions.indexOf(entrance.facing)];
  const writes = JSON.parse(proof.cuts).map(({ at }) => at)
    .concat(plan.foundation.map(({ x, z }) => [x, 0, z]), approachFill.map(({ x, z }) => [x, 0, z]),
      Array.isArray(proof.deferredRoad?.cells) ? proof.deferredRoad.cells.map(({ at }) => at) : []);
  return proveSoftYardBorder(world, proof.inputs.site, { bounds: plan.bounds, setback: s,
    footprint: { min: [min[0] + s, min[2] + s], max: [max[0] - s, max[2] - s] }, facing: entrance.facing,
    threshold: entrance.at, lip: [entrance.at[0] + vx, entrance.at[1], entrance.at[2] + vz],
    lanes: approaches.flat().concat(proof.deferredRoad?.route ?? []), writes });
}

export function readHillsideTerrainPlan(candidate) {
  const proof = issued.get(candidate);
  if (!proof) return;
  return {
    volume: proof.volume && JSON.parse(proof.volume),
    cuts: JSON.parse(proof.cuts),
    ...(JSON.parse(proof.cutCaveFills??"[]").length&&{cutCaveFills:JSON.parse(proof.cutCaveFills)}),
    ...(proof.grove && (proof.inputs.snowTreeContacts ? {snowTrees:JSON.parse(proof.grove)} : proof.inputs.mountainTreeContacts ? {mountainTrees:JSON.parse(proof.grove)} : proof.inputs.forestTreeContacts ? {forestTrees:JSON.parse(proof.grove)} : {temperateTree:JSON.parse(proof.grove)})),
    ...(proof.cave && {caveBearing:JSON.parse(proof.cave)}),
    foundation: JSON.parse(proof.plan).foundation,
    ...(JSON.parse(proof.caveFoundation??"[]").length&&{caveFoundation:JSON.parse(proof.caveFoundation)}),
    ...(proof.derivedApproachFill && { derivedApproachFill: JSON.parse(proof.approachFill) }),
    ...(proof.recessLanding && { recessLanding: JSON.parse(proof.recessLanding) }),
  };
}

export function matchesHillsideGroveScope(candidate, site, singleDraft) {
  const proof = issued.get(candidate);
  if (!proof?.grove && !proof?.cave && !JSON.parse(proof?.caveFoundation??"[]").length && !JSON.parse(proof?.cutCaveFills??"[]").length) return true;
  const owner = proof.inputs.site;
  return singleDraft && owner.id === site.id && owner.classification === site.classification &&
    owner.biome === site.biome && same(owner.center,site.center);
}

export function matchesHillsideSource(candidate, blueprint) {
  return issued.get(candidate)?.source === JSON.stringify(blueprint);
}

export function hillsideDeferredRoad(candidate) {
  const proof = issued.get(candidate);
  if (!proof?.deferredRoad) return;
  return { ...structuredClone(proof.deferredRoad), reservedAt: proof.inputs.reservedAt,
    composedHillJointRoad:proof.inputs.composedHillJointRoad };
}

export function verifyMountedHillsideReceiver(candidate, world, hearth) {
  const proof = issued.get(candidate);
  if (!proof) return false;
  const crossings = new Map();
  for (const door of hearth?.overlay.doors ?? []) {
    const [x, y, z] = door.portalAt, [dx, dz] = door.axis;
    // Use the mounted original paired leaf's authored crossing.
    crossings.set(worldKey(...hearth.at(door.portalAt)), hearth.playerAt([
      x + .5 + Math.abs(dz) * door.openOffset, y, z + .5 + Math.abs(dx) * door.openOffset,
    ]));
  }
  return hasExactPrestigeApproachFill(world, JSON.parse(proof.approachFill)) && proof.floorFeet.every(([x, y, z]) => {
    const [px, py, pz] = crossings.get(worldKey(x, y, z)) ?? [x + .5, y, z + .5];
    return !collides(world, px, py, pz) && collides(world, px, py - .002, pz);
  }) && hasWalkableSettlementEntrance(world, candidate, candidate.plan.entrances[0]);
}

export function conflictsWithHillside(candidate, other) {
  const proof = issued.get(candidate);
  if (!proof || proof.grove || proof.cave || JSON.parse(proof.caveFoundation??"[]").length || JSON.parse(proof.cutCaveFills??"[]").length) return true;
  const { min, max } = other.plan.bounds, bounds = candidate.plan.bounds;
  if (bounds.min[0] < max[0] && min[0] < bounds.max[0] &&
      bounds.min[2] < max[2] && min[2] < bounds.max[2]) return true;
  const columns = new Set(other.approaches.flat().map(([x,,z])=>x+','+z));
  return candidate.approaches[0].slice(0, -1).concat(proof.deferredRoad?.route ?? []).some(([x,,z]) =>
    x>=min[0]&&x<max[0]&&z>=min[2]&&z<max[2] || columns.has(x+','+z));
}

/** Revalidate all rows on a detached native draft before touching any cell.
 * The caller discards the draft if the owner rejects a write.
 */
export function applyHillsideReceiver(candidate, world, hillFootingStorage) {
  const proof = issued.get(candidate);
  if (!proof || proof.approachFill !== JSON.stringify(candidate.approachFill) || proof.plan !== JSON.stringify(candidate.plan) ||
      JSON.stringify(candidate.approaches) !== proof.mountedApproach) return fail('unverified-hillside');
  const fresh = prepareHillsideReceiver({ ...proof.inputs, world, hillFootingStorage });
  if (!fresh.ok || fresh.mode !== 'hillside' ||
      !same(fresh.candidate.plan, candidate.plan) || issued.get(fresh.candidate).cuts !== proof.cuts ||
      issued.get(fresh.candidate).grove !== proof.grove || issued.get(fresh.candidate).cave !== proof.cave ||
      issued.get(fresh.candidate).cutCaveFills !== proof.cutCaveFills ||
      issued.get(fresh.candidate).caveFoundation !== proof.caveFoundation ||
      issued.get(fresh.candidate).mountedApproach !== proof.mountedApproach ||
      issued.get(fresh.candidate).volume !== proof.volume ||
      issued.get(fresh.candidate).approachFill !== proof.approachFill ||
      issued.get(fresh.candidate).derivedApproachFill !== proof.derivedApproachFill ||
      issued.get(fresh.candidate).recessLanding !== proof.recessLanding)
    return fail('stale-hillside');
  const cuts = JSON.parse(proof.cuts);
  for(const {at,material,fill} of JSON.parse(proof.cutCaveFills??"[]"))if(material!==BLOCK.AIR||fill!==BLOCK.STONE||world.edits.has(worldKey(...at))||world.get(...at)!==material||!world.set(...at,fill)||world.get(...at)!==fill)return fail("adjacent-cave-fill-refused",at);
  for (const {at} of cuts) if (!world.set(...at, BLOCK.AIR)) return fail('hillside-write-refused',at);
  // Only the materializer's private six-bank placement draft can remove a tree.
  return {ok:true,preparedAir:new Set(cuts.map(({at}) => worldKey(...at))),
    ...(proof.cave && {cave:JSON.parse(proof.cave),caveBefore:proof.inputs.caveBefore}),
    ...(proof.grove && { grove: JSON.parse(proof.grove), treeBefore: proof.inputs.treeBefore })};
}


