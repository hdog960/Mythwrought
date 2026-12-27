// Transactional hybrid native volumes. Keep the exact qualified mesh
// collar/vegetation; delegate only strictly interior exposed source faces.
// This is a prepared bank, not a live renderer mount.
import {runtimeSectionBounds} from '../world-height.mjs';
import {prepareVeilreachWitnessedShell,prepareVeilreachDirectPatch,prepareVeilreachClosedPatch,prepareVeilreachConnectedPatch,veilreachConnectedBounds} from './native-volume-witnessed-shell.mjs';
import {veilreachSectionShell,veilreachEdgeFaces,veilreachRootContacts,veilreachTileTopFidelity,
  veilreachTileBottomFidelity,veilreachCliffFidelity,veilreachAtlasStorageBytes,veilreachCompactRow} from './distance.mjs';
import {prepareVeilreachVolume,veilreachVolumeSlot,veilreachVolumeFaceRetained,VEILREACH_HYBRID_OWNER_BYTES,VEILREACH_VOLUME_RETAINED_RECTS,
  VEILREACH_VOLUME_MAX_OWNERS,VEILREACH_VOLUME_ATLAS_BYTES,VEILREACH_VOLUME_TRIANGLE_VERTICES} from './native-volume.mjs';

const axes=[[1,2],[0,2],[0,1]];
const vertices=rows=>rows.reduce((n,r)=>n+r.values.length/9,0);
const tileKey=r=>r.cx+','+r.cz;
const sameMap=(a,b)=>a.size===b.size&&[...a].every(([k,v])=>b.get(k)===v);
// Priority is visual-only and bounded. It cannot override owner, edit, distance,
// geometry, partition, triangle or byte admission gates.
export function veilreachPriorityOwners(keys=[]){
  if(!Array.isArray(keys)||keys.length>16||keys.some(k=>typeof k!=='string'||!k.length||k.length>128)||new Set(keys).size!==keys.length)throw Error('invalid visible priorities');
  return keys.slice();
}
export function orderVeilreachCandidates(candidates,priorityOwners=[]){
  const ranks=new Map(veilreachPriorityOwners(priorityOwners).map((k,i)=>[k,i]));
  return candidates.slice().sort((a,b)=>(ranks.get(a.r.key)??16)-(ranks.get(b.r.key)??16)||a.distance-b.distance||a.r.key.localeCompare(b.r.key));
}
// Fit an already qualified visible repair by restoring entire independent
// lower-priority tiles to their immutable fallback. Never partially roll
// back a tile whose later refinements depend on earlier witnesses.
// Only choose restorations that strictly improve at least one resource
// and worsen neither. Plan privately; caller applies only a complete fit.
export function planVeilreachPriorityCapacity({meshVertices,volumeCount,addedVertices,addedVolumes,maxVolumes,tiles}){
  const fits=(v,n)=>n<=maxVolumes&&v+36*n<=VEILREACH_VOLUME_TRIANGLE_VERTICES&&veilreachAtlasStorageBytes(v)+n*VEILREACH_HYBRID_OWNER_BYTES<=VEILREACH_VOLUME_ATLAS_BYTES;
  let v=meshVertices+addedVertices,n=volumeCount+addedVolumes;
  const restore=[];
  if(fits(v,n))return {restore,meshVertices:v,volumeCount:n};
  const candidates=tiles.filter(t=>t.eligible&&t.volumes>0&&t.meshDelta+36*t.volumes>=0&&veilreachAtlasStorageBytes(v)-veilreachAtlasStorageBytes(v-t.meshDelta)+t.volumes*VEILREACH_HYBRID_OWNER_BYTES>=0)
    .sort((a,b)=>b.distance-a.distance||a.key.localeCompare(b.key));
  for(const t of candidates){
    v-=t.meshDelta;n-=t.volumes;restore.push(t.key);
    if(fits(v,n))return {restore,meshVertices:v,volumeCount:n};
  }
  return null;
}
function* safeTile(terrain,old,next,priorFidelity){
  const {cx,cz}=old[0],keys=new Set(next.map(r=>r.key));
  if(keys.size!==old.length||next.length!==old.length||old.some(r=>!keys.has(r.key)))return 'owner-set';
  const edgeBefore=veilreachEdgeFaces(old,cx,cz);yield;
  if(!sameMap(edgeBefore,veilreachEdgeFaces(next,cx,cz)))return 'edge-fidelity';yield;
  const roots=veilreachRootContacts(terrain,cx,cz,next);yield;
  for(const [k,v] of veilreachRootContacts(terrain,cx,cz,old))if(!roots.has(k)||v&&!roots.get(k))return 'root-fidelity';
  let prior=priorFidelity.get(old);
  if(!prior){prior=new Map();priorFidelity.set(old,prior);}
  for(const metric of [veilreachTileTopFidelity,veilreachTileBottomFidelity]){
    if(!prior.has(metric)){yield;prior.set(metric,metric(terrain,cx,cz,old));}
    const a=prior.get(metric);
    yield;const b=metric(terrain,cx,cz,next);
    for(const k of ['missing','phantom','severe','error','score'])if(b[k]>a[k])return (metric===veilreachTileTopFidelity?'top-':'bottom-')+k;
  }
  return null;
}
function quad(v,i){
  const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
  const a=q.map((n,j)=>n-p[j]),b=r.map((n,j)=>n-p[j]);
  const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const axis=n.findIndex(k=>k!==0);
  if(axis<0||n.some((k,j)=>j!==axis&&k!==0))return null;
  const [u,w]=axes[axis],rect=[Math.min(p[u],q[u],r[u]),Math.min(p[w],q[w],r[w]),
    Math.max(p[u],q[u],r[u]),Math.max(p[w],q[w],r[w])];
  if(![p[axis],...rect].every(Number.isInteger))return null;
  return {axis,u,w,plane:p[axis],positive:n[axis]>0,rect};
}
function clipQuad(v,i,f,rect,out){
  const {axis,u,w,plane,positive}=f,[a,b,c,d]=rect;
  if(a>=c||b>=d)return;
  const corners=[[a,b],[c,b],[c,d],[a,d]],tag=v[i+8]-512;
  for(const j of positive===(axis!==1)?[0,1,2,0,2,3]:[0,3,2,0,2,1]){
    const p=[];p[axis]=plane;p[u]=corners[j][0];p[w]=corners[j][1];
    const [x,y,z]=p,uv=tag>=40?[axis===0?z:x,axis===1?z:y]:
      axis===0?[positive?z:-z,y]:axis===1?[positive?-z:z,x]:[positive?-x:x,y];
    out.push(...p,...v.slice(i+3,i+6),...uv,v[i+8]);
  }
}
const faceKey=(axis,positive,plane,a,b)=>[axis,Number(positive),plane,a,b].join('|');
// An independent occupancy-derived face census: no shell sampling or
// rectangle merging. Only strict interior front faces are delegated.
export function volumeInteriorFaces(volume){
  const iterator=prepareInteriorFaces(volume);let r;do{r=iterator.next();}while(!r.done);return r.value;
}
function* prepareInteriorFaces(volume){
  const lo=[1,1,1],hi=[15,volume.patchTop,15],faces=new Map();
  const inside=p=>p.every((n,i)=>n>=lo[i]&&n<hi[i]);
  for(let x=1;x<15;x++)for(let y=1;y<hi[1];y++)for(let z=1;z<15;z++){
    if(y===1&&z===1)yield;
    const p=[x,y,z];if(!veilreachVolumeSlot(volume,...p))continue;
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      const q=p.slice();q[axis]+=sign;
      if(!inside(q)||veilreachVolumeSlot(volume,...q))continue;
      const [u,w]=axes[axis],o=volume.origin;
      faces.set(faceKey(axis,sign>0,o[axis]+p[axis]+Number(sign>0),o[u]+p[u],o[w]+p[w]),1);
    }
  }
  return faces;
}
export function splitVeilreachVolumeShell(shell,volume){
  const iterator=prepareSplitShell(shell,volume);let r;do{r=iterator.next();}while(!r.done);return r.value;
}
function* prepareSplitShell(shell,volume){
  if(shell.key!==volume.key||!volume.patchTop||shell.values.length%54)return null;
  const lo=volume.origin.map(n=>n+1),hi=volume.origin.map((n,i)=>n+(i===1?volume.patchTop:15));
  const retained=[],removed=new Map(),retainedRects=new Uint8Array(VEILREACH_VOLUME_RETAINED_RECTS*4),v=shell.values;
  let rectCount=0,retainedInterior=0;const partition=new Map();
  for(let i=0;i<v.length;i+=54){
    if(i%(54*64)===0)yield;
    if(v[i+8]===516||v[i+8]===530){retained.push(...v.slice(i,i+54));continue;}
    const f=quad(v,i);if(!f)return null;
    const {axis,u,w,plane,positive,rect}=f,[a,b,c,d]=rect;
    if(plane<=lo[axis]||plane>=hi[axis]){retained.push(...v.slice(i,i+54));continue;}
    const A=Math.max(a,lo[u]),B=Math.max(b,lo[w]),C=Math.min(c,hi[u]),D=Math.min(d,hi[w]);
    if(A>=C||B>=D){retained.push(...v.slice(i,i+54));continue;}
    const crossing=A!==a||B!==b||C!==c||D!==d;
    for(let x=A;x<C;x++)for(let y=B;y<D;y++){
      const k=faceKey(axis,positive,plane,x,y);partition.set(k,(partition.get(k)??0)+1);
      if(!crossing)removed.set(k,(removed.get(k)??0)+1);
      else retainedInterior++;
    }
    if(crossing){
      if(rectCount>=VEILREACH_VOLUME_RETAINED_RECTS)return null;
      const origin=volume.origin;
      retainedRects.set([1+axis*2+Number(positive),plane-origin[axis],(A-origin[u])|((C-origin[u])<<4),(B-origin[w])|((D-origin[w])<<4)],rectCount++*4);
      retained.push(...v.slice(i,i+54));
    }
  }
  const expected=yield* prepareInteriorFaces(volume);
  if(!removed.size||!sameMap(partition,expected))return null;
  const delegated={...volume,retainedRects};
  // Verify actual encoded exclusions independently against the source faces.
  const encoded=new Map();let checked=0;
  for(const [k,n] of expected){
    if(checked++%128===0)yield;
    const [axis,pos,plane,a,b]=k.split('|').map(Number),[u,w]=axes[axis],cell=[];
    cell[axis]=plane-pos-volume.origin[axis];cell[u]=a-volume.origin[u];cell[w]=b-volume.origin[w];
    if(!veilreachVolumeFaceRetained(delegated,cell,axis,Boolean(pos)))encoded.set(k,n);
  }
  if(!sameMap(encoded,removed))return null;
  return {row:{...shell,values:retained,nativeVolume:true},volume:delegated,removedFaces:removed.size,retainedInterior,rectCount};
}

export function* prepareVeilreachHybridBank(terrain,rows,focus,{masked=new Set(),protectedOwners=new Set(),editedTiles=new Set(),maxVolumes=VEILREACH_VOLUME_MAX_OWNERS,retainWitnesses=true,priorityOwners=[],allowMeshOnly=false}={}){
  if(!Number.isInteger(maxVolumes)||maxVolumes<0||maxVolumes>VEILREACH_VOLUME_MAX_OWNERS)throw Error('invalid hybrid capacity');
  const priority=veilreachPriorityOwners(priorityOwners),prioritySet=new Set(priority),outcomes=new Map(priority.map(k=>[k,{key:k,reason:'absent',attempts:0}]));
  const note=(key,reason,extra={})=>{if(prioritySet.has(key))outcomes.set(key,{...outcomes.get(key),reason,...extra});};
  // Original rows are immutable fallback. All changes remain private.
  const bundles=new Map(),candidates=[],selected=[],stats={attempts:0,accepted:0,refused:0,removedFaces:0,cliffGain:0,retainedInterior:0,retainedRects:0,meshOnlyAccepted:0,meshPromoted:0,meshPromotionVertices:0,connectedReserveRefusals:0};
  for(const r of rows){const k=tileKey(r);if(!bundles.has(k))bundles.set(k,[]);bundles.get(k).push(r);}
  let count=vertices(rows),payload=0;
  if(count>VEILREACH_VOLUME_TRIANGLE_VERTICES||veilreachAtlasStorageBytes(count)>VEILREACH_VOLUME_ATLAS_BYTES)throw Error('over-budget fallback');
  for(const r of rows){
    if(masked.has(r.key)){note(r.key,'physical-mask');continue;}
    if(protectedOwners.has(r.key)){note(r.key,'protected-owner');continue;}
    if([[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([x,z])=>editedTiles.has((r.cx+x)+','+(r.cz+z)))){note(r.key,'edited-neighbor');continue;}
    const {minY,maxY}=runtimeSectionBounds(r.section);
    const distance=Math.hypot(Math.max(r.cx*16-focus.x,0,focus.x-(r.cx+1)*16),
      Math.max(minY-focus.feet,0,focus.feet-maxY-1),Math.max(r.cz*16-focus.z,0,focus.z-(r.cz+1)*16));
    if(distance<=48){candidates.push({r,distance});note(r.key,'unattempted',{distance});}
    else note(r.key,'outside-radius',{distance});
  }
  const ordered=orderVeilreachCandidates(candidates,priority),retry=new Map(),meshRepaired=new Set();
  // Evaluate against full exact shell witnesses, but publish only compact
  // collar rows. Separate full witnesses avoid measuring a missing mesh
  // interior as a terrain hole.
  const witnesses=new Map(bundles),originalBundles=new Map(bundles),contributions=new Map(),priorityTiles=new Set(rows.filter(r=>prioritySet.has(r.key)).map(tileKey));
  // Repeated singleton and connected trials use the same immutable witnesses.
  // Retain only their scalar fidelity results for the current preparation.
  const priorFidelity=new WeakMap(),priorCliffs=new WeakMap();
  let reclaimedVertices=0;
  // Exact lossless rectangle compaction on untouched natural fallback rows.
  // Retain protected, masked and edited rows byte-for-byte. Do this only for
  // visible priority requests; default historical bank remains unchanged.
  if(priority.length){
    const eligible=new Set(candidates.map(c=>c.r.key));
    for(const [key,original] of originalBundles){
      if(priorityTiles.has(key)||original.some(r=>!eligible.has(r.key)))continue;
      const compact=original.map(r=>veilreachCompactRow(r)),saved=vertices(original)-vertices(compact);
      if(saved>0){bundles.set(key,compact);witnesses.set(key,compact);originalBundles.set(key,compact);count-=saved;reclaimedVertices+=saved;}
      yield;
    }
  }
  // Upward views are dominated by the visible underside, not arbitrary
  // nearby owners behind the camera. Reach connected visible repairs
  // sooner, while allowing a bounded reserve of ordinary candidates to
  // release atlas capacity. All unattempted owners retain their baseline.
  const underside=focus.underside===true&&priority.length>0;
  // R49's exact 112/112 pair missed the original cap by 288 vertices.
  // Hold additional optional singleton expansion, not baseline geometry.
  const connectedReserve=underside?768:384;
  let ordinaryAttempts=0,visibleAttempts=0;
  for(let i=0;i<ordered.length;i++){
    const candidate=ordered[i],{r}=candidate;
    if(stats.attempts>=64||selected.length>=maxVolumes)break;
    if(!prioritySet.has(r.key)){
      if(underside&&ordinaryAttempts>=4)continue;
      ordinaryAttempts++;
    }else{
      if(underside&&visibleAttempts>=8)continue;
      visibleAttempts++;
    }
    // Refused candidates must also yield during flight preparation.
    yield;
    stats.attempts++;
    if(prioritySet.has(r.key))note(r.key,'attempted',{attempts:outcomes.get(r.key).attempts+1});
    const key=tileKey(r),before=witnesses.get(key),old=before.find(q=>q.key===r.key);
    const volume=yield* prepareVeilreachVolume(terrain,r.cx,r.cz,r.section,true);
    if(!volume&&!(allowMeshOnly&&prioritySet.has(r.key))){stats.refused++;note(r.key,'no-volume');continue;}
    let shell=old.nativeSectionShell?old:yield* veilreachSectionShell(terrain,r.cx,r.cz,before,r.section,36864);
    // Refused priority owners are handled as one connected transaction below.
    if(!shell){stats.refused++;note(r.key,'shell-refused');continue;}
    const next=before.map(q=>q.key===r.key?shell:q);
    if(!priorCliffs.has(old)){yield;priorCliffs.set(old,veilreachCliffFidelity(terrain,old));}
    const a=priorCliffs.get(old);yield;const b=veilreachCliffFidelity(terrain,shell);yield;
    const unsafe=yield* safeTile(terrain,before,next,priorFidelity);
    if(unsafe||b.missing>a.missing||b.phantom>a.phantom||b.duplicate>a.duplicate){stats.refused++;note(r.key,unsafe??'cliff-fidelity');continue;}
    const split=volume?yield* prepareSplitShell(shell,volume):null;
    const current=bundles.get(key),prior=current.find(q=>q.key===r.key);
    if(!split){
      // A direct singleton shell has already passed exact tile and cliff
      // guards. Keep the entire certified mesh when volume partitioning
      // refuses, but only for a strictly better visible source repair.
      const n=count-prior.values.length/9+shell.values.length/9;
      const total=n+36*selected.length,used=veilreachAtlasStorageBytes(n)+payload;
      const reserveOk=!underside||total<=Math.max(count+36*selected.length,VEILREACH_VOLUME_TRIANGLE_VERTICES-connectedReserve);
      if(allowMeshOnly&&prioritySet.has(r.key)&&a.error>b.error&&reserveOk&&total<=VEILREACH_VOLUME_TRIANGLE_VERTICES&&used<=VEILREACH_VOLUME_ATLAS_BYTES){
        bundles.set(key,current.map(q=>q.key===r.key?{...shell,nativeRepair:true}:q));witnesses.set(key,next);
        count=n;stats.meshOnlyAccepted++;stats.cliffGain+=a.error-b.error;meshRepaired.add(r.key);
        note(r.key,'direct-mesh-admitted',{cliffGain:a.error-b.error,volumeRefusal:volume?'partition-refused':'no-volume'});
        yield;continue;
      }
      stats.refused++;note(r.key,volume?'partition-refused':'no-volume');continue;
    }
    const newCount=count-prior.values.length/9+split.row.values.length/9,newPayload=payload+VEILREACH_HYBRID_OWNER_BYTES;
    const proposedVertices=newCount+36*(selected.length+1),proposedBytes=veilreachAtlasStorageBytes(newCount)+newPayload;
    if(proposedVertices>VEILREACH_VOLUME_TRIANGLE_VERTICES||proposedBytes>VEILREACH_VOLUME_ATLAS_BYTES){
      stats.refused++;note(r.key,'budget',{proposedVertices,proposedBytes});
      // Retry at most once, only after another admission releases enough
      // capacity to satisfy the previously observed budget. No retained shell.
      if(prioritySet.has(r.key)&&outcomes.get(r.key).attempts===1)retry.set(r.key,{candidate,vertexDelta:proposedVertices-(count+36*selected.length),byteDelta:proposedBytes-(veilreachAtlasStorageBytes(count)+payload)});
      continue;
    }
    // Upward single-owner refinements may release capacity, but cannot
    // consume the last 384 available vertices before connected repairs.
    // This preserves the exact fallback and existing hard cap.
    const residentVertices=count+36*selected.length;
    if(underside&&proposedVertices>Math.max(residentVertices,VEILREACH_VOLUME_TRIANGLE_VERTICES-connectedReserve)){
      stats.refused++;stats.connectedReserveRefusals++;
      note(r.key,'connected-reserve',{proposedVertices,proposedBytes});
      continue;
    }
    bundles.set(key,current.map(q=>q.key===r.key?split.row:q));witnesses.set(key,next);
    selected.push(split.volume);count=newCount;payload=newPayload;stats.accepted++;stats.removedFaces+=split.removedFaces;stats.cliffGain+=a.error-b.error;stats.retainedInterior+=split.retainedInterior;stats.retainedRects+=split.rectCount;
    contributions.set(r.key,{removedFaces:split.removedFaces,cliffGain:a.error-b.error,retainedInterior:split.retainedInterior,retainedRects:split.rectCount});
    note(r.key,'admitted',{removedFaces:split.removedFaces,cliffGain:a.error-b.error});
    const eligible=[];for(const k of priority){const pending=retry.get(k);if(pending&&count+36*selected.length+pending.vertexDelta<=VEILREACH_VOLUME_TRIANGLE_VERTICES&&veilreachAtlasStorageBytes(count)+payload+pending.byteDelta<=VEILREACH_VOLUME_ATLAS_BYTES){eligible.push(pending.candidate);retry.delete(k);}}
    if(eligible.length)ordered.splice(i+1,0,...eligible);
    yield;
  }
  // Try the full connected rectangle first, then disjoint vertical pairs,
  // then individual globally closed patches. All stages private. The old
  // complete bank is retained if a transaction fails any strict guard.
  const eligibleKeys=new Set(candidates.map(x=>x.r.key)),groupReports=[];
  const proposed=priority.filter(k=>eligibleKeys.has(k)&&!meshRepaired.has(k)&&!selected.some(v=>v.key===k));
  const byOriginal=new Map(rows.map(r=>[r.key,r]));
  const tileGroups=new Map();for(const k of proposed){const r=byOriginal.get(k),t=tileKey(r);if(!tileGroups.has(t))tileGroups.set(t,[]);tileGroups.get(t).push(k);}
  // Prefer strict same-tile pairs before crossing a historical protected tile edge.
  // If both pairs qualify, no redundant cross-tile construction is needed.
  // For upward views, give connected vertical pairs precedence over
  // singletons; a singleton can consume the exact pair's remaining budget.
  // Rank pairs by the highest existing visible rank, not a hard-coded key.
  const groups=[...tileGroups.values()];
  if(underside)groups.sort((a,b)=>Number(b.length>1)-Number(a.length>1)||priority.indexOf(a[0])-priority.indexOf(b[0]));
  const trials=[...groups,proposed,...proposed.map(k=>[k])].filter((g,i,a)=>g.length&&a.findIndex(x=>x.join('|')===g.join('|'))===i).slice(0,underside?4:9);
  for(const keys of trials){
    if(keys.some(k=>meshRepaired.has(k)||selected.some(v=>v.key===k))||keys.length>maxVolumes)continue;
    const old=keys.map(k=>witnesses.get(tileKey(byOriginal.get(k))).find(r=>r.key===k));
    if(!veilreachConnectedBounds(old))continue;
    const diagnostic={},record={keys,diagnostic};groupReports.push(record);
    const shells=yield* prepareVeilreachConnectedPatch(terrain,old,VEILREACH_VOLUME_TRIANGLE_VERTICES,diagnostic);
    if(!shells){record.reason=diagnostic.reason;continue;}
    const changes=new Map(shells.map(r=>[r.key,r])),tiles=new Map(),splits=[];
    let refusal=null,delta=0,cliffGain=0;
    for(const row of old){const key=tileKey(row);if(!tiles.has(key))tiles.set(key,witnesses.get(key));}
    for(const [key,before] of tiles){
      const next=before.map(r=>changes.get(r.key)??r);
      const unsafe=yield* safeTile(terrain,before,next,priorFidelity);
      if(unsafe){refusal=unsafe;break;}
    }
    if(!refusal)for(const row of old){
      if(!priorCliffs.has(row)){yield;priorCliffs.set(row,veilreachCliffFidelity(terrain,row));}
      const shell=changes.get(row.key),a=priorCliffs.get(row);yield;
      const b=veilreachCliffFidelity(terrain,shell);yield;
      if(b.missing>a.missing||b.phantom>a.phantom||b.duplicate>a.duplicate){refusal='cliff-fidelity';break;}
      const volume=yield* prepareVeilreachVolume(terrain,row.cx,row.cz,row.section,true);
      // Exact same-material rectangles can be compacted before partition;
      // preserve every unit face and style, including multiplicity.
      const compact=underside?veilreachCompactRow(shell):shell;
      let split=volume?yield* prepareSplitShell(shell,volume):null;
      // Compaction can cross a delegation boundary. Compare the alternative
      // only when geometry was genuinely reduced and never discard a valid
      // original partition in favor of a larger or invalid one.
      if(volume&&compact!==shell){
        const alternative=yield* prepareSplitShell(compact,volume);
        if(alternative&&(!split||alternative.row.values.length<split.row.values.length))split=alternative;
      }
      if(!split){
        if(!allowMeshOnly){refusal=volume?'partition-refused':'no-volume';break;}
        // The connected shell already passed the exact global seam and
        // tile/cliff guards. Keep it intact rather than delegating an
        // unproven face partition. Mark for commit-time owner guarding.
        split={row:{...compact,nativeRepair:true},volume:null,removedFaces:0,retainedInterior:0,rectCount:0};
      }
      delta+=split.row.values.length/9-row.values.length/9;cliffGain+=a.error-b.error;splits.push(split);
    }
    if(refusal){record.reason=refusal;continue;}
    const volumeAdds=splits.filter(s=>s.volume).length,meshAdds=splits.length-volumeAdds;
    if(meshAdds&&cliffGain<=0){record.reason='mesh-no-cliff-gain';continue;}
    // Reserve capacity for the exact visible repair rather than allow
    // unrelated refinements to exhaust the hard limit. Group rollback is
    // independent of all priority tiles and restores certified fallbacks.
    const restoreTiles=[];
    for(const [key,original] of originalBundles){
      if(priorityTiles.has(key))continue;
      const current=bundles.get(key),volumes=selected.filter(v=>tileKey(v)===key);
      if(!volumes.length)continue;
      const distance=Math.min(...candidates.filter(c=>tileKey(c.r)===key).map(c=>c.distance));
      restoreTiles.push({key,eligible:volumes.every(v=>contributions.has(v.key)),volumes:volumes.length,meshDelta:vertices(current)-vertices(original),distance});
    }
    const plan=planVeilreachPriorityCapacity({meshVertices:count,volumeCount:selected.length,addedVertices:delta,addedVolumes:volumeAdds,maxVolumes,tiles:restoreTiles});
    if(!plan){record.reason='budget';record.proposedVertices=count+delta+36*(selected.length+volumeAdds);record.restoreCandidates=restoreTiles.filter(t=>t.meshDelta+36*t.volumes>=0).length;continue;}
    const restored=[];
    for(const key of plan.restore){
      const original=originalBundles.get(key),current=bundles.get(key);
      count+=vertices(original)-vertices(current);
      bundles.set(key,original);witnesses.set(key,original);
      for(let i=selected.length-1;i>=0;i--)if(tileKey(selected[i])===key){
        const v=selected[i],c=contributions.get(v.key);
        if(!c)throw Error('uncertified capacity restore');
        for(const metric of ['removedFaces','cliffGain','retainedInterior','retainedRects'])stats[metric]-=c[metric];
        stats.accepted--;payload-=VEILREACH_HYBRID_OWNER_BYTES;contributions.delete(v.key);selected.splice(i,1);restored.push(v.key);
      }
    }
    record.restored=restored;record.reclaimedVertices=reclaimedVertices;
    const nextCount=count+delta,nextPayload=payload+volumeAdds*VEILREACH_HYBRID_OWNER_BYTES;
    if(nextCount!==plan.meshVertices||selected.length+volumeAdds!==plan.volumeCount||nextCount+36*plan.volumeCount>VEILREACH_VOLUME_TRIANGLE_VERTICES||veilreachAtlasStorageBytes(nextCount)+nextPayload>VEILREACH_VOLUME_ATLAS_BYTES)throw Error('capacity plan mismatch');
    for(const split of splits){
      const key=tileKey(split.row),k=split.row.key;
      bundles.set(key,bundles.get(key).map(r=>r.key===k?split.row:r));
      witnesses.set(key,witnesses.get(key).map(r=>r.key===k?changes.get(k):r));
      if(split.volume){selected.push(split.volume);stats.accepted++;stats.removedFaces+=split.removedFaces;stats.retainedInterior+=split.retainedInterior;stats.retainedRects+=split.rectCount;}
      else {stats.meshOnlyAccepted++;meshRepaired.add(k);}
      note(k,split.volume?'connected-admitted':'connected-mesh-admitted',{removedFaces:split.removedFaces,group:keys});
    }
    stats.cliffGain+=cliffGain;count=nextCount;payload=nextPayload;record.reason='admitted';record.cliffGain=cliffGain;record.meshOnly=meshAdds;yield;
  }
  // A qualified full shell is also a valid representation of every
  // delegated face. Spend only genuine remaining atlas capacity to avoid
  // expensive ray marching for the most visible owners. No reconstructed
  // quads, no extra texture allocation and no change to source witnesses.
  if(allowMeshOnly&&priority.length){
    const candidates=selected.filter(v=>prioritySet.has(v.key)).sort((a,b)=>priority.indexOf(a.key)-priority.indexOf(b.key));
    for(const v of candidates){
      if(stats.meshPromoted>=8)break;
      const key=tileKey(v),current=bundles.get(key),row=current.find(r=>r.key===v.key),shell=witnesses.get(key).find(r=>r.key===v.key);
      if(!row||!shell||!row.nativeVolume||shell.nativeVolume)throw Error('invalid mesh promotion witness');
      const delta=shell.values.length/9-row.values.length/9;
      if(delta<0)continue;
      const nextCount=count+delta,nextPayload=payload-VEILREACH_HYBRID_OWNER_BYTES,n=selected.length-1;
      if(nextCount+36*n>VEILREACH_VOLUME_TRIANGLE_VERTICES||veilreachAtlasStorageBytes(nextCount)+nextPayload>VEILREACH_VOLUME_ATLAS_BYTES)continue;
      // Keep one dense native owner in a mixed bank where available.
      // A repair-only bank remains valid independently.
      if(n===0)break;
      bundles.set(key,current.map(r=>r.key===v.key?{...shell,nativeRepair:true}:r));
      selected.splice(selected.indexOf(v),1);count=nextCount;payload=nextPayload;
      stats.meshPromoted++;stats.meshPromotionVertices+=delta;
      note(v.key,outcomes.get(v.key).reason,{meshPromoted:true,meshPromotionVertices:delta});
      yield;
    }
  }
  if(priority.length)for(const k of priority)note(k,outcomes.get(k).reason,{connectedTrials:groupReports.filter(r=>r.keys.includes(k))});
  if(priority.length)stats.reclaimedVertices=reclaimedVertices;
  stats.underside=underside;stats.ordinaryAttempts=ordinaryAttempts;stats.visibleAttempts=visibleAttempts;
  const byKey=new Map([...bundles.values()].flat().map(r=>[r.key,r]));
  const witnessByKey=retainWitnesses?new Map([...witnesses.values()].flat().map(r=>[r.key,r])):null;
  return {rows:rows.map(r=>byKey.get(r.key)),...(witnessByKey?{witnesses:rows.map(r=>witnessByKey.get(r.key))}:{}),volumes:selected,
    bytes:veilreachAtlasStorageBytes(count)+payload,triangleVertices:count+selected.length*36,stats,...(priority.length?{priorityOutcomes:priority.map(k=>({...outcomes.get(k)}))}:{})};
}
