import test from 'node:test';
import assert from 'node:assert/strict';
import {BODY_RADIUS} from '../src/voxel.mjs';
import {structuralFingerprint,validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsDoorSuccessors,hearthsDoorBoxes,hearthsDoorCrossing,hearthsDoorCrossingSweep,transitionHearthsDoor} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import {getHearthsSession09Houses,getHearthsSession09DoorSuccessors} from '../src/building-pool/builder-b-hearths/session09-houses.mjs';
import {effectiveHearthsStatic,auditHearthsLintels,getHearthsSupportSuccessors} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {RESIDENTIAL_FURNITURE} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
const parts=b=>new Set(b.placements.filter(p=>p.role==='partition'&&p.at[1]===1).map(p=>Math.floor(16*p.at[0]/b.footprint.width)+','+Math.floor(16*p.at[2]/b.footprint.depth)));
const iou=(a,b)=>{let i=0;for(const k of a)if(b.has(k))i++;return i/(a.size+b.size-i||1);};
test('HB6 S09 new paired source doors and effective static identity',()=>{
 const fresh=getHearthsSession09DoorSuccessors(),all=[...getHearthsDoorSuccessors(),...fresh];
 let n=0,probes=0,pairs=0,unchanged=0;
 for(const s of fresh){
  const b=s.original;
  for(let i=0;i<b.placements.length;i++){const p=b.placements[i],q=s.staticPlacements[i];if(p.role!=='door'){assert.equal(p,q);unchanged++;}else assert.ok(q.at.join(',')===p.at.join(',')&&['wall','partition'].includes(q.role));}
  for(const d of s.doors){
   n++;const o=hearthsDoorBoxes(d,true),c=hearthsDoorBoxes(d,false),sw=hearthsDoorCrossingSweep(d);assert.equal(o.length,6);assert.equal(c.length,6);assert.ok(!o.some(b=>overlap(b,sw)));
   for(let k=0;k<=22;k++){probes++;const offset=Math.max(-(.5-BODY_RADIUS),Math.min(.5-BODY_RADIUS,-.22+.02*k));assert.ok(c.some(b=>overlap(b,hearthsDoorCrossingSweep(d,offset))));}
   const reject=transitionHearthsDoor(d,true,[hearthsDoorCrossing(d,0)]),close=transitionHearthsDoor(d,true),open=transitionHearthsDoor(d,false);assert.ok(!reject.ok&&reject.open);assert.ok(close.ok&&!close.open&&close.panels.every(p=>!p.open));assert.ok(open.ok&&open.open&&open.panels.every(p=>p.open));
   for(const e of s.doors.filter(e=>e!==d)){pairs++;assert.ok(![...hearthsDoorBoxes(e,true),...hearthsDoorBoxes(e,false)].some(b=>overlap(b,sw)));}
  }
 }
 assert.deepEqual([n,probes,pairs,unchanged],[19,437,162,30588]);
 const effective=all.map(s=>{const b=effectiveHearthsStatic(s);assert.equal(b.id,s.original.id);assert.equal(b.footprint,s.original.footprint);assert.equal(b.rooms,s.original.rooms);assert.equal(b.walkable,s.original.walkable);assert.equal(b.portals,s.original.portals);assert.ok([...parts(s.original)].every(k=>parts(b).has(k)));return b;});
 let comparisons=0;for(let i=0;i<effective.length;i++)for(let j=0;j<i;j++){const a=effective[i],b=effective[j];assert.ok(iou(parts(a),parts(b))<.88);assert.notEqual(a.id,b.id);assert.notEqual(structuralFingerprint(a),structuralFingerprint(b));comparisons++;}assert.equal(comparisons,91);
 const lintels=all.flatMap(auditHearthsLintels);assert.equal(lintels.length,370);assert.equal(lintels.filter(x=>x.kind==='window').length,240);assert.ok(lintels.every(x=>x.lintel&&x.left&&x.right));
});
test('HB6 S09 bounded two-building deck bearing heuristic and actual oak pier successor',()=>{
 const [dateveil,holly]=getHearthsSupportSuccessors();
 assert.deepEqual(dateveil.piers,[[7,25],[17,6],[25,25]]);assert.deepEqual(dateveil.before,{max:6,beyond5:4,deck:1135});assert.deepEqual(dateveil.after,{max:5,beyond5:0,deck:1135});
 assert.equal(dateveil.effective.placements.length,dateveil.original.placements.length+9);assert.equal(dateveil.effective.walkable.length,810);assert.ok(validateBlueprint(dateveil.effective));assert.deepEqual([...parts(dateveil.effective)].sort(),[...parts(effectiveHearthsStatic({...dateveil,staticPlacements:dateveil.staticPlacements.filter(p=>p.supportPier!=='HB6-S09')}))].sort());
 assert.ok(auditHearthsLintels(dateveil).every(x=>x.lintel&&x.left&&x.right));assert.deepEqual(holly.piers,[]);assert.deepEqual(holly.before,holly.after);assert.equal(holly.effective.walkable.length,716);
});
test('HB6 S09 new roof and furniture actual source producer geometry',()=>{
 const full=resolvePack2BuilderAsset('pack2:013','north');assert.ok(full.shape.boxes.some(b=>b.join(',')==='0,0,0,1,1,1'));
 let counts=[0,0,0,0,0,0,0,0];const cache=new Map();
 for(const b of getHearthsSession09Houses()){const v=new Map(b.placements.map(p=>[p.at.join(','),p]));for(const p of b.placements){
  if(p.role==='roof'){const k=p.asset+'/'+p.orientation;if(!cache.has(k))cache.set(k,resolvePack3BuilderAsset(p.asset,p.orientation));const d=cache.get(k),[x,y,z]=p.at,q=v.get([x,y-1,z].join(','));assert.ok(d.shape.boxes.some(a=>a[1]===0&&a[3]>a[0]&&a[5]>a[2]));assert.ok(q&&['live:wood','pack2:013'].includes(q.asset));counts[0]++;counts[1]+=d.shape.boxes.length;if(q.asset==='live:wood'){assert.equal(q.occupancy.kind,'full-cell');counts[2]++;}else counts[3]++;
  }else if(p.asset.startsWith('pack4:')){const q=pack4BuilderPlacement(p);assert.ok(q.physical.visible.length&&q.physical.selection.length);counts[4]++;if(q.supportAt){assert.ok(v.has(q.supportAt.join(',')));counts[5]++;}
  }else if(p.asset.startsWith('pack5:')){const desc=RESIDENTIAL_FURNITURE.find(x=>x.symbolicId===p.asset&&x.variant===p.variant);assert.ok(desc);const reserve=b.footprintReservations.find(r=>r.anchor.join(',')===p.at.join(','));for(const part of orientedParts(desc,0)){const cell=part.cell.map((x,i)=>x+p.at[i]);if(cell.join(',')!==p.at.join(',')){assert.ok(reserve?.extraCells.some(x=>x.join(',')===cell.join(',')));assert.ok(!v.has(cell.join(',')));}assert.ok(v.has([cell[0],cell[1]-1,cell[2]].join(',')));assert.ok(part.boxes.length&&part.collisionBoxes.length);}counts[p.asset==='pack5:082'?6:7]++;}
 }}assert.deepEqual(counts,[5646,44930,5592,54,52,14,4,4]);
});
