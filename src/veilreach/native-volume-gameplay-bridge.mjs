// Host adapter for the existing distance renderer's future owner-authorized
// mount. The caller supplies real world, chunks, immutable contour rows,
// edit revision and draw state; this module never changes physical data.
// No extra atlas: it owns the single supplied host, not a second renderer.
import {createVeilreachVolumeHost,veilreachHostPhysicalOwners} from './native-volume-host.mjs';
import {createVeilreachViewPriority} from './native-volume-view-priority.mjs';
export function createVeilreachGameplayBridge(gl,{readRevision,readPhysical,makeHost=()=>createVeilreachVolumeHost(gl)}={}){
  if(typeof readRevision!=='function'||typeof readPhysical!=='function')throw Error('missing live authority');
  const host=makeHost();let source=null,index=null,closed=false,viewCache=null;
  let viewHits=0,viewMisses=0,sourceCensus=null;
  // Exact same immutable rows, camera and mask only. Store one bounded
  // camera sample, not a second terrain representation.
  const sameView=(eye,rays,mask)=>{
    if(!viewCache||viewCache.coords.length!==3+3*rays.length||viewCache.mask.size!==mask.size)return false;
    for(const key of mask)if(!viewCache.mask.has(key))return false;
    for(let i=0;i<3;i++)if(viewCache.coords[i]!==eye[i])return false;
    for(let i=0;i<rays.length;i++)for(let j=0;j<3;j++)if(viewCache.coords[3+i*3+j]!==rays[i][j])return false;
    return true;
  };
  function priorities(eye,rays,mask,policy){
    const sourceAware=typeof policy?.terrain?.rock==='function';
    if(!sourceAware&&sameView(eye,rays,mask)){viewHits++;return viewCache.priority.slice();}
    viewMisses++;
    const census=sourceAware?index.selectSource(eye,rays,mask,policy):index.select(eye,rays,mask);
    sourceCensus=sourceAware?{samples:census.samples,missing:census.missing,sourceChecks:census.sourceChecks,wrongFaces:census.wrongFaces,excluded:census.excluded,owners:census.owners.slice(0,16)}:null;
    const result=census.priorityOwners;
    viewCache=null;
    if(!sourceAware&&mask.size<=256){
      const coords=new Float64Array(3+3*rays.length);coords.set(eye);
      for(let i=0;i<rays.length;i++)coords.set(rays[i],3+i*3);
      viewCache={coords,mask:new Set(mask),priority:result.slice()};
    }
    return result;
  }
  function offer({sourceIdentity,terrain,rows,focus,revision,eye,rays,protectedOwners=new Set(),editedTiles=new Set()}){
    if(closed)return {accepted:false,reason:'disposed'};
    if(readRevision()!==revision)return {accepted:false,reason:'stale'};
    if(!Array.isArray(rows)||!Array.isArray(eye)||eye.length!==3||!eye.every(Number.isFinite))throw Error('invalid view');
    if(!Array.isArray(rays)||rays.length>192||rays.some(r=>!Array.isArray(r)||r.length!==3||!r.every(Number.isFinite)))throw Error('invalid rays');
    if(!source||source.rows!==rows||source.identity!==sourceIdentity||source.revision!==revision){
      const next=createVeilreachViewPriority(rows);index=next;source={rows,identity:sourceIdentity,revision};viewCache=null;
    }
    const {world,chunks}=readPhysical(),masked=veilreachHostPhysicalOwners(world,chunks);
    const priorityOwners=priorities(eye,rays,masked,{terrain,focus,protectedOwners,editedTiles});
    const result=host.offer({sourceIdentity,terrain,rows,focus,revision,readRevision,readPhysical,protectedOwners,editedTiles,priorityOwners});
    return {...result,priorityOwners:priorityOwners.slice()};
  }
  return Object.freeze({offer,prepare:budget=>host.prepare(budget),advanceBackground:budget=>host.advanceBackground(budget),draw:args=>host.draw(args),finishFrame:()=>host.finishFrame(),
    hasVisual:key=>host.hasVisual(key),pendingVisuals:()=>host.pendingVisuals(),
    stats:()=>({...host.stats(),viewBytes:index?.bytes??0,viewCacheBytes:viewCache?.coords.byteLength??0,viewHits,viewMisses,sourceCensus}),
    invalidate(lost=false){index=source=viewCache=sourceCensus=null;host.invalidate(lost);},
    dispose(){if(closed)return;closed=true;index=source=viewCache=sourceCensus=null;host.dispose();}});
}
