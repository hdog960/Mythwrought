import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {auditHearthsLintels,effectiveHearthsStatic} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {getHearthsSession13PriorResidualCohort,getHearthsSession13ResidualCohort,getHearthsSession13NextCohort,auditHearthsSession13NewPierClearance} from '../src/building-pool/builder-b-hearths/session13-support.mjs';
import {getHearthsSession13DoorSuccessors} from '../src/building-pool/builder-b-hearths/session13-houses.mjs';
import {getHearthsSession12Houses} from '../src/building-pool/builder-b-hearths/session12-houses.mjs';
import {hearthsDoorBoxes,hearthsDoorCrossing,hearthsDoorCrossingSweep,transitionHearthsDoor} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
import {BODY_RADIUS} from '../src/voxel.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
const key=p=>p.join(',');
test('HB6 S13 bounded residual continuation and next cohort',()=>{
 const prior=getHearthsSession13PriorResidualCohort(),residual=getHearthsSession13ResidualCohort(),next=getHearthsSession13NextCohort(),all=[...residual,...next];
 assert.deepEqual(residual.map(s=>s.newPiers.length),[8,6,6]);assert.deepEqual(next.map(s=>s.piers.length),[8,8]);
 assert.deepEqual(all.map(s=>s.before.beyond5),[77,15,28,267,458]);assert.deepEqual(all.map(s=>s.after.beyond5),[32,0,0,84,121]);
 assert.deepEqual(all.map(s=>s.effective.walkable.length),[2669,1966,1447,2167,2339]);
 for(const s of all){assert.ok(validateBlueprint(s.effective));assert.equal(s.id,s.original.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-s.original.placements.length,s.piers.length*3);assert.equal(s.effective.walkable.length,s.original.walkable.length-s.piers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));assert.ok(s.after.beyond5<=s.before.beyond5);}
 for(let i=0;i<prior.length;i++){assert.deepEqual(residual[i].effective.placements.slice(0,prior[i].effective.placements.length),prior[i].effective.placements);assert.deepEqual(residual[i].piers.slice(0,prior[i].piers.length),prior[i].piers);assert.ok(residual[i].newPiers.length<=8);}
});
test('HB6 S13 new pier cells versus individual original producer boxes',()=>{
 const audits=auditHearthsSession13NewPierClearance();assert.equal(audits.length,5);assert.ok(audits.every(a=>a.collisions.length===0));
 const sum=k=>audits.reduce((n,a)=>n+a.counts[k],0);
 assert.equal(sum('pierCells'),108);assert.equal(sum('collisionComparisons'),45036);assert.equal(sum('visibleComparisons'),48060);
});
test('HB6 S13 S12 actual roof producer bearing and furnishing shape scope',()=>{
 const valid=b=>b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]>=0&&b[i]<b[i+3]&&b[i+3]<=1);
 let roofs=0,roofBoxes=0,pack4=0,mounts=0,p4Collision=0,p4Visible=0,beds=0,shelves=0,parts=0,p5Collision=0,p5Visible=0;
 const cache=new Map();
 for(const b of getHearthsSession12Houses()){
  const v=new Map(b.placements.map(p=>[key(p.at),p])),walk=new Set(b.walkable.map(key));
  for(const p of b.placements){
   if(p.role==='roof'){const [x,y,z]=p.at,back=v.get(key([x,y-1,z]));assert.ok(back?.asset==='live:wood'&&back.occupancy.kind==='full-cell');const k=p.asset+':'+p.orientation;if(!cache.has(k))cache.set(k,resolvePack3BuilderAsset(p.asset,p.orientation));const a=cache.get(k);assert.ok(a.physical&&a.builderUsable&&!a.livePlaceable);assert.ok(a.shape.boxes.some(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]));roofs++;roofBoxes+=a.shape.boxes.length;}
   else if(p.asset.startsWith('pack4:')){const q=pack4BuilderPlacement(p),a=q.physical;pack4++;assert.ok(a.hasRealPhysicalGeometry&&a.usableForIsolatedConstruction&&!a.registeredInLiveGame);for(const box of a.collision){assert.ok(valid(box));p4Collision++;}for(const box of a.visible){assert.ok(valid(box.bounds));p4Visible++;}if(q.supportAt){mounts++;assert.ok(v.has(key(q.supportAt)));}}
   else if(p.role==='furnishing'&&p.asset.startsWith('pack5:')){const rows=orientedParts(getResidentialFurniture(p.asset,p.variant),0),extra=rows.filter(x=>key(x.cell)!=='0,0,0').map(x=>x.cell.map((v,i)=>v+p.at[i]));assert.equal(p.orientation,'north');if(p.asset==='pack5:082'){beds++;assert.deepEqual(b.footprintReservations.find(x=>key(x.anchor)===key(p.at))?.extraCells,extra);}else{shelves++;assert.equal(extra.length,0);}for(const row of rows){parts++;const at=row.cell.map((v,i)=>v+p.at[i]);assert.equal(v.get(key([at[0],at[1]-1,at[2]]))?.role,'foundation');if(key(row.cell)!=='0,0,0')assert.ok(!v.has(key(at))&&!walk.has(key(at))&&!v.has(key([at[0],at[1]+1,at[2]])));for(const box of row.collisionBoxes){assert.ok(valid(box));p5Collision++;}for(const box of row.boxes){assert.ok(valid(box));p5Visible++;}}}
  }
 }
 assert.deepEqual([roofs,roofBoxes,pack4,mounts,p4Collision,p4Visible,beds,shelves,parts,p5Collision,p5Visible],[6223,43561,68,17,551,603,4,6,14,462,462]);
});
test('HB6 S13 two new paired door overlays',()=>{
 let n=0,probes=0,pairs=0,unchanged=0,lintels=0;
 for(const s of getHearthsSession13DoorSuccessors()){
  const b=s.original;for(let i=0;i<b.placements.length;i++){const p=b.placements[i],q=s.staticPlacements[i];if(p.role!=='door'){assert.equal(p,q);unchanged++;}else assert.ok(q.at.join(',')===p.at.join(',')&&['wall','partition'].includes(q.role));}
  for(const d of s.doors){n++;const o=hearthsDoorBoxes(d,true),c=hearthsDoorBoxes(d,false),sw=hearthsDoorCrossingSweep(d);assert.equal(o.length,6);assert.equal(c.length,6);assert.ok(!o.some(b=>overlap(b,sw)));for(let k=0;k<=22;k++){probes++;const offset=Math.max(-(.5-BODY_RADIUS),Math.min(.5-BODY_RADIUS,-.22+.02*k));assert.ok(c.some(b=>overlap(b,hearthsDoorCrossingSweep(d,offset))));}const reject=transitionHearthsDoor(d,true,[hearthsDoorCrossing(d,0)]),close=transitionHearthsDoor(d,true),open=transitionHearthsDoor(d,false);assert.ok(!reject.ok&&reject.open);assert.ok(close.ok&&!close.open&&close.panels.every(p=>!p.open));assert.ok(open.ok&&open.open&&open.panels.every(p=>p.open));for(const e of s.doors.filter(e=>e!==d)){pairs++;assert.ok(![...hearthsDoorBoxes(e,true),...hearthsDoorBoxes(e,false)].some(b=>overlap(b,sw)));}}
  const e=effectiveHearthsStatic(s);assert.ok(validateBlueprint(e));assert.equal(e.id,b.id);const l=auditHearthsLintels(s);lintels+=l.length;assert.ok(l.every(x=>x.lintel&&x.left&&x.right));
 }
 assert.deepEqual([n,probes,pairs,unchanged,lintels],[17,391,128,21769,67]);
});
