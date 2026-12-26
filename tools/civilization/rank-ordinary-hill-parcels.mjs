// Advisory only. Reuse the one immutable bearing survey, never a clearance,
// an edit, or a grant. The stock hill, mount and paved road still decide.
import {ownerMask} from './prestige-owner-claims.mjs';
import {chooseInstitutionHillBase} from '../../src/civilization/institution-hill-base-pick.mjs';
import {orientFoundationContact} from '../../src/civilization/settlement-foundation-centers.mjs';
import {settlementBiomeAt} from '../../src/civilization/site-discovery.mjs';
import {WORLD_MAX_Y} from '../../src/depth.mjs';
import {indexHillLandmarks} from './clear-hill-centers.mjs';

const directions = ['north','east','south','west'];
const vectors = [[0,-1],[1,0],[0,1],[-1,0]];

function turnDoors(contract,turns) {
  const [w,,d] = contract.dimensions;
  return contract.entrances.map(({at:[u,y,v],facing}) => {
    const [x,z] = orientFoundationContact(u,v,w,d,turns);
    const [dx,dz] = vectors[(directions.indexOf(facing)+turns)%4];
    return {x,y,z,dx,dz};
  });
}

// The trade approach starts one step from the threshold. A recessed entrance
// can have several steps inside the level pad. Prefer an untouched outlet
// beyond the lane, without ruling out a graded descent or a turning street.
function roadCost(doors,x,z,width,depth,baseY,ground) {
  let cost=0;
  for (const door of doors) {
    let last=baseY+door.y;
    for (let step=1;step<=9;step++) {
      const u=door.x+step*door.dx,v=door.z+step*door.dz;
      const onPad=u>=-1&&u<=width&&v>=-1&&v<=depth;
      const top=onPad ? baseY-1 : ground(x+u,z+v);
      if (top===null) {
        if (step<=5) return null;
        cost+=4;
        break;
      }
      if (top===undefined) {cost+=step<=5?6:2;continue;}
      const feet=Math.max(top+1,step<4?baseY+door.y-step:top+1);
      const rise=Math.abs(last-feet);
      cost+=rise>1 ? (step<=5?10:2) : rise;
      last=feet;
    }
  }
  return cost;
}

export function rankOrdinaryHillParcels(world,site,contract,terrain,options={}) {
  const {isReserved=()=>false,current=()=>true,limit=12}=options;
  const owners=ownerMask(world.seed,options);
  if (!terrain || !contract.entrances?.length || !contract.orientations?.length ||
      !contract.entrances.every(e=>directions.includes(e.facing)) || !current()) return null;
  const index=indexHillLandmarks(world,contract,terrain);
  if (!index) return null;
  const {margin,inside,sum,marks,owners:landmarkOwners}=index;
  const {size,stride,startX,startZ,top,missing}=terrain;
  const table=()=>new Uint32Array(stride*stride);
  const held=owners&&table(), blocked=table(),trees=table(),heights=table(),squares=table();
  const add=(t,i,n)=>{t[i]=t[i-1]+t[i-stride]-t[i-stride-1]+n;};
  const unknown=(u,v)=>sum(missing,u,v,u+1,v+1);
  for (let v=0;v<size;v++) {
    if (!current()) return null;
    for (let u=0;u<size;u++) {
      const x=startX+u,z=startZ+v,i=(v+1)*stride+u+1;
      const absent=unknown(u,v);
      if(held)add(held,i,Number(owners.occupied(x,z)));
      let closed=isReserved(x,z);
      // A missing column can be a removable crown. Distinguish it from
      // known wet ground and out-of-biome samples before ranking.
      if (absent&&!closed) {
        closed=settlementBiomeAt(x,z,world.seed)!==site.biome;
        for (let y=WORLD_MAX_Y;y>=0&&!closed;y--) {
          const id=world.get(x,y,z);
          if (id===76||world.getPack2State?.(x,y,z)?.id===76) closed=true;
          if (id) break;
        }
      }
      const height=absent?0:top[v*size+u];
      add(blocked,i,Number(closed));
      add(trees,i,Number(landmarkOwners.get(x+','+z)==='district-tree'));
      add(heights,i,height);
      add(squares,i,height*height);
    }
  }
  const ground=(u,v)=>{
    if (!inside(u,v)||(held&&sum(held,u,v,u+1,v+1))||sum(blocked,u,v,u+1,v+1)||sum(marks,u,v,u+1,v+1)) return null;
    return unknown(u,v)?undefined:top[v*size+u];
  };
  const [w,,d]=contract.dimensions;
  const refusals={landmark:0,reservedOrWet:0,bearing:0,road:0};
  if(owners)refusals.owned=0;
  const candidates=[];
  for (const turns of contract.orientations) {
    const [width,depth]=turns%2?[d,w]:[w,d];
    const doors=turnDoors(contract,turns);
    for (let v=margin;v+depth+margin<=size;v++) {
      if (!current()) return null;
      for (let u=margin;u+width+margin<=size;u++) {
        const count=t=>sum(t,u-margin,v-margin,u+width+margin,v+depth+margin);
        // The landmark safety margin is not an ownership envelope.
        if(held&&sum(held,u,v,u+width,v+depth)){refusals.owned++;continue;}
        if (count(marks)) {refusals.landmark++;continue;}
        if (count(blocked)) {refusals.reservedOrWet++;continue;}
        const cx=u+Math.floor(width/2),cz=v+Math.floor(depth/2);
        const core=t=>sum(t,u-1,v-1,u+width+1,v+depth+1);
        const area=(width+2)*(depth+2), absent=core(missing);
        if (unknown(cx,cz)||absent>area*0.20) {refusals.bearing++;continue;}
        const n=area-absent, mean=core(heights)/n;
        const road=roadCost(doors,u,v,width,depth,Math.round(mean)+1,ground);
        if (road===null) {refusals.road++;continue;}
        // A variance estimate keeps comparison O(1) per shifted footprint.
        // Uncertain trees cost more than one block of grading. Never use
        // this estimate to set the actual pad height or the cut depth.
        const variance=Math.max(0,core(squares)/n-mean*mean);
        const score=variance+(absent+count(trees))*40/area+road;
        candidates.push({u,v,cx,cz,turns,width,depth,score,doors});
      }
    }
  }
  candidates.sort((a,b)=>a.score-b.score);
  const poses=[];
  // Spread first attempts across the survey. Still keep legitimate one-cell
  // shifts and other certified rotations if only a narrow pocket is available.
  for (const spacing of [12,4,1]) {
    for (const p of candidates) {
      if (poses.length>=limit) break;
      const {u,v,cx,cz,width,depth,turns,doors}=p;
      const center=[startX+cx,top[cz*size+cx]+1,startZ+cz];
      if (p.rejected || poses.some(q=>q.turns===turns&&
        Math.max(Math.abs(q.center[0]-center[0]),Math.abs(q.center[2]-center[2]))<spacing)) continue;
      if (!current()) return null;
      const selection=chooseInstitutionHillBase(terrain,{x:startX+u,z:startZ+v,width,depth,
        preferredBaseY:center[1],permitSparse:true});
      if (!selection) {p.rejected=true;refusals.bearing++;continue;}
      const road=roadCost(doors,u,v,width,depth,selection.baseY,ground);
      poses.push({center,turns,road,work:selection.terrainEditsEstimate});
    }
  }
  // A skewed ridge can shift the legal pad by several blocks from the
  // estimated mean. Dispatch by the stock base and actual doorstep grade.
  poses.sort((a,b)=>a.road-b.road||a.work-b.work);
  return {poses,refusals,candidates:candidates.length,...(owners&&{ownerObservation:owners.stamp})};
}

// Keep only deterministic negative observations for one immutable survey.
// A refusal can exclude a pose, never grant clearance. A failed grade, route,
// collective budget or projected fit must not exclude a different placement.
export function createHillRefusalIndex(biome) {
  const contacts=new Map(), cuts=[];
  return {
    remember({reason,at},pose,probes) {
      if (!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger)) return;
      const k=at.join(',');
      // Desert has no projected Forest/Snow/Mountain canopy. This exact
      // non-geology cut is unavoidable at the same pad height and in the
      // same clearance band. Other elevations must get their own hearing.
      if (biome==='desert'&&reason==='not-ordinary-solid') {
        cuts.push({at,reason,base:pose.origin[1]});
      } else if ((biome==='snow'&&(reason==='unattributed-snow-needle'||
          reason?.startsWith('Snow candidate intersects protected or unreviewed terrain'))||
          ['unknown-tree-provenance','ambiguous-tree-provenance','not-source-owned-decorative-accent',
            'reserved-generated-tree','protected-generated-tree','edited-generated-tree'].includes(reason))&&
          probes.some(p=>p.join(',')===k)) {
        contacts.set(k,{at,reason});
      }
    },
    blocked(pose,[w,h,d],probes) {
      const [x,y,z]=pose.origin,[width,depth]=pose.turns%2?[d,w]:[w,d];
      const cut=cuts.find(({at:[a,b,c],base})=>base===y&&b>=y&&b<y+h&&
        a>=x-1&&a<=x+width&&c>=z-1&&c<=z+depth);
      if (cut) return cut;
      if (contacts.size&&probes) for (const p of probes) {
        const refusal=contacts.get(p.join(','));
        if (refusal) return refusal;
      }
    },
  };
}
