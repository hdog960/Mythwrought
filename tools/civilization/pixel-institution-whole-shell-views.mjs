// Read-only Lane 15 institution cameras. A plan is never an observation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {collides} from '../../src/voxel.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {exteriorCandidates,rankExteriorCameras} from './prestige-exterior-cameras.mjs';
import {MAX_VIEWS,sourceOwnerKeys,predictStockView,stockCamera}
  from '../../tests/helpers/civ-prestige-visual-views.mjs';

import {fullSourceComposition,projectSourceEnvelopeBounds,fullSourceEnvelope} from './source-composition-screen.mjs';
import {screenSourceSight,balancedShellSight} from './material-balanced-shell-plan.mjs';
import {validateShopWarmExteriorSeats} from './shop-warm-exterior-plan.mjs';
import {nextExterior} from './large-palace-views.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=assert.deepEqual;
const center=([x,y,z])=>[x+.5,y+.5,z+.5];
const ground=(world,[x,y,z])=>!collides(world,x+.5,y+.01,z+.5)&&collides(world,x+.5,y-.04,z+.5);

export async function planInstitute({source,plot,paving,aspect}){
  assert(['arcane-academy','magical-research-institute'].includes(source.type)&&
    source.size==='small'&&source.id.split(':')[1]===source.type&&
    source.schema==='mythwrought.building-pool.roadmap-4b.v1'&&plot.turns===0&&
    plot.canonicalId===source.id&&sha(JSON.stringify(source))===plot.sourceVersion);
  assert(Number.isFinite(aspect)&&aspect>0);
  same(openVillagePlacementStage(paving,villagePlacementStageScope(paving)).stage.plots,[plot]);
  const at=p=>p.map((n,i)=>n+plot.origin[i]);
  const rows=source.cells.map(c=>({at:at(c.at),role:c.role}));
  const [x,y,z]=at(source.openings.find(o=>o.kind==='entrance').at);
  const interior={label:'interior',seat:[x,y,z+1],target:center(at(source.features[0].at))};
  const cold={label:'cold-hall',seat:at(source.spaces[0].access),target:center(at(source.features[0].at))};
  const owners=sourceOwnerKeys(rows);
  return inspectSavedVillageStage(paving,world=>{
    assert(ground(world,interior.seat)&&ground(world,cold.seat),'Ungrounded gate or receiving hall');
    const exterior=balancedInstituteExteriors(world,rows,aspect);
    const plan={aspect,owners,exterior,interior,cold,compositionPolicy:"whole-shell-margin-v1"};
    const selected=[],covered=new Set();
    for(let n=0;n<MAX_VIEWS-2;n++){
      const next=nextExterior(plan,selected,covered);
      if(!next)break;
      selected.push(next.label);
      next.countable.forEach(k=>covered.add(k));
    }
    assert(selected.length>=2,'No complementary grounded facade and roof views among '+JSON.stringify(exterior.map(v=>v.label)));
    validateShopWarmExteriorSeats(world,{plan:{views:exterior,aspect},rows});
    const inside=predictStockView(world,rows,{...interior,aspect});
    const missing=owners.filter(k=>!covered.has(k)&&(!inside.visible.includes(k)||inside.ineligible.includes(k)));
    assert(!missing.length,'Unreachable warm owner set '+JSON.stringify(missing));
    return {...plan,forecast:selected};
  },{allowCompactPack1:true,includePack3:Object.hasOwn(openVillagePlacementStage(paving,villagePlacementStageScope(paving)).stage.staged,"pack3")});
}

// Preserve the institution roof and facade rays, then apply the shared #591
// source-sight test to every selectable warm exterior. No predicted draw credit.
export function balancedInstituteExteriors(world,rows,aspect){
  // Add bounded source-relative seats in the gaps between the stock cardinal samples.
  // These are test observations only, and the stock ranker must accept every seat.
  const views=exteriorCandidates(world,rows), seen=new Set(views.map(v=>v.seat.join()));
  const lo=[0,1,2].map(i=>Math.min(...rows.map(r=>r.at[i])));
  const hi=[0,1,2].map(i=>Math.max(...rows.map(r=>r.at[i]))+1);
  const target=lo.map((v,i)=>(v+hi[i])/2);
  for(const [face,axis,sign] of [['north',2,-1],['south',2,1],['west',0,-1],['east',0,1]]){
    for(const gap of [11,14,17,20,23,26,30,34,38,42])for(const fraction of [0,-.16,.16,-.30,.30,-.44,.44]){
      const other=2-axis,seat=target.map(Math.floor);
      seat[axis]=sign===1?hi[axis]+gap:lo[axis]-gap-1;
      seat[other]=Math.floor(target[other]+fraction*(hi[other]-lo[other]));
      for(let y=lo[1]+14;y>=lo[1]-12;y--){
        seat[1]=y;
        if(!ground(world,seat))continue;
        if(!seen.has(seat.join()))views.push({label:face+'@'+seat.join(),seat,target});
        seen.add(seat.join());break;
      }
    }
  }
  // Short diagonal views of the north and rear elevations. Bias the aim
  // inward near each corner. Keep one aim per standing position.
  for(const side of [-1,1])for(const sign of [-1,1]){
    for(const [gap,edge,dx,dy] of [[9,1.5,0,-2],[9,-1.5,0,0],[12,6,-4,-2],
      [12,7,-4,-2],[12,8,-4,-2],[14,7,4,-2],[19,-3,-4,2.5],[19,-4,-4,2.5]]){
      const x=Math.floor(target[0]+sign*((hi[0]-lo[0])/2+edge));
      const z=side===1?hi[2]+gap:lo[2]-gap-1;
      for(let y=lo[1]+14;y>=lo[1]-12;y--){
        const seat=[x,y,z];
        if(!ground(world,seat))continue;
        const aim=[target[0]+sign*dx,target[1]+dy,target[2]];
        if(!seen.has(seat.join()))views.push({label:(side===1?'south@':'north@')+seat.join(),seat,target:aim});
        seen.add(seat.join());break;
      }
    }
  }
  const ranked=rankExteriorCameras(world,rows,views,{aspect});
  const result=ranked.flatMap(({label,seat,target,exterior:v})=>{
    const sight=screenSourceSight(world,rows,{seat,target},aspect);
    if(!balancedShellSight(sight)||!fullSourceComposition(sight))return []; const compositionEnvelope=projectSourceEnvelopeBounds(rows,stockCamera(seat,target,aspect).camera);if(!fullSourceEnvelope(compositionEnvelope))return [];
    const p=predictStockView(world,rows,{seat,target,aspect});
    const countable=p.visible.filter(k=>!p.ineligible.includes(k));
    const {wallCells,roofCells,center}=v;
    return [{label,seat,target,countable,wallCells,roofCells,center,sight,compositionEnvelope}];
  });
  return result.sort((a,b)=>b.countable.length-a.countable.length||
    b.sight.ratio-a.sight.ratio||Math.abs(a.sight.occupancy-.48)-Math.abs(b.sight.occupancy-.48));
}
