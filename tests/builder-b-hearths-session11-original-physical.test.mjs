import test from 'node:test';
import assert from 'node:assert/strict';
import {BODY_RADIUS} from '../src/voxel.mjs';
import {getHearthsSession11Houses,getHearthsSession11DoorSuccessors} from '../src/building-pool/builder-b-hearths/session11-houses.mjs';
import {hearthsDoorBoxes,hearthsDoorCrossing,hearthsDoorCrossingSweep,transitionHearthsDoor} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import {effectiveHearthsStatic,auditHearthsLintels} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
test('HB6 S11 two new paired door overlays and original opening-chain identity',()=>{
 let n=0,probes=0,pairs=0,unchanged=0,lintels=0;
 for(const s of getHearthsSession11DoorSuccessors()){
  const b=s.original;
  for(let i=0;i<b.placements.length;i++){const p=b.placements[i],q=s.staticPlacements[i];if(p.role!=='door'){assert.equal(p,q);unchanged++;}else assert.ok(q.at.join(',')===p.at.join(',')&&['wall','partition'].includes(q.role));}
  for(const d of s.doors){n++;const o=hearthsDoorBoxes(d,true),c=hearthsDoorBoxes(d,false),sw=hearthsDoorCrossingSweep(d);assert.equal(o.length,6);assert.equal(c.length,6);assert.ok(!o.some(b=>overlap(b,sw)));
   for(let k=0;k<=22;k++){probes++;const offset=Math.max(-(.5-BODY_RADIUS),Math.min(.5-BODY_RADIUS,-.22+.02*k));assert.ok(c.some(b=>overlap(b,hearthsDoorCrossingSweep(d,offset))));}
   const reject=transitionHearthsDoor(d,true,[hearthsDoorCrossing(d,0)]),close=transitionHearthsDoor(d,true),open=transitionHearthsDoor(d,false);assert.ok(!reject.ok&&reject.open);assert.ok(close.ok&&!close.open&&close.panels.every(p=>!p.open));assert.ok(open.ok&&open.open&&open.panels.every(p=>p.open));
   for(const e of s.doors.filter(e=>e!==d)){pairs++;assert.ok(![...hearthsDoorBoxes(e,true),...hearthsDoorBoxes(e,false)].some(b=>overlap(b,sw)));}
  }
  const effective=effectiveHearthsStatic(s);assert.ok(validateBlueprint(effective));assert.equal(effective.id,b.id);assert.equal(effective.footprint,b.footprint);assert.equal(effective.rooms,b.rooms);assert.equal(effective.walkable,b.walkable);assert.equal(effective.portals,b.portals);
  const l=auditHearthsLintels(s);lintels+=l.length;assert.ok(l.every(x=>x.lintel&&x.left&&x.right));
 }
 assert.deepEqual([n,probes,pairs,unchanged,lintels],[21,483,204,30309,71]);
});
test('HB6 S11 new exact roof contacts and actual Pack4 and Pack5 parts',()=>{
 const full=resolvePack2BuilderAsset('pack2:013','north');assert.ok(full.shape.boxes.some(b=>b.join(',')==='0,0,0,1,1,1'));
 const cache=new Map();let roofs=0,boxes=0,wood=0,oak=0,pack4=0,mounts=0,pack4Boxes=0,bed=0,shelf=0,parts=0,partBoxes=0;
 for(const b of getHearthsSession11Houses()){const v=new Map(b.placements.map(p=>[p.at.join(','),p]));
  for(const r of b.placements){
   if(r.role==='roof'){const k=r.asset+'/'+r.orientation;if(!cache.has(k))cache.set(k,resolvePack3BuilderAsset(r.asset,r.orientation));const desc=cache.get(k),[x,y,z]=r.at,q=v.get([x,y-1,z].join(','));assert.ok(desc.shape.boxes.some(a=>a[1]===0&&a[3]>a[0]&&a[5]>a[2]));assert.ok(q&&['live:wood','pack2:013'].includes(q.asset));roofs++;boxes+=desc.shape.boxes.length;if(q.asset==='live:wood'){assert.equal(q.occupancy.kind,'full-cell');wood++;}else oak++;
   }else if(r.asset.startsWith('pack4:')){const q=pack4BuilderPlacement(r);assert.ok(q.physical.visible.length&&q.physical.selection.length);pack4++;pack4Boxes+=q.physical.collision.length;if(q.supportAt){assert.ok(v.has(q.supportAt.join(',')));mounts++;}
   }else if(r.asset.startsWith('pack5:')&&r.role==='furnishing'){const desc=getResidentialFurniture(r.asset,r.variant),reserve=b.footprintReservations.find(q=>q.anchor.join(',')===r.at.join(','));for(const part of orientedParts(desc,0)){const cell=part.cell.map((x,i)=>x+r.at[i]);if(cell.join(',')!==r.at.join(',')){assert.ok(reserve?.extraCells.some(x=>x.join(',')===cell.join(',')));assert.ok(!v.has(cell.join(',')));}assert.ok(v.has([cell[0],cell[1]-1,cell[2]].join(',')));assert.ok(part.boxes.length&&part.collisionBoxes.length);parts++;partBoxes+=part.collisionBoxes.length;}if(r.asset==='pack5:082')bed++;else shelf++;}
  }
 }
 assert.deepEqual([roofs,boxes,wood,oak,pack4,mounts,pack4Boxes,bed,shelf,parts,partBoxes],[5572,50148,5486,86,69,19,576,4,6,14,462]);
});
