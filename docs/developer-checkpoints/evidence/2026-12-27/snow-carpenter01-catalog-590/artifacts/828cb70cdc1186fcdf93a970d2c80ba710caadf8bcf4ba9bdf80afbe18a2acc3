import { WORLD_MAX_Y } from '../depth.mjs';
import { isCandidateGeologyMaterial } from '../living-underworld/protected-entrance-envelope.mjs';
import { mountainV8Material } from '../manual-biomes/mountain-v8-materials.mjs';

export const SETTLEMENT_EARTHWORKS_VERSION = 1;
export const SETTLEMENT_PARCEL_EARTHWORKS_VERSION = 2;

// Experimental work limits. These do not replace stock placement or road limits.
const policies = {
  village: { minimum: 6, districts: 1, frontage: 4, trunk: 1, branch: 1, taper: 2, columns: 8192, cells: 1024 },
  town: { minimum: 12, districts: 2, frontage: 4, trunk: 3, branch: 1, taper: 3, columns: 24576, cells: 2048 },
  city: { minimum: 20, districts: 3, frontage: 5, trunk: 3, branch: 3, taper: 4, columns: 49152, cells: 4096 },
};
const neighbor = [[1,0],[-1,0],[0,1],[0,-1]];
const solid = id => id > 0 && (isCandidateGeologyMaterial(id) || mountainV8Material(id)?.terrain === true);
const key = (x,z) => x+','+z;
const compare = ([x,z],[a,b]) => z-b || x-a;
const issued = new WeakSet();
const maxSavedPlanBytes = 1024 * 1024;

function issuePlan(plan) {
  function seal(value) {
    if(value&&typeof value==='object') {Object.freeze(value);Object.values(value).forEach(seal);}
    return value;
  }
  seal(plan);
  issued.add(plan);
  return plan;
}

export async function settlementEarthworksDigest(raw) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

export function pinSnowSettlementDecoration(plan,snowS17) {
  if(!issued.has(plan)||plan.version!==SETTLEMENT_PARCEL_EARTHWORKS_VERSION||plan.biome!=='snow'||
     plan.classification!=='village'||plan.snowS17!==undefined||![1,2].includes(snowS17?.version))
    throw Error('Snow decoration requires an original fresh parcel plan');
  return issuePlan({...plan,snowS17});
}

function layout([cx,cz], [width,depth], policy) {
  const {districts,frontage,trunk,branch}=policy;
  const roads=[], lots=[], core=new Map();
  const east=cx+trunk+2;
  const last=east+(width+2)*frontage-3;
  const approachLength=5;
  const pitch=2*(depth+approachLength)+branch+4;
  function road(kind,x0,z0,x1,z1) {
    const cells=[];
    for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++) {
      cells.push([x,z]);core.set(key(x,z),[x,z]);
    }
    roads.push({kind,cells});
  }
  const axis=Math.floor(trunk/2);
  road('trunk',cx-axis,cz,cx+axis,cz+(districts-1)*pitch+branch-1);
  for(let district=0;district<districts;district++) {
    const avenue=cz+district*pitch;
    road('branch',cx+axis,avenue,last,avenue+branch-1);
    for(let index=0;index<frontage;index++) {
      const x=east+index*(width+2);
      for(const side of [-1,1]) {
        const landing=side<0?avenue-1:avenue+branch;
        const z=side<0?avenue-depth-approachLength:avenue+branch+approachLength;
        const centerX=x+Math.floor(width/2);
        const approach=Array.from({length:approachLength},(_,i)=>[centerX,landing+side*i]);
        const door=approach.at(-1);
        lots.push({min:[x,z],max:[x+width,z+depth],door,approach});
        for(let dz=z;dz<z+depth;dz++) for(let dx=x;dx<x+width;dx++) core.set(key(dx,dz),[dx,dz]);
        for(const [ax,az] of approach) core.set(key(ax,az),[ax,az]);
      }
    }
  }
  return {roads,lots,core};
}

const directions = ['north', 'south', 'west', 'east'];

function parcelLayout([cx, cz], parcels, { districts, trunk, branch }) {
  const roads = [], lots = [], core = new Map();
  const axis = Math.floor(trunk / 2), startX = cx + axis;
  const lane = 3, gap = 5;
  const pitch = 2 * (Math.max(...parcels.map(parcel => parcel.size[1])) + lane + 2) + branch + gap;
  const mark = (x, z) => core.set(key(x, z), [x, z]);
  function road(kind, x0, z0, x1, z1) {
    const cells = [];
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      cells.push([x, z]);
      mark(x, z);
    }
    roads.push({ kind, cells });
  }
  road('trunk', cx - axis, cz, startX, cz + (districts - 1) * pitch + branch - 1);
  let offset = 0;
  for (let district = 0; district < districts; district++) {
    const count = Math.ceil((parcels.length - offset) / (districts - district));
    const section = parcels.slice(offset, offset + count);
    offset += count;
    const avenue = cz + district * pitch;
    let x = cx + trunk + gap;
    for (let index = 0; index < section.length; index += 2) {
      const pair = section.slice(index, index + 2);
      for (const [bank, parcel] of pair.entries()) {
        const { size: [width, depth], frontage: { facing, offset: doorOffset }, canonicalId, sourceVersion, turns } = parcel;
        const near = bank ? avenue + branch - 1 : avenue;
        const z = bank ? near + lane + 1 : near - lane - depth;
        const east = x + width, south = z + depth;
        const door = facing === 'north' ? [x + doorOffset, z - 1] : facing === 'south' ? [x + doorOffset, south] :
          facing === 'west' ? [x - 1, z + doorOffset] : [east, z + doorOffset];
        const gutter = facing === 'east' ? east + 1 : x - 2;
        const straight = facing === (bank ? 'north' : 'south');
        const points = straight ? [[door[0], near], door] : [[gutter, near], [gutter, door[1]], door];
        const approach = [points[0]];
        for (const [endX, endZ] of points.slice(1)) {
          let [ax, az] = approach.at(-1);
          while (ax !== endX || az !== endZ) {
            ax += Math.sign(endX - ax);
            az += Math.sign(endZ - az);
            approach.push([ax, az]);
          }
        }
        lots.push({ min: [x, z], max: [east, south], door, approach, source: { canonicalId, sourceVersion, turns } });
        for (const [ax, az] of approach) mark(ax, az);
        for (let dz = z; dz < south; dz++) for (let dx = x; dx < east; dx++) mark(dx, dz);
      }
      x += Math.max(...pair.map(parcel => parcel.size[0])) + gap;
    }
    road('branch', startX, avenue, x - gap + 1, avenue + branch - 1);
  }
  return { roads, lots, core };
}

const fail = (reason, at) => ({ok:false,reason,...(at&&{at})});
const pair = p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger);
const lotDimensions = size => pair(size) && size.every(n => n >= 4 && n <= 64);

function validParcels(parcels, { minimum, districts, frontage }) {
  if (!Array.isArray(parcels) || parcels.length < minimum || parcels.length > 2 * districts * frontage) return false;
  const ids = new Set();
  for (const parcel of parcels) {
    const { canonicalId, sourceVersion, turns, size, frontage } = parcel ?? {};
    if (typeof canonicalId !== 'string' || !canonicalId || ids.has(canonicalId) || !/^[a-f0-9]{64}$/.test(sourceVersion ?? '') ||
        ![0, 1, 2, 3].includes(turns) || !lotDimensions(size) || !directions.includes(frontage?.facing) ||
        !Number.isInteger(frontage.offset) || frontage.offset < 0 ||
        frontage.offset >= size[frontage.facing === 'north' || frontage.facing === 'south' ? 0 : 1]) return false;
    ids.add(canonicalId);
  }
  return true;
}

/** Read a fixed, finite snapshot of the unmodified source. No writes or world cache reads are required by this planner. */
export function planSettlementEarthworks({seed,generator,site,biome,classification,center,region,lotSize,parcels,
  readColumn,readCell,permits}) {
  const policy=Object.hasOwn(policies,classification)&&policies[classification];
  const exact = parcels !== undefined;
  if(!policy||!Number.isSafeInteger(seed)||seed!==(seed|0)||typeof generator!=='string'||
     !new RegExp('^civ:surface-v1:'+seed+':-?\\d+:-?\\d+$').test(site)||typeof biome!=='string'||
     !pair(center)||(exact ? lotSize !== undefined || !validParcels(parcels, policy) : !lotDimensions(lotSize))||!region||
     ![region.minX,region.maxX,region.minZ,region.maxZ].every(Number.isSafeInteger)||
     ![readColumn,readCell,permits].every(f=>typeof f==='function')) return fail('invalid-input');
  const {roads,lots,core}=exact ? parcelLayout(center,parcels,policy) : layout(center,lotSize,policy);
  // Include the access landing and the full one-cell clearance around each planned parcel.
  for(const {min,max} of lots) for(let z=min[1]-1;z<=max[1];z++) for(let x=min[0]-1;x<=max[0];x++)
    core.set(key(x,z),[x,z]);
  if(core.size>policy.columns) return fail('column-budget');
  const inside = (x,z)=>x>=region.minX&&x<region.maxX&&z>=region.minZ&&z<region.maxZ;
  const ring=new Map([...core].map(([k,p])=>[k,[...p,0]]));
  let edge=[...ring.values()];
  for(let distance=1;distance<=policy.taper+1;distance++) {
    const next=[];
    for(const [x,z] of edge) for(const [dx,dz] of neighbor) {
      const a=x+dx,b=z+dz,k=key(a,b);
      if(ring.has(k)) continue;
      const column=[a,b,distance];ring.set(k,column);next.push(column);
    }
    if(ring.size>policy.columns) return fail('column-budget');
    edge=next;
  }
  const samples=new Map(), coreHeights=[];
  let outside=0;
  for(const [x,z,d] of [...ring.values()].sort(compare)) {
    if(!inside(x,z)) return fail('outside-reviewed-region',[x,z]);
    const c=readColumn(x,z);
    if(!c||!Number.isSafeInteger(c.topY)||c.topY<3||c.topY>WORLD_MAX_Y-2||!solid(c.cap)||!solid(c.subsoil)||
      readCell(x,c.topY,z)!==c.cap||readCell(x,c.topY-1,z)!==c.subsoil||
      readCell(x,c.topY+1,z)!==0||readCell(x,c.topY+2,z)!==0) return fail('unverified-bearing',[x,z]);
    samples.set(key(x,z),c);
    if(!d){coreHeights.push(c.topY);outside+=Number(c.biome!==biome);}
  }
  if(samples.get(key(...center)).biome!==biome||outside*5>core.size) return fail('biome-envelope');
  const targetY=coreHeights.sort((a,b)=>a-b)[Math.floor(coreHeights.length/2)];
  const tops=new Map(), changes=[];
  const metrics={columns:0,cutCells:0,fillCells:0,supports:0,capChanges:0,taperColumns:0,
    outsideColumns:outside,footprintColumns:core.size};
  for(const [x,z,d] of [...ring.values()].sort(compare)) {
    const k=key(x,z), c=samples.get(k);
    // Use a discrete ramp that tends to the native column by the outer ring.
    const offset=targetY-c.topY;
    const delta=d?Math.sign(offset)*Math.max(0,Math.abs(offset)-d):offset;
    const top=c.topY+delta;
    tops.set(k,top);
    if(!delta) continue;
    if(d>policy.taper||Math.abs(delta)>2||top<3||top>WORLD_MAX_Y-2) return fail('grade-depth',[x,z]);
    if(c.biome!==biome) return fail('cross-biome-edit',[x,z]);
    for(let y=Math.max(top,c.topY)+1;y<=top+2;y++)
      if(readCell(x,y,z)!==0)return fail('obstructed-clearance',[x,y,z]);
    const writes=[];
    function add(y,id,action) {
      const prior=readCell(x,y,z);
      if(prior===id) return true;
      if(!permits(x,y,z,action)|| (action==='fill'?prior!==0:!solid(prior)))return false;
      writes.push([y,id,prior]);
      return true;
    }
    if(delta>0) {
      if(!add(c.topY,c.subsoil,'cut')) return fail('protected-cell',[x,c.topY,z]);
      for(let y=c.topY+1;y<=top;y++)
        if(!add(y,y===top?c.cap:c.subsoil,'fill'))return fail('protected-cell',[x,y,z]);
      metrics.fillCells+=delta;
      metrics.supports++;
    } else {
      if(!solid(readCell(x,top,z))||!solid(readCell(x,top-1,z)))return fail('unverified-bearing',[x,top,z]);
      for(let y=top+1;y<=c.topY;y++) if(!add(y,0,'cut'))return fail('protected-cell',[x,y,z]);
      if(!add(top,c.cap,'cut'))return fail('protected-cell',[x,top,z]);
      metrics.cutCells-=delta;
    }
    metrics.capChanges+=writes.length-Math.abs(delta);
    if(metrics.cutCells+metrics.fillCells+metrics.capChanges>policy.cells)return fail('edit-budget');
    metrics.columns++;
    metrics.taperColumns+=Number(d>0);
    changes.push([x,z,writes.sort((a,b)=>a[0]-b[0])]);
  }
  for(const [x,z] of changes) for(const [dx,dz] of neighbor)
    if(Math.abs(tops.get(key(x,z))-tops.get(key(x+dx,z+dz)))>1) return fail('edge-step',[x,z]);
  const plan={ok:true,version:exact ? SETTLEMENT_PARCEL_EARTHWORKS_VERSION : SETTLEMENT_EARTHWORKS_VERSION,seed,generator,site,classification,biome,targetY,
    roads,lots,changes,metrics};
  return issuePlan(plan);
}

/** Reopen exact generation bytes under the hash from the native profile. */
export async function restoreSettlementEarthworksPlan(raw, { seed, generator, site, sha256 }) {
  if (typeof raw!=='string'||!raw.length||raw.length>maxSavedPlanBytes||
      typeof sha256!=='string'||!/^[a-f0-9]{64}$/.test(sha256)||await settlementEarthworksDigest(raw)!==sha256)
    throw Error('Saved settlement earthworks plan is missing or mismatched');
  const plan=JSON.parse(raw);
  const policy=Object.hasOwn(policies,plan?.classification)&&policies[plan.classification];
  if(!policy||plan.ok!==true||plan.version!==SETTLEMENT_PARCEL_EARTHWORKS_VERSION||plan.seed!==seed||
     plan.generator!==generator||plan.site!==site||plan.biome!=='snow'||plan.classification!=='village'||
     !Array.isArray(plan.roads)||!plan.roads.length||!Array.isArray(plan.lots)||
     plan.lots.length<policy.minimum||plan.lots.length>2*policy.districts*policy.frontage||
     !Array.isArray(plan.changes)||!(plan.changes.length||plan.snowS17?.candidates?.length)||
     plan.changes.length>policy.cells||JSON.stringify(plan)!==raw)
    throw Error('Saved settlement earthworks plan has an unsupported layout');
  const validRoad=road=>['trunk','branch'].includes(road?.kind)&&Array.isArray(road.cells)&&road.cells.length&&road.cells.every(pair);
  const validLot=lot=>pair(lot?.min)&&pair(lot.max)&&lotDimensions(lot.max.map((n,i)=>n-lot.min[i]))&&
    Array.isArray(lot.approach)&&lot.approach.length&&lot.approach.every(pair)&&pair(lot.door)&&
    typeof lot.source?.canonicalId==='string'&&/^[a-f0-9]{64}$/.test(lot.source.sourceVersion??'')&&[0,1,2,3].includes(lot.source.turns);
  const validWrite=entry=>Array.isArray(entry)&&entry.length===3&&entry.every(Number.isSafeInteger)&&entry[0]>=3&&
    entry[0]<=WORLD_MAX_Y&&[entry[1],entry[2]].every(id=>id===0||solid(id));
  if(!plan.roads.every(validRoad)||!plan.lots.every(validLot)||!plan.changes.every(row=>Array.isArray(row)&&
     row.length===3&&pair(row.slice(0,2))&&Array.isArray(row[2])&&row[2].length&&row[2].every(validWrite))||
     plan.changes.reduce((n,row)=>n+row[2].length,0)>policy.cells)
    throw Error('Saved settlement earthworks plan has invalid terrain cells');
  return issuePlan(plan);
}

/** Immutable sparse column reader. No read depends on which chunk is loaded first. */
export function settlementEarthworksColumn(plan,{seed,generator}) {
  if(!issued.has(plan)||plan.seed!==seed||plan.generator!==generator) throw Error('Earthworks identity mismatch');
  const columns=new Map(plan.changes.map(([x,z,writes])=>{
    const cells=new Map(writes.map(([y,id])=>[y,id]));
    return [key(x,z),Object.freeze({get:y=>cells.get(y)})];
  }));
  return (x,z)=>columns.get(key(x,z));
}
