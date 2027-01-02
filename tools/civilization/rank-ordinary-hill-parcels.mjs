// Advisory only. Reuse the one immutable bearing survey, never a clearance,
// an edit, or a grant. The stock hill, mount and paved road still decide.
import assert from 'node:assert/strict';
import {createMobSourceRevision} from '../../src/mobs/source-edit-epoch.mjs';
import {digest,ownerMask} from './prestige-owner-claims.mjs';
import {chooseInstitutionHillBase} from '../../src/civilization/institution-hill-base-pick.mjs';
import {orientFoundationContact,scanVillageBearingTerrain} from '../../src/civilization/settlement-foundation-centers.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionContains,settlementBiomeAt} from '../../src/civilization/site-discovery.mjs';
import {WORLD_MAX_Y} from '../../src/depth.mjs';
import {indexHillLandmarks} from './clear-hill-centers.mjs';
import {bindStockShopPreflights} from './stock-shop-preflight.mjs';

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
  return rankParcels(world,site,contract,terrain,options);
}

// Synchronous nominations on one already opened, read-only native world.
// readLive must reread the current queue revision, both owner files and
// reserved-lots list. Never retain a mask, a pose or a refusal across batches.
export function rankNativeLotShortlist(world, originals, {
  region, alternate=0, reach, center, owners, readLive, deadline, limit=12, sourcePreflights,
}) {
  const started=performance.now(), seed=world.seed;
  assert(Number.isFinite(deadline)&&deadline>started&&deadline<=started+90000,'Expired or invalid native deadline');
  assert(region?.length===2&&region.every(Number.isSafeInteger));
  assert(Number.isSafeInteger(reach)&&reach>=32&&reach<=192&&Number.isSafeInteger(limit)&&limit>0&&limit<=192);
  assert(originals.length>0&&originals.length<=8&&
    new Set(originals.map(r=>r.source.canonicalId)).size===originals.length,'Expected distinct originals');
  const rows=structuredClone(originals), [rx,rz]=region;
  const stockPreflights=bindStockShopPreflights(rows,sourcePreflights);
  const {queueRevision,snapshotSha256,archiveSha256}=owners.stamp;
  ownerMask(seed,{owners,queueRevision});
  const revision=createMobSourceRevision(world), epoch=revision();
  const snapshot=()=>digest(JSON.stringify([world.save(),world.pack2Snapshot()]));
  const initial=snapshot();
  const current=()=>performance.now()<deadline&&world.seed===seed&&revision()===epoch;
  let reserved;
  function check() {
    const live=readLive();
    assert(live.queueRevision===queueRevision&&digest(live.snapshotBytes)===snapshotSha256&&
      digest(live.archiveBytes)===archiveSha256,'Stale owner revision, snapshot or pair archive');
    assert(Array.isArray(live.held)&&live.held.every(({bounds:b})=>Array.isArray(b)&&b.length===4&&
      b.every(Number.isSafeInteger)&&b[0]<b[2]&&b[1]<b[3]),'Invalid reserved lots');
    reserved??=structuredClone(live.held);
    assert.deepEqual(live.held,reserved,'Reserved lots changed during survey');
    assert(snapshot()===initial&&current(),'Native survey expired or world changed');
  }
  check();
  const site=discoverProceduralSettlementSite(world,rx,rz,alternate);
  assert(site&&['village','town'].includes(site.classification),'No ordinary settlement');
  const [x,z]=center??[site.center[0],site.center[2]];
  assert(Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&settlementRegionContains(rx,rz,x,z));
  for(const {source:s,contract:c} of rows){
    assert(s.biome===site.biome&&(s.settlement??'village')===site.classification,'Different native biome or class');
    assert(s.canonicalId===c.canonicalId&&s.sourceVersion===c.sourceVersion&&
      /^[a-f0-9]{64}$/.test(s.sourceVersion)&&digest(JSON.stringify(c))===s.placementSha256,'Changed placement contract');
  }
  const survey={...site,center:[x,site.center[1],z]};
  const scan=scanVillageBearingTerrain(world,survey,(a,b)=>readSettlementPlotBearing(world,a,b,site.biome),current,reach);
  let step;
  do {step=scan.next();} while(!step.done);
  assert(step.value&&current(),'Incomplete native bearing scan');
  const isReserved=(a,b)=>!settlementRegionContains(rx,rz,a,b)||
    reserved.some(({bounds:[l,t,r,d]})=>a>=l&&a<r&&b>=t&&b<d);
  const tables=new Map(), results=[];
  for(const {source,contract} of rows){
    check();
    const screenPose=stockPreflights.get(source.canonicalId)?.screenPose;
    const ranked=rankParcels(world,site,contract,step.value,{current,owners,queueRevision,isReserved,limit,screenPose},tables);
    assert(ranked&&current(),'Incomplete parcel or landmark survey');
    results.push({canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,
      placementSha256:source.placementSha256,...ranked});
  }
  check();
  return {seed,site:site.id,center:[x,z],reach,reservationsSha256:digest(JSON.stringify(reserved)),
    tables:tables.size,results,grantsPlacementAuthority:false};
}

function prepareColumns(world,site,contract,terrain,owners,isReserved,current) {
  const index=indexHillLandmarks(world,contract,terrain);
  if (!index) return null;
  const {margin,inside,sum,marks,owners:landmarkOwners}=index;
  const {size,stride,startX,startZ,top,missing}=terrain;
  const table=()=>new Uint32Array(stride*stride);
  const held=owners&&table(), blocked=table(),trees=table(),heights=table(),squares=table();
  // Road probes revisit these cells on every shift, entrance and turn. Pack
  // exact singleton prefix facts once per immutable survey (+setback class).
  // 0 is known dry, 1 is unknown, 2 is a hard exclusion even when unknown.
  const availability=new Uint8Array(size*size);
  const add=(t,i,n)=>{t[i]=t[i-1]+t[i-stride]-t[i-stride-1]+n;};
  const unknown=(u,v)=>sum(missing,u,v,u+1,v+1);
  for (let v=0;v<size;v++) {
    if (!current()) return null;
    for (let u=0;u<size;u++) {
      const x=startX+u,z=startZ+v,i=(v+1)*stride+u+1;
      const absent=unknown(u,v);
      const occupied=held&&owners.occupied(x,z);
      if(held)add(held,i,Number(occupied));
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
      availability[v*size+u]=occupied||closed||sum(marks,u,v,u+1,v+1)?2:absent?1:0;
      const height=absent?0:top[v*size+u];
      add(blocked,i,Number(closed));
      add(trees,i,Number(landmarkOwners.get(x+','+z)==='district-tree'));
      add(heights,i,height);
      add(squares,i,height*height);
    }
  }
  const ground=(u,v)=>{
    const i=v*size+u;
    if (!inside(u,v)||availability[i]===2) return null;
    return availability[i]===1?undefined:top[i];
  };
  return {margin,sum,marks,held,blocked,trees,heights,squares,unknown,ground};
}

// A 385 x 385 survey with four turns can produce over half a million
// proposals. Keep their scores and scan ordinals, not half a million pose
// objects. Heapify once, then pop only as far as the exact checks require.
// Equal scores use the original turn/row/column scan order. An exhausted
// first pass leaves every ordinal in reverse order for tighter spacing.
function orderedSurvey(capacity) {
  const scores=new Float64Array(capacity), heap=new Uint32Array(capacity);
  let length=0;
  const earlier=(a,b)=>scores[a]<scores[b]||(scores[a]===scores[b]&&a<b);
  function sift(at,value,end) {
    for(let child=2*at+1;child<end;child=2*at+1) {
      if(child+1<end&&earlier(heap[child+1],heap[child]))child++;
      if(!earlier(heap[child],value))break;
      heap[at]=heap[child]; at=child;
    }
    heap[at]=value;
  }
  return {
    add(id,score){ scores[id]=score; heap[length++]=id; },
    get length(){return length;},
    *ordered(){
      for(let i=Math.floor(length/2)-1;i>=0;i--){
        sift(i,heap[i],length);
      }
      for(let i=length-1;i>=0;i--){
        const id=heap[0];
        if(i)sift(0,heap[i],i);
        heap[i]=id;
        yield id;
      }
    },
    *replay(){
      for(let i=length-1;i>=0;i--)if(!Number.isNaN(scores[heap[i]]))yield heap[i];
    },
    reject(id){scores[id]=NaN;},
  };
}

function rankParcels(world,site,contract,terrain,options,tables) {
  const {isReserved=()=>false,current=()=>true,limit=12,screenPose}=options;
  const owners=ownerMask(world.seed,options);
  if (!terrain || !contract.entrances?.length || !contract.orientations?.length ||
      !contract.entrances.every(e=>directions.includes(e.facing)) || !current()) return null;
  const key=contract.setbacks??1;
  const shared=tables?.get(key)??prepareColumns(world,site,contract,terrain,owners,isReserved,current);
  if(!shared)return null;
  tables?.set(key,shared);
  const {margin,sum,marks,held,blocked,trees,heights,squares,unknown,ground}=shared;
  const {size,startX,startZ,top,missing}=terrain;
  const [w,,d]=contract.dimensions;
  const refusals={landmark:0,reservedOrWet:0,bearing:0,road:0};
  if(owners)refusals.owned=0;
  const cells=size*size, rotations=[];
  const candidates=orderedSurvey(cells*contract.orientations.length);
  for (const turns of contract.orientations) {
    const [width,depth]=turns%2?[d,w]:[w,d];
    const doors=turnDoors(contract,turns);
    const offset=rotations.length*cells;
    rotations.push({turns,width,depth,doors});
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
        candidates.add(offset+v*size+u,score);
      }
    }
  }
  if(!current())return null;
  const poses=[];
  // Spread first attempts across the survey. Still keep legitimate one-cell
  // shifts and other certified rotations if only a narrow pocket is available.
  for (const spacing of [12,4,1]) {
    if(poses.length>=limit)break;
    let scanned=0;
    for (const id of spacing===12?candidates.ordered():candidates.replay()) {
      if (poses.length>=limit) break;
      if(++scanned%4096===0&&!current())return null;
      const {width,depth,turns,doors}=rotations[Math.floor(id/cells)];
      const u=id%size,v=Math.floor((id%cells)/size);
      const cx=u+Math.floor(width/2),cz=v+Math.floor(depth/2);
      const center=[startX+cx,top[cz*size+cx]+1,startZ+cz];
      if (poses.some(q=>q.turns===turns&&
        Math.max(Math.abs(q.center[0]-center[0]),Math.abs(q.center[2]-center[2]))<spacing)) continue;
      if (!current()) return null;
      const selection=chooseInstitutionHillBase(terrain,{x:startX+u,z:startZ+v,width,depth,
        preferredBaseY:center[1],permitSparse:true});
      if (!selection) {candidates.reject(id);refusals.bearing++;continue;}
      const road=roadCost(doors,u,v,width,depth,selection.baseY,ground);
      const pose={center,turns,road,work:selection.terrainEditsEstimate};
      // This advisory may reject the exact authored pose before expensive
      // hill preparation; it never authorizes placement, collision or residency.
      if(screenPose){
        const origin=[startX+u,selection.baseY,startZ+v];
        if(screenPose({origin,turns})){candidates.reject(id);refusals.sourceRoute=(refusals.sourceRoute??0)+1;continue;}
      }
      if(tables){
        const x=startX+u,z=startZ+v,origin=[x,selection.baseY,z];
        const owner=owners.review({owner:contract.canonicalId,version:contract.sourceVersion,
          seed:world.seed,site:site.id,dimensions:contract.dimensions,origin,turns,road:[]});
        if(owner.state!=='pending-root-reservation'){candidates.reject(id);refusals.owned++;continue;}
        pose.origin=origin;
        pose.offset=[((x%16)+16)%16,((z%16)+16)%16];
      }
      poses.push(pose);
    }
  }
  if(!current())return null;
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
