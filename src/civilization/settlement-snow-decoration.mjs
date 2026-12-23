import { BLOCK, chunkCoord } from '../voxel.mjs';
import { ENVIRONMENT_GROUND as G } from '../environment-ground.mjs';
import { discoverProceduralSettlementSite,proceduralSettlementSites,settlementRegionAt,settlementRegionContains,settlementBiomeAt } from './site-discovery.mjs';
import { inspectSnowTreeSourceCell } from './terrain-preparation-protection.mjs';

const columnKey = (x,z) => x+','+z;
const siteKey = (source,tx,tz) => source+':'+columnKey(tx,tz);
const s17='s17', frostbound='frostbound-surface';
const s17Materials = new Set([BLOCK.WOOD,G.coldNeedles,G.snowyNeedles]);
// The original surface emitter also supplies species-specific bark. An
// emitted cell is accepted only as part of the exact whole source record.
const frostboundMaterials = new Set([...s17Materials,369,370,371,372,G.aetherBark]);
const materialsFor = source => source===s17 ? s17Materials : frostboundMaterials;
const maxColumns = 8192;

export function snowParcelRoadMask(plan) {
  const columns=new Map();
  const add=(x,z)=>columns.set(columnKey(x,z),[x,z]);
  for(const {cells} of plan.roads)for(const [x,z] of cells)add(x,z);
  for(const {min,max,approach} of plan.lots){
    for(let z=min[1]-1;z<=max[1];z++)for(let x=min[0]-1;x<=max[0];x++)add(x,z);
    for(const [x,z] of approach)add(x,z);
  }
  if(!columns.size||columns.size>maxColumns)throw Error('Snow decoration mask exceeds the Village footprint budget');
  const rows=[];
  for(const [x,z] of [...columns.values()].sort(([a,b],[c,d])=>b-d||a-c)){
    const last=rows.at(-1);
    if(last?.[0]===z&&last[2]===x)last[2]++;
    else rows.push([z,x,x+1]);
  }
  return rows;
}

function maskReader(rows) {
  const keys=new Set();
  for(const [z,min,max] of rows)for(let x=min;x<max;x++)keys.add(columnKey(x,z));
  return (x,z)=>keys.has(columnKey(x,z));
}

const overlaps = (cells,mask) => cells.some(([x,,z])=>mask(x,z));
const xyz = point => Array.isArray(point)&&point.length===3&&point.every(Number.isSafeInteger);
const inBounds = ({minX,maxX,minZ,maxZ},[x,,z]) => x>=minX&&x<maxX&&z>=minZ&&z<maxZ;

/** Propose whole native Snow candidates before applying any saved exclusion. */
export function inspectSnowParcelDecoration(world,plan,bounds,{reservedAt,knownEmptyOwners,citySite,townSite}={}) {
  const base=world.base;
  const region=citySite&&settlementRegionAt(citySite.center?.[0],citySite.center?.[2]);
  const scopedCity=plan.classification==='city'&&citySite?.id===plan.site&&citySite.classification==='city'&&citySite.biome==='snow'&&region&&
    JSON.stringify(discoverProceduralSettlementSite(world,region.regionX,region.regionZ))===JSON.stringify(citySite);
  const townRegion=townSite&&settlementRegionAt(townSite.center?.[0],townSite.center?.[2]);
  const scopedTown=plan.classification==='town'&&townSite?.id===plan.site&&townSite.classification==='town'&&townSite.biome==='snow'&&townRegion&&[...proceduralSettlementSites(world,townRegion.regionX,townRegion.regionZ)].some(s=>JSON.stringify(s)===JSON.stringify(townSite))&&plan.lots.every(({min,max})=>settlementRegionContains(townRegion.regionX,townRegion.regionZ,...min)&&settlementRegionContains(townRegion.regionX,townRegion.regionZ,max[0]-1,max[1]-1)&&settlementBiomeAt(...min,world.seed)==='snow');
  if(plan.biome!=='snow'||(plan.classification!=='village'&&!scopedCity&&!scopedTown)||world.seed!==plan.seed||
     base.generationProfile.generator!==plan.generator||world.edits.size||world.pack2Cells.size||
     world.manual14Layer||world.pack3Runtime||world.pack5Layer||typeof reservedAt!=='function')
    throw Error('Snow decoration requires a fresh reserved footprint');
  const rows=snowParcelRoadMask(plan), mask=maskReader(rows), chunks=new Map(), candidates=new Map();
  for(const [z,min,max] of rows)for(let cx=chunkCoord(min);cx<=chunkCoord(max-1);cx++){
    const cz=chunkCoord(z);
    chunks.set(columnKey(cx,cz),[cx,cz]);
  }
  function inspect(source,{tx,tz,root,cells}){
    if(!overlaps(cells,mask))return;
    const id=siteKey(source,tx,tz);
    if(candidates.has(id))return;
    const allowed=materialsFor(source);
    for(const [x,y,z,material] of [root,...cells]){
      if(!inBounds(bounds,[x,y,z]))throw Error('Whole Snow candidate crosses the reviewed terrain boundary');
      if(material!==undefined&&!allowed.has(material))
        throw Error('Snow candidate has an unknown material at '+[x,y,z].join(','));
      const result=inspectSnowTreeSourceCell(world,[x,y,z],material,{reservedAt,knownEmptyOwners});
      if(!result.ok)
        throw Error('Snow candidate intersects protected or unreviewed terrain ('+result.reason+') at '+result.at.join(','));
    }
    candidates.set(id,{source,tx,tz,root,cells});
  }
  for(const [cx,cz] of chunks.values()){
    base.inspectWholeSnowS17Candidates(cx,cz,candidate=>inspect(s17,candidate));
    const candidate=base.inspectFrostboundSurfaceCandidate(cx,cz);
    if(candidate)inspect(frostbound,candidate);
  }
  const whole=[...candidates.values()].sort((a,b)=>a.tz-b.tz||a.tx-b.tx||Number(a.source===s17)-Number(b.source===s17));
  // An identical block ID from a higher-priority source can cover a native
  // proposal. The same geology reader retains those sources and must see air.
  if(whole.length)base.withSnowSettlementGeology(bounds,()=>{
    for(const {cells} of whole)for(const [x,y,z] of cells)
      if(world.get(x,y,z)!==BLOCK.AIR)
        throw Error('Snow proposal overlaps another native source at '+[x,y,z].join(','));
  });
  return {version:2,bounds:{...bounds},rows,candidates:whole};
}

export function openSnowParcelDecoration(plan,emitter=s17) {
  const recorded=plan.snowS17;
  if(recorded===undefined||emitter===frostbound&&recorded?.version===1)return;
  const {minX,maxX,minZ,maxZ}=recorded?.bounds??{};
  if(![1,2].includes(recorded?.version)||!Array.isArray(recorded.candidates)||recorded.candidates.length>512||
     ![minX,maxX,minZ,maxZ].every(Number.isSafeInteger)||maxX<=minX||maxZ<=minZ||maxX-minX>160||maxZ-minZ>160||
     JSON.stringify(recorded.rows)!==JSON.stringify(snowParcelRoadMask(plan)))
    throw Error('Invalid saved Snow decoration mask');
  const mask=maskReader(recorded.rows), candidates=new Map();
  const inside=point=>inBounds(recorded.bounds,point);
  if(recorded.rows.some(([z,min,max])=>!inside([min,0,z])||!inside([max-1,0,z])))
    throw Error('Saved Snow mask crosses its authorized boundary');
  for(const entry of recorded.candidates){
    const {tx,tz,root,cells}=entry;
    const source=recorded.version===1?s17:entry.source;
    const id=siteKey(source,tx,tz);
    const allowed=materialsFor(source);
    if(![s17,frostbound].includes(source)||!Number.isSafeInteger(tx)||!Number.isSafeInteger(tz)||
       !xyz(root)||!Array.isArray(cells)||!inside(root)||!cells.length||cells.length>512||
       candidates.has(id)||!overlaps(cells,mask)||
       !cells.every(cell=>Array.isArray(cell)&&cell.length===4&&xyz(cell.slice(0,3))&&inside(cell)&&allowed.has(cell[3])))
      throw Error('Invalid saved native Snow candidate');
    candidates.set(id,JSON.stringify([root,cells]));
  }
  const outcomes=new WeakMap();
  return candidate=>{
    if(outcomes.has(candidate))return outcomes.get(candidate);
    const {tx,tz,root,cells}=candidate;
    const outside=!overlaps(cells,mask);
    if(!outside&&candidates.get(siteKey(emitter,tx,tz))!==JSON.stringify([root,cells]))
      throw Error('Unreviewed native Snow candidate intersects the saved footprint');
    outcomes.set(candidate,outside);
    return outside;
  };
}
