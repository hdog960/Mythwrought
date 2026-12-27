// Owner-local close-range baseline successor. No shared runtime mount.
// Reanchor the existing canonical contour builder, not a new terrain source.
// The caller owns the existing world/source revision and live physical keys.
import {prepareAtlas,veilreachAtlasStorageBytes} from './distance.mjs';
import {VEILREACH_VOLUME_ATLAS_BYTES,VEILREACH_VOLUME_TRIANGLE_VERTICES} from './native-volume.mjs';

export function veilreachCloseAnchor(focus){
  if(![focus?.x,focus?.z,focus?.feet].every(Number.isFinite))throw Error('invalid close focus');
  const snap=n=>Math.floor(n/16)*16+8;
  return {x:snap(focus.x),z:snap(focus.z),feet:snap(focus.feet)};
}

export function* prepareVeilreachCloseBaseline({terrain,world,focus,revision,readRevision,readMasked,selectPriority,reserveConnected=()=>false,makeAtlas=prepareAtlas}){
  if(!terrain||revision==null||typeof readRevision!=='function'||typeof readMasked!=='function')throw Error('invalid close baseline authority');
  const anchor=veilreachCloseAnchor(focus),wanted={...focus};
  if(readRevision()!==revision)return {accepted:false,reason:'stale'};
  const stats={},iterator=makeAtlas(terrain,anchor.x,anchor.z,world,anchor.feet,stats,()=>({...wanted,masked:new Set(readMasked()),selectPriority,reserveConnected:reserveConnected()===true}));
  let done=false;
  try{
    for(;;){
      if(readRevision()!==revision)return {accepted:false,reason:'stale'};
      const r=iterator.next();
      if(r.done){
        done=true;
        if(readRevision()!==revision)return {accepted:false,reason:'stale'};
        const rows=r.value;
        if(!Array.isArray(rows))return {accepted:false,reason:'invalid-rows'};
        const keys=new Set();let vertices=0;
        for(const row of rows){
          if(!row?.key||keys.has(row.key)||row.nativeVolume||!row.values||row.values.length%54)return {accepted:false,reason:'invalid-rows'};
          keys.add(row.key);vertices+=row.values.length/9;
        }
        if(vertices>VEILREACH_VOLUME_TRIANGLE_VERTICES||veilreachAtlasStorageBytes(vertices)>VEILREACH_VOLUME_ATLAS_BYTES)return {accepted:false,reason:'budget'};
        return {accepted:true,rows,anchor,focus:wanted,revision,vertices,owners:keys.size,stats};
      }
      // Partial builder rows are private and must never be published.
      yield;
    }
  }finally{if(!done)iterator.return();}
}

// Diagnostic-only exact axis-aligned source-quad intersection. Never use
// proxy hits for physical collision, edits or saves. Front faces only.
export function veilreachProxyRayOwner(rows,eye,dir,masked=new Set(),far=128){
  let hit=null,best=far;
  for(const row of rows){
    if(masked.has(row.key))continue;
    const v=row.values;
    for(let i=0;i<v.length;i+=54){
      const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
      const a=q.map((x,j)=>x-p[j]),b=r.map((x,j)=>x-p[j]);
      const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const axis=n.findIndex(x=>x!==0);if(axis<0||n.some((x,j)=>j!==axis&&x!==0)||n[axis]*dir[axis]>=0)continue;
      const t=(p[axis]-eye[axis])/dir[axis];if(!(t>0&&t<best))continue;
      const uv=[0,1,2].filter(j=>j!==axis),point=eye.map((x,j)=>x+dir[j]*t);
      if(uv.some(j=>point[j]<Math.min(p[j],q[j],r[j])||point[j]>=Math.max(p[j],q[j],r[j])))continue;
      best=t;hit={key:row.key,t,axis,area:Math.abs(n[axis]),nativeSectionShell:!!row.nativeSectionShell};
    }
  }
  return hit;
}
