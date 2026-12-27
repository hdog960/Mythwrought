import { inspectCombinedVillagePlacement } from './service-placement.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';

const identity = Object.freeze({
  site: 'civ:surface-v1:167826651:1:-3', seed: 167826651, generator: 'mythwrought-world-ascension-v120',
});
// These are the two stock receipt digests and the complete Pack 5 image
// from the same Fablegrove lot. A changed or incomplete world keeps the
// default queue. This ordering function never changes visibility budgets.
const placed = '2c4781eec664bf9da3fef0499f57347c079550ffeaa609c72db143dba8e0ac6e';
const paved = '10fa774077eb3375505c9fb22c3ee03b2e220f29de19ec1f6dc17f912dfdfee5';
const owner = 'ecbd6fbc6d07f079e484c9d6ad6c6773f19d97f4d210a655f797349edeaae68f';
const key = r => [r.symbolicId, r.rotation, r.variant].join('/');

export async function readBankArcadePriority(world, layer, indexedDB, current) {
  if (world.seed !== identity.seed || world.base?.generationProfile?.generator !== identity.generator ||
      !current() || layer.count() !== 3160) return null;
  const status = await inspectCombinedVillagePlacement({
    indexedDB, identity, includePaving: true, isCurrent: s => current() && s.site === identity.site &&
      s.seed === identity.seed && s.generator === identity.generator,
  });
  if (!status.ok || status.placementSha256 !== placed || status.pavedStageSha256 !== paved ||
      status.revision !== 2 || !current()) return null;
  const rows = layer.list();
  const data = rows.map(r => [...r.anchor, r.symbolicId, r.rotation, r.variant])
    .sort((a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2]);
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
  if (Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('') !== owner ||
      !current()) return null;
  const expected = new Map(rows.map(r => [r.anchor.join(','), key(r)]));
  const anchors = rows.filter(r => r.symbolicId === 'pack5:079').map(r => r.anchor);
  const revision = createMobSourceRevision(world);
  let checked, intact = false, position, walls;
  return (record, eye) => {
    if (!current()) return false;
    const next = revision();
    if (checked !== next) {
      intact = layer.count() === rows.length &&
        layer.list().every(r => expected.get(r.anchor.join(',')) === key(r));
      checked = next;
    }
    if (!intact) return false;
    if (record.symbolicId !== 'pack5:079') return true;
    const cell = eye.map(Math.floor).join(',');
    if (cell !== position) {
      walls = selectWalls(anchors, eye);
      position = cell;
    }
    return walls.has(record.anchor.join(','));
  };
}

// Visibility priority for immutable full-cell opaque wall anchors, within the
// existing Pack 5 draw sphere. No meshes, collision or saved records change.
export function selectWalls(anchors,eye) {
  const selected=new Set(),n=anchors.length;
  if(!n)return selected;
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let i=0;i<n;i++){
    const a=anchors[i],x=a[0],y=a[1],z=a[2];
    if(x<x0)x0=x;if(y<y0)y0=y;if(z<z0)z0=z;
    if(x>x1)x1=x;if(y>y1)y1=y;if(z>z1)z1=z;
  }
  const w=x1-x0+3,h=y1-y0+3,d=z1-z0+3,plane=w*h;
  if(!Number.isSafeInteger(plane*d)||plane*d>1048576)return selected;
  x0--;y0--;z0--;
  const full=new Uint8Array(plane*d),ex=eye[0]-x0,ey=eye[1]-y0,ez=eye[2]-z0;
  for(let i=0;i<n;i++){
    const a=anchors[i];full[a[0]-x0+(a[1]-y0)*w+(a[2]-z0)*plane]=1;
  }
  // Walk from the outside of a candidate face towards the camera. Stop at
  // the first opaque wall or upon leaving the convex padded building bounds.
  function exposed(x,y,z){
    let u=x|0,v=y|0,t=z|0;
    const dx=ex-x,dy=ey-y,dz=ez-z;
    const sx=dx<0?-1:1,sy=dy<0?-1:1,sz=dz<0?-1:1;
    const ax=1/Math.abs(dx),ay=1/Math.abs(dy),az=1/Math.abs(dz);
    let tx=(sx<0?x-u:u+1-x)*ax,ty=(sy<0?y-v:v+1-y)*ay,tz=(sz<0?z-t:t+1-z)*az;
    while(u>0&&u<w-1&&v>0&&v<h-1&&t>0&&t<d-1){
      if(full[u+v*w+t*plane])return false;
      if(tx<=ty&&tx<=tz){if(tx>=1)return true;u+=sx;tx+=ax;}
      else if(ty<=tz){if(ty>=1)return true;v+=sy;ty+=ay;}
      else {if(tz>=1)return true;t+=sz;tz+=az;}
    }
    return true;
  }
  // Thin projected slivers matter at returns, recesses and the inner court.
  function face(x,y,z,axis){
    if(exposed(x,y,z))return 2;
    const a=axis===0?0:.485,b=axis===1?0:.485,c=axis===2?0:.485;
    return exposed(x-a,y-b,z-c)||exposed(x+a,y+b,z+c)||
      exposed(x-a,y+(axis===0?-b:b),z+c)||exposed(x+a,y+(axis===0?b:-b),z-c)?1:0;
  }
  const visible=[];
  for(let i=0;i<n;i++){
    const a=anchors[i],x=a[0]-x0,y=a[1]-y0,z=a[2]-z0,j=x+y*w+z*plane;
    const dx=ex-x-.5,dy=ey-y-.5,dz=ez-z-.5,dist=dx*dx+dy*dy+dz*dz;
    if(dist>48*48)continue;
    let priority=0;
    const sx=dx<0?-1:1,sy=dy<0?-1:1,sz=dz<0?-1:1;
    if(Math.abs(dx)>.5&&!full[j+sx])priority=face(x+.5+.50001*sx,y+.5,z+.5,0);
    if(priority<2&&Math.abs(dz)>.5&&!full[j+sz*plane])priority=Math.max(priority,face(x+.5,y+.5,z+.5+.50001*sz,2));
    if(priority<2&&Math.abs(dy)>.5&&!full[j+sy*w])priority=Math.max(priority,face(x+.5,y+.5+.50001*sy,z+.5,1));
    if(priority)visible.push({i,score:priority/(16+dist)});
  }
  if(visible.length>920)visible.sort((a,b)=>b.score-a.score||a.i-b.i);
  for(let i=0;i<visible.length&&i<920;i++)selected.add(anchors[visible[i].i].join(','));
  return selected;
}
