import { WORLD_MAX_Y } from '../depth.mjs';
import { isCandidateGeologyMaterial } from '../living-underworld/protected-entrance-envelope.mjs';
import { mountainV8Material } from '../manual-biomes/mountain-v8-materials.mjs';

export const SETTLEMENT_EARTHWORKS_VERSION = 1;

// Experimental work limits. These do not replace stock placement or road limits.
const policies = {
  village: { districts: 1, frontage: 4, trunk: 1, branch: 1, taper: 2, columns: 8192, cells: 1024 },
  town: { districts: 2, frontage: 4, trunk: 3, branch: 1, taper: 3, columns: 24576, cells: 2048 },
  city: { districts: 3, frontage: 5, trunk: 3, branch: 3, taper: 4, columns: 49152, cells: 4096 },
};
const neighbor = [[1,0],[-1,0],[0,1],[0,-1]];
const solid = id => id > 0 && (isCandidateGeologyMaterial(id) || mountainV8Material(id)?.terrain === true);
const key = (x,z) => x+','+z;
const compare = ([x,z],[a,b]) => z-b || x-a;
const issued = new WeakSet();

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

const fail = (reason, at) => ({ok:false,reason,...(at&&{at})});
const pair = p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger);

/** Read a fixed, finite snapshot of the unmodified source. No writes or world cache reads are required by this planner. */
export function planSettlementEarthworks({seed,generator,site,biome,classification,center,region,lotSize,
  readColumn,readCell,permits}) {
  const policy=Object.hasOwn(policies,classification)&&policies[classification];
  if(!policy||!Number.isSafeInteger(seed)||seed!==(seed|0)||typeof generator!=='string'||
     !new RegExp('^civ:surface-v1:'+seed+':-?\\d+:-?\\d+$').test(site)||typeof biome!=='string'||
     !pair(center)||!pair(lotSize)||!lotSize.every(n=>n>=4&&n<=64)||!region||
     ![region.minX,region.maxX,region.minZ,region.maxZ].every(Number.isSafeInteger)||
     ![readColumn,readCell,permits].every(f=>typeof f==='function')) return fail('invalid-input');
  const {roads,lots,core}=layout(center,lotSize,policy);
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
  const plan={ok:true,version:SETTLEMENT_EARTHWORKS_VERSION,seed,generator,site,classification,biome,targetY,
    roads,lots,changes,metrics};
  function seal(value) {
    if(value&&typeof value==='object') {Object.freeze(value);Object.values(value).forEach(seal);}
    return value;
  }
  issued.add(plan);
  return seal(plan);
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
