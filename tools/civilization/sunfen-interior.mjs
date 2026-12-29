// Interior observer only. Exterior/source gates remain separate and mandatory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {veilreachProductionVP} from '../../src/veilreach/native-volume-appearance.mjs';
import {veilreachSideFrustum,veilreachOutsideSideFrustum} from '../../src/veilreach/native-volume-frustum.mjs';
const eq=assert.deepEqual;
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');

export function sunfenInterior(rows,bp,plot,camera){
  const arrival=bp.rooms.find(x=>x.id==='arrival');
  eq(arrival,{id:'arrival',min:[23,1,2],max:[37,5,15]});
  eq([rows.length,plot.turns],[10739,0]);eq(digest(bp),plot.sourceVersion);
  const planes=veilreachSideFrustum(veilreachProductionVP({...camera,eye:[0,0,0]}));
  const world=veilreachSideFrustum(veilreachProductionVP(camera));
  // Include the entire arrival chamber, one-cell envelope and all heights. Additionally
  // test every source cell against the actual projection, even behind an opaque wall.
  // Union eye-relative stock planes and the absolute shader VP with 1/8-block padding.
  const room=[],projected=[],included=[];
  for(const r of rows){
    const at=r.at,local=at.map((v,i)=>v-plot.origin[i]),rel=at.map((v,i)=>v-camera.eye[i]);
    const inside=[0,2].every(i=>local[i]>=arrival.min[i]-1&&local[i]<=arrival.max[i]+1);
    const inView=!veilreachOutsideSideFrustum(planes,[...rel,...rel.map(n=>n+1)]) ||
      world.every(({p})=>p[3]+at.reduce((s,x,i)=>s+p[i]*(x+(p[i]>=0?1.125:-.125)),0)>=0);
    if(inside)room.push(r);
    if(inView)projected.push(r);
    if(inside||inView)included.push(r);
  }
  eq(room.length,1079);
  const owners=sourceOwnerKeys(included);
  const wall=included.filter(r=>['wall','partition','support','window'].includes(r.role));
  return {rows:included,summary:{source:digest(rows),roomCells:room.length,projected:projected.length,
    cells:included.length,wallCells:wall.length,wallOwners:sourceOwnerKeys(wall),owners,rows:digest(included)}};
}
export function witness(domain,frame,target,priorFrame){
  const h=visualFrameHandoff(domain.rows,frame,{target,priorFrame});
  const absent=domain.summary.owners.filter(k=>!frame.wanted.includes(k)||!frame.resident.includes(k)||
    frame.pending.includes(k)||!frame.drawn.includes(k));
  return {...h,absent,strict:h.ready&&!absent.length&&!frame.transparentDrawFaults?.length};
}
