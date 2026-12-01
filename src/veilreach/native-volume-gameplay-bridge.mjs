// Host adapter for the existing distance renderer's future owner-authorized
// mount. The caller supplies real world, chunks, immutable contour rows,
// edit revision and draw state; this module never changes physical data.
// No extra atlas: it owns the single supplied host, not a second renderer.
import {createVeilreachVolumeHost,veilreachHostPhysicalOwners} from './native-volume-host.mjs';
import {createVeilreachViewPriority} from './native-volume-view-priority.mjs';
export function createVeilreachGameplayBridge(gl,{readRevision,readPhysical,makeHost=()=>createVeilreachVolumeHost(gl)}={}){
  if(typeof readRevision!=='function'||typeof readPhysical!=='function')throw Error('missing live authority');
  const host=makeHost();let source=null,index=null,closed=false;
  function offer({sourceIdentity,terrain,rows,focus,revision,eye,rays,protectedOwners=new Set(),editedTiles=new Set()}){
    if(closed)return {accepted:false,reason:'disposed'};
    if(readRevision()!==revision)return {accepted:false,reason:'stale'};
    if(!Array.isArray(rows)||!Array.isArray(eye)||eye.length!==3||!eye.every(Number.isFinite))throw Error('invalid view');
    if(!Array.isArray(rays)||rays.some(r=>!Array.isArray(r)||r.length!==3||!r.every(Number.isFinite)))throw Error('invalid rays');
    if(!source||source.rows!==rows||source.identity!==sourceIdentity||source.revision!==revision){
      const next=createVeilreachViewPriority(rows);index=next;source={rows,identity:sourceIdentity,revision};
    }
    const {world,chunks}=readPhysical(),masked=veilreachHostPhysicalOwners(world,chunks);
    const selection=index.select(eye,rays,masked);
    const result=host.offer({sourceIdentity,terrain,rows,focus,revision,readRevision,readPhysical,protectedOwners,editedTiles,priorityOwners:selection.priorityOwners});
    return {...result,priorityOwners:selection.priorityOwners};
  }
  return Object.freeze({offer,prepare:budget=>host.prepare(budget),draw:args=>host.draw(args),finishFrame:()=>host.finishFrame(),
    hasVisual:key=>host.hasVisual(key),pendingVisuals:()=>host.pendingVisuals(),
    stats:()=>({...host.stats(),viewBytes:index?.bytes??0}),
    invalidate(lost=false){index=source=null;host.invalidate(lost);},
    dispose(){if(closed)return;closed=true;index=source=null;host.dispose();}});
}
