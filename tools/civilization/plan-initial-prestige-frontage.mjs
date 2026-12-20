import { createHash } from 'node:crypto';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { PHYSICAL_MAX_Y } from '../../src/world-height.mjs';
import { worldKey } from '../../src/voxel.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { preparePrestigeSettlement, prestigeProposalKind } from '../../src/civilization/settlement-prestige.mjs';
import { prepareHillsideReceiver } from '../../src/civilization/settlement-hillside.mjs';
import { maxSettlementFootprintCuts } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { maxSettlementTerrainCutDepth } from '../../src/civilization/settlement-entrance-cuts.mjs';
import { discoverProceduralSettlementSite, settlementBiomeAt, settlementCellProtected, settlementRegionAt,
  settlementRegionContains, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { endpointConflict, pavingProtection } from '../../src/civilization/prestige-road-detour.mjs';
import { prepareVillageRoad } from '../../src/civilization/village-road.mjs';
import { verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';

const hash = obj => createHash('sha256').update(JSON.stringify(obj ?? null)).digest('hex');
const inRange = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;
const key = (x,z) => x + ',' + z;
const landmarks = ['court','rotunda','rotundaApproach','twinwood','canopyGate','archwood','fallenGiant'];

// Cheap conservative rejection only. A claimed district column cannot be a shortcut through an unseen crown.
function claimedColumns(base, x0, z0, x1, z1) {
  const districts = new Set(), blocked = new Set();
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) districts.add(base.liveDistrictAt(x,z));
  for (const district of districts) {
    if (!Array.isArray(district?.trees)) return null;
    for (const plan of [...district.trees, ...landmarks.map(k => district[k]).filter(Boolean)]) {
      if (!Array.isArray(plan.cells)) return null;
      for (const [x,,z] of plan.cells) blocked.add(key(x,z));
    }
  }
  return blocked;
}

/** Developer proposals only. Caller supplies an authenticated source catalog, site, primary world with
 * mounted, empty construction owners. Reservations are read from that pristine world. Detached stages only.
 * Deliberately supports only turn-zero Hearths with one north entrance and a straight natural outlet. */
export async function planInitialPrestigeFrontage({ world, storage, site, catalog, source, beforeSha256,
  siteSha256, buildHearthsDoorSuccessor, bounds } = {}) {
  const { radius, maxColumns, targetScores, maxChecks } = bounds ?? {};
  const metrics = { poses:0, columns:0, bearingRequests:0, supported:0, scored:0, checks:0, waterColumns:0, refusals:{} };
  const refuse = state => ({ ok:false, state, metrics });
  const reject = reason => { metrics.refusals[reason] = (metrics.refusals[reason] ?? 0) + 1; };
  if (!inRange(radius,48) || !inRange(maxColumns,4096) || !inRange(targetScores,128) || !inRange(maxChecks,64))
    return refuse('invalid-bounds');
  const { canonicalId, sourceVersion, placementContractSha256 } = source ?? {};
  const seed = world?.seed, generator = world?.base?.generationProfile?.generator;
  if (typeof buildHearthsDoorSuccessor !== 'function' || !world?.base?.edits || !world?.edits || !world?.manual14Layer || !world.pack3Runtime || !world.pack5Layer ||
      !storage || world.base.authoredTerrain || generator !== 'mythwrought-world-ascension-v120' ||
      !Array.isArray(site?.center) || site.classification !== 'village' || hash(site) !== siteSha256)
    return refuse('unverified-initial-owners-or-site');
  const revision = createMobSourceRevision(world), epoch = revision();
  const read = () => readVillagePlacementSave(storage,seed,{includePack3:true});
  const before = read();
  const current = () => revision() === epoch && hash(read()) === beforeSha256 &&
    JSON.stringify(world.save()) === before.base[0] && !world.base.edits.size && !world.save().edits.length && !world.pack2Snapshot().cells.length;
  if (!current() || !['pack2','pack3','manual14','pack5'].every(k => before[k]?.length && before[k].every(v => v === null)))
    return refuse('changed-or-occupied-before-image');
  const [cx,,cz] = site.center, {regionX,regionZ} = settlementRegionAt(cx,cz) ?? {};
  if (hash(discoverProceduralSettlementSite(world,regionX,regionZ)) !== siteSha256) return refuse('different-stock-site');
  const entry = catalog?.get(canonicalId), contract = entry?.placement;
  if (!contract || !allowsNewAlphaBuilding(entry) || !isSettlementSizeEligible(site.classification,entry.size) ||
      entry.biome !== site.biome || entry.canonicalId !== canonicalId || entry.sourceVersion !== sourceVersion || contract.canonicalId !== canonicalId ||
      contract.sourceVersion !== sourceVersion || hash(contract) !== placementContractSha256 ||
      !entry.settlements.includes(site.classification) || !contract.orientations.includes(0) ||
      typeof catalog.planPlacement !== 'function') return refuse('different-contract');
  const blueprint = await catalog.loadBlueprint(canonicalId,{version:sourceVersion, settlement:site.classification});
  if (blueprint?.id !== canonicalId || blueprint.biome !== site.biome || hash(blueprint) !== sourceVersion ||
      !current() || hash(site) !== siteSha256 || hash(contract) !== placementContractSha256) return refuse('changed-source-or-before');
  const [w,h,d] = contract.dimensions, s = contract.setbacks, [door] = contract.entrances;
  if (contract.entrances.length !== 1 || !door.road || door.facing !== 'north' || door.at[1] !== 1 ||
      ![0,1].includes(door.at[2]) || !Array.isArray(blueprint.placements) || ![w,h,d].every(v=>inRange(v,128)) ||
      !Number.isSafeInteger(s) || s < 0 || s > 8 || !inRange(contract.foundations.length,maxColumns-7))
    return refuse('unsupported-frontage');
  // A recessed opening may have no authored porch. Only the stock natural landing or
  // a single stock-supported infill can connect it. Allow at most one additional
  // stock-supported exterior step and rank against both surfaces.
  const porch = door.at[2] === 1 && blueprint.walkable.some(([x,y,z])=>x===door.at[0] && y===1 && z===0) &&
    blueprint.placements.some(p=>['floor','foundation'].includes(p.role) && p.occupancy?.kind==='full-cell' &&
      p.at[0]===door.at[0] && p.at[1]===0 && p.at[2]===0);
  const needsLanding = door.at[2] === 1 && !porch;
  const x0 = cx-Math.floor(w/2), z0 = cz-Math.floor(d/2), pad = radius+s;
  const claimed = claimedColumns(world.base,x0-pad,z0-pad-7,x0+w+pad,z0+d+pad);
  if (!claimed) return refuse('unknown-district');
  const startRanking = performance.now();
  const columns = new Map(), wet = new Map(), scores = [];
  const inside = (x,z) => settlementRegionContains(regionX,regionZ,x,z) && settlementBiomeAt(x,z,seed) === site.biome;
  function bearing(x,z) {
    metrics.bearingRequests++;
    const k = key(x,z);
    if (!columns.has(k)) {
      columns.set(k,inside(x,z) ? readSettlementPlotBearing(world,x,z,site.biome) : null);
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
  function reservedAt(x,y,z) {
    if (!inside(x,z) || claimed.has(key(x,z)) || world.edits.has(worldKey(x,y,z)) ||
        world.base.edits.has(worldKey(x,y,z)) ||
        world.getPack2State(x,y,z)!==null || settlementCellProtected(world,x,y,z)) return true;
    for(let i=x-1;i<=x+1;i++) for(let j=z-1;j<=z+1;j++) if(water(i,j)) return true;
    return false;
  }
  function clear(x,z,blocked) {
    for(let j=z-s;j<z+d+s;j++) for(let i=x-s;i<x+w+s;i++) if(blocked(i,j)) return false;
    return true;
  }
  const offsets = [];
  for(let dz=-radius;dz<=radius;dz++) for(let dx=-radius;dx<=radius;dx++)
    offsets.push({x:x0+dx,z:z0+dz,dist:dx*dx+dz*dz});
  // Rank the existing bounded window by shared, sparse reads of real contacts. A sample can
  // rule a pose out but can never accept one. Leave room for a complete exact placement.
  let order = offsets.sort((a,b)=>a.dist-b.dist);
  if (needsLanding && contract.foundations.length >= 64) {
    const ranked = [];
    const limit = Math.min(Math.floor(maxColumns/3),maxColumns-contract.foundations.length-8);
    const pitch = Math.max(3,Math.ceil(Math.sqrt((2*radius+w)*(2*radius+d)/Math.max(1,limit))));
    for (const option of order) {
      const {x,z,dist} = option;
      const samples = [];
      for (const [a,b] of contract.foundations) {
        if ((x+a)%pitch || (z+b)%pitch) continue;
        if (columns.size>=limit && !columns.has(key(x+a,z+b))) break;
        const feet = bearing(x+a,z+b);
        if (feet===null) { samples.push(null); break; }
        samples.push(feet);
      }
      if (samples.includes(null)) continue;
      const min = Math.min(...samples), max = Math.max(...samples);
      if (max-min > contract.maxFoundationDepth+maxSettlementTerrainCutDepth) continue;
      const nearest = samples.length ? max-min : 0;
      ranked.push({...option,priority:Math.sqrt(dist)+12*nearest});
    }
    metrics.sampledColumns = columns.size;
    metrics.sampleSurvivors = ranked.length;
    order = ranked.sort((a,b)=>a.priority-b.priority);
  }
  for(const {x,z,dist} of order) {
    if (columns.size + contract.foundations.length + 7 + Number(needsLanding) > maxColumns) break;
    if (!clear(x,z,(i,j)=>claimed.has(key(i,j))) ||
        [2,3,4,5].some(offset=>claimed.has(key(x+door.at[0],z-offset)))) continue;
    metrics.poses++;
    const lane = [], u = x+door.at[0];
    for(let v=z-1;v>=z-7;v--) {
      const feet = bearing(u,v);
      if (feet===null || claimed.has(key(u,v)) || lane.length && Math.abs(feet-lane.at(-1)[1])>1) break;
      lane.push([u,feet,v]);
    }
    if (lane.length<5) { reject('no-straight-outlet'); continue; }
    const landing = needsLanding ? bearing(u,z) : null;
    if (needsLanding && (landing === null || landing-1>lane[0][1]+1 || landing+2<lane[0][1])) {
      reject('no-dry-door-landing'); continue;
    }
    if (needsLanding && contract.foundations.some(([dx,dz])=>{
      const k = key(x+dx,z+dz);
      if (!columns.has(k)) return false;
      const b = columns.get(k);
      return !b || b.water || b.topY+1>Math.min(landing,lane[0][1]+1)+maxSettlementTerrainCutDepth ||
        b.topY+1<Math.max(2,lane[0][1]-2,landing-1)-contract.maxFoundationDepth;
    })) { reject('known-contact-conflict'); continue; }
    const heights = [];
    for (const [dx,dz] of contract.foundations) {
      const feet = bearing(x+dx,z+dz);
      if(feet===null) break;
      heights.push(feet);
    }
    if (heights.length !== contract.foundations.length) { reject('missing-dry-bearing'); continue; }
    metrics.supported++;
    const min = Math.min(...heights), max = Math.max(...heights), front = lane[0][1];
    const highest = needsLanding ? Math.min(landing,front+1) : Math.min(max+1,front+2);
    const lowest = Math.max(2,front-2,needsLanding ? landing-1 : 0);
    if (needsLanding && metrics.supported<=3)
      (metrics.supportSamples ??= []).push({x,z,min,max,front,landing,lowest,highest});
    for(let y=highest;y>=lowest;y--) {
      if (y-min>contract.maxFoundationDepth || max-y>maxSettlementTerrainCutDepth) continue;
      let cuts=0, fill=0;
      for(const feet of heights) { cuts+=Math.max(0,feet-y); fill+=Math.max(0,y-feet); }
      if(cuts>maxSettlementFootprintCuts || fill+cuts>contract.maxFoundationCells) continue;
      const approach = lane.slice(0,3).map(at=>[...at]), rise=y-front;
      if(rise===2 && (cuts || lane[1][1]!==front || lane[2][1]!==front) || rise===1 && lane[1][1]<front) continue;
      if(rise>0) approach[0][1]+=rise;
      if(rise===2) approach[1][1]++;
      const addedLanding = needsLanding && y===landing;
      const cost=cuts*6+fill+(rise>0?150:0)+(addedLanding?12:0)+Math.sqrt(dist);
      scores.push({x,y,z,cost,lane,approach});
      metrics.scored++;
      if(!cuts && rise<=0 && !addedLanding) metrics.naturalEntry=true;
    }
    if (scores.length>=targetScores && metrics.naturalEntry) break;
  }
  metrics.rankMs = Math.round(performance.now()-startRanking);
  // Scores are hints. Only stock road, walk, support and protection readers can return a proposal.
  for (const {x,y,z,lane,approach} of scores.sort((a,b)=>a.cost-b.cost).slice(0,Math.min(maxChecks,targetScores))) {
    metrics.checks++;
    if (!clear(x,z,(i,j)=>reservedAt(i,y,j)) || lane.some(at=>endpointConflict(world,site,at,false,reservedAt))) {
      reject('protected-parcel-or-approach'); continue;
    }
    if (!verifyPavedVillageConnections(world,[lane]).ok) { reject('blocked-natural-lane'); continue; }
    let road;
    for(let n=lane.length;n>=5;n--) {
      const route=lane.slice(2,n);
      const stock=prepareVillageRoad(world,{site,routes:[route],retainNaturalApproaches:true,
        reserved:(u,v)=>{ const feet=bearing(u,v); return feet===null || reservedAt(u,feet-1,v); }});
      if (!stock?.cells.length || !stock.isCurrent() || stock.cells.some(c=>pavingProtection(world,c.at))) continue;
      road={route,cells:stock.cells};
      break;
    }
    if(!road) { reject('paving-refused'); continue; }
    const pose={origin:[x,y,z],turns:0};
    const fit=prepareHillsideReceiver({world,site,catalog,blueprint,canonicalId,pose,approach,reservedAt,deferredRoad:road,prestige:true});
    if(!fit.ok) {
      reject(fit.reason);
      metrics.firstRefusal ??= {pose,approach,at:fit.at,reason:fit.reason,protection:fit.protection};
      continue;
    }
    if (!current() || hash(site)!==siteSha256 || hash(catalog.get(canonicalId).placement)!==placementContractSha256)
      return refuse('stale-frontage');
    const proposal = { kind:prestigeProposalKind, scope:{site:site.id,seed,generator}, beforeSha256,
      original:{canonicalId,sourceVersion}, pose, road, approach };
    const started = performance.now();
    const result = await preparePrestigeSettlement({world, storage, site, catalog, proposal, reservedAt, buildHearthsDoorSuccessor});
    metrics.receiverMs = Math.round(performance.now()-started);
    if (!current() || hash(site)!==siteSha256 || hash(contract)!==placementContractSha256)
      return refuse('stale-frontage');
    if (!result.ok || !result.placement || !result.paving)
      return { ...refuse(result.state ?? 'missing-initial-pair'), proposal, at:result.at, protection:result.protection };
    const {planBytes, planSha256, placement, paving} = result;
    return {ok:true, metrics, planSha256, pair:{scope:proposal.scope, proposal, planBytes, placement, paving}};
  }
  return refuse('no-verified-frontage-within-bounds');
}
