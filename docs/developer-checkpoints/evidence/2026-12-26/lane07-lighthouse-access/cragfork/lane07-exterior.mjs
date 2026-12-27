import assert from 'node:assert/strict';
import {collides,raycast} from '../../src/voxel.mjs';
import {waterImmersion} from '../../src/physics.mjs';
import {inspectSavedVillageStage} from '../../tools/civilization/village-plot-replay.mjs';
import {predictStockView} from './civ-prestige-visual-views.mjs';

function checkSeat(world, point){
  const [x,y,z]=point;
  return !collides(world,x+.5,y,z+.5)&&collides(world,x+.5,y-.002,z+.5)&&!waterImmersion(world,{x:x+.5,feet:y,z:z+.5});
}
function visibleSamples(world,[x,y,z],[tx,ty,tz],cells){
  let clear=0;
  const eye=[x+.5,y+1.55,z+.5],ax=Math.abs(tx-x)>Math.abs(tz-z);
  for(const side of [0,-2,2]) for(const rise of [0,-2,2]){
    const goal=[tx+(ax?0:side),ty+rise,tz+(ax?side:0)],dir=goal.map((v,i)=>v+.5-eye[i]),reach=Math.hypot(...dir);
    const solid=raycast(world,eye,dir,reach+1,{includeNaturalPack2Water:true});
    const fixture=world.pack5Layer?.raycast(eye,dir,solid?.distance??reach+1);
    const hit=fixture?.cell??solid?.hit;
    const ok=hit&&cells.has(hit.join())&&(!side&&!rise?hit.join()===goal.join():true);
    if(!ok&&!side&&!rise)return 0;
    if(ok)clear++;
  }
  return clear;
}

const views = {
  cragfork: [[39, -1, -6], [12, 11, 6]],
  dunespire: [[42, 0, -8], [10, 12, 6]],
  frostwake: [[3, 1, -6], [17, 9, 16]],
  glimmerfern: [[22, 1, 44], [10, 11, 16]],
  wispcrest: [[29, -1, 27], [17, 7, 17]],
};

// Single-exterior preflight for the exact tested village saves. Never constitutes draw evidence.
// The installed renderer still has to pass its own stock visual frame witness.
export async function lighthouseExterior(paving,plot,key,source){
  assert(plot.turns===0 && source.id===plot.canonicalId && views[key]);
  const absolute=p=>p.map((v,i)=>v+plot.origin[i]);
  const [point,target]=views[key].map(absolute);
  const rows=source.placements.map(({at,role})=>({at:absolute(at),role}));
  const cells=new Set(rows.map(r=>r.at.join()));
  assert(cells.has(target.join()));
  assert(!rows.some(({at})=>at[0]===point[0]&&at[2]===point[2]));
  for (const {at} of rows) for (const i of [0,2]) {
    assert(Math.abs(Math.floor(at[i]/16)-Math.floor(point[i]/16))<=2);
  }
  return inspectSavedVillageStage(paving,world=>{
    assert(checkSeat(world,point),'Exterior camera needs clear and dry standing room');
    assert(world.get(...target),'Source facade is not mounted');
    const clear=visibleSamples(world,point,target,cells);
    assert(clear>=7,'Obstructed exterior');
    const predicted=predictStockView(world,rows,{seat:point,target:target.map(n=>n+.5),aspect:800/420});
    assert(predicted.visible.length>0 && !predicted.ineligible.length,'Source outside stock selection');
    return {point,target,clear};
  },{allowCompactPack1:true});
}
