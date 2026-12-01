import test from 'node:test';
import assert from 'node:assert/strict';
import {getHearthsSession43Services} from '../src/building-pool/builder-b-hearths/session43-services.mjs';
import {PACK3_ROOFING_ASSETS} from '../src/block-packs/pack-3/roofing-materials.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
const key=p=>p.join(','),inside=(p,r)=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i]),valid=b=>b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]>=0&&b[i]<b[i+3]&&b[i+3]<=1);
test('S44 S43 actual roof and fixture producer bounds, mounts',()=>{
 let counts={roofs:0,roofBoxes:0,shapes:0,mounts:0,collision:0,visible:0};
 for(const b of getHearthsSession43Services()){const map=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key));
 for(const p of b.placements){if(p.role==='roof'){const back=map.get(key([p.at[0],p.at[1]-1,p.at[2]])),a=PACK3_ROOFING_ASSETS.find(x=>x.roster===Number(p.asset.slice(6)));assert.ok(back?.asset==='live:wood'&&back.occupancy.kind==='full-cell');assert.ok(a&&p.orientation==='north');assert.ok(a.boxes.some(x=>x[1]===0&&x[3]>x[0]&&x[5]>x[2]));counts.roofs++;counts.roofBoxes+=a.boxes.length;}
 if(p.asset.startsWith('pack4:')){const q=pack4BuilderPlacement(p),a=q.physical;assert.ok(a.hasRealPhysicalGeometry&&a.usableForIsolatedConstruction&&!a.registeredInLiveGame);counts.shapes++;for(const x of a.collision){assert.ok(valid(x));counts.collision++;}for(const x of a.visible){assert.ok(valid(x.bounds));counts.visible++;}if(q.supportAt){assert.ok(map.has(key(q.supportAt)));counts.mounts++;}}}
 }
 assert.deepEqual(counts,{roofs:8393,roofBoxes:83930,shapes:126,mounts:27,collision:1025,visible:1143});
});
