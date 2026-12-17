import { BLOCK, chunkCoord } from '../voxel.mjs';
import { ENVIRONMENT_GROUND as G } from '../environment-ground.mjs';
import { inspectSnowS17SourceCell } from './terrain-preparation-protection.mjs';

const columnKey = (x,z) => x+','+z;
const siteKey = (tx,tz) => columnKey(tx,tz);
const materials = new Set([BLOCK.WOOD,G.coldNeedles,G.snowyNeedles]);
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

/** Propose whole native S17 candidates before any per-chunk clipping. */
export function inspectSnowParcelDecoration(world,plan,bounds,{reservedAt,knownEmptyOwners}={}) {
  const base=world.base;
  if(plan.biome!=='snow'||plan.classification!=='village'||world.seed!==plan.seed||
     base.generationProfile.generator!==plan.generator||world.edits.size||world.pack2Cells.size||
     world.manual14Layer||world.pack3Runtime||world.pack5Layer||typeof reservedAt!=='function')
    throw Error('Snow decoration requires a fresh reserved footprint');
  const rows=snowParcelRoadMask(plan), mask=maskReader(rows), chunks=new Map(), candidates=new Map();
  for(const [z,min,max] of rows)for(let cx=chunkCoord(min);cx<=chunkCoord(max-1);cx++){
    const cz=chunkCoord(z);
    chunks.set(columnKey(cx,cz),[cx,cz]);
  }
  for(const [cx,cz] of chunks.values())base.inspectWholeSnowS17Candidates(cx,cz,({tx,tz,root,cells})=>{
    if(!overlaps(cells,mask))return;
    const id=siteKey(tx,tz);
    if(candidates.has(id))return;
    for(const [x,y,z,material] of [root,...cells]){
      if(!inBounds(bounds,[x,y,z]))throw Error('Whole Snow candidate crosses the reviewed terrain boundary');
      if(material!==undefined&&!materials.has(material))
        throw Error('Snow candidate has an unknown material at '+[x,y,z].join(','));
      const result=inspectSnowS17SourceCell(world,[x,y,z],material,{reservedAt,knownEmptyOwners});
      if(!result.ok)
        throw Error('Snow candidate intersects protected or unreviewed terrain ('+result.reason+') at '+result.at.join(','));
    }
    candidates.set(id,{tx,tz,root,cells});
  });
  const whole=[...candidates.values()].sort((a,b)=>a.tz-b.tz||a.tx-b.tx);
  // An identical block ID from a higher-priority source can cover a native
  // proposal. The same geology reader retains those sources and must see air.
  if(whole.length)base.withSnowSettlementGeology(bounds,()=>{
    for(const {cells} of whole)for(const [x,y,z] of cells)
      if(world.get(x,y,z)!==BLOCK.AIR)
        throw Error('Snow proposal overlaps another native source at '+[x,y,z].join(','));
  });
  return {version:1,bounds:{...bounds},rows,candidates:whole};
}

export function openSnowParcelDecoration(plan) {
  const recorded=plan.snowS17;
  if(recorded===undefined)return;
  const {minX,maxX,minZ,maxZ}=recorded?.bounds??{};
  if(recorded?.version!==1||!Array.isArray(recorded.candidates)||recorded.candidates.length>512||
     ![minX,maxX,minZ,maxZ].every(Number.isSafeInteger)||maxX<=minX||maxZ<=minZ||maxX-minX>160||maxZ-minZ>160||
     JSON.stringify(recorded.rows)!==JSON.stringify(snowParcelRoadMask(plan)))
    throw Error('Invalid saved Snow decoration mask');
  const mask=maskReader(recorded.rows), candidates=new Map();
  const inside=point=>inBounds(recorded.bounds,point);
  if(recorded.rows.some(([z,min,max])=>!inside([min,0,z])||!inside([max-1,0,z])))
    throw Error('Saved Snow mask crosses its authorized boundary');
  for(const {tx,tz,root,cells} of recorded.candidates){
    const id=siteKey(tx,tz);
    if(!Number.isSafeInteger(tx)||!Number.isSafeInteger(tz)||!xyz(root)||!Array.isArray(cells)||
       !inside(root)||!cells.length||cells.length>512||candidates.has(id)||!overlaps(cells,mask)||
       !cells.every(cell=>Array.isArray(cell)&&cell.length===4&&xyz(cell.slice(0,3))&&inside(cell)&&materials.has(cell[3])))
      throw Error('Invalid saved native Snow candidate');
    candidates.set(id,JSON.stringify([root,cells]));
  }
  return ({tx,tz,root,cells})=>{
    if(!overlaps(cells,mask))return true;
    if(candidates.get(siteKey(tx,tz))!==JSON.stringify([root,cells]))
      throw Error('Unreviewed native Snow candidate intersects the saved footprint');
    return false;
  };
}
