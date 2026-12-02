import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {auditHearthsLintels,effectiveHearthsStatic,getHearthsSupportSuccessors} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {getHearthsSession10SupportSuccessors} from '../src/building-pool/builder-b-hearths/session10-support.mjs';
import {getHearthsSession11SupportSuccessors,auditHearthsPierFixtureClearance} from '../src/building-pool/builder-b-hearths/session11-support.mjs';
import {getHearthsSession12ResidualCohort,getHearthsSession12NextCohort} from '../src/building-pool/builder-b-hearths/session12-support.mjs';
import {getHearthsSession12DoorSuccessors} from '../src/building-pool/builder-b-hearths/session12-houses.mjs';
import {hearthsDoorBoxes,hearthsDoorCrossing,hearthsDoorCrossingSweep,transitionHearthsDoor} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import {BODY_RADIUS} from '../src/voxel.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
test('HB6 S12 residual and next cohort preserve identity, prior cells and connected floors',()=>{
 const residual=getHearthsSession12ResidualCohort(),next=getHearthsSession12NextCohort(),all=[...residual,...next];
 assert.deepEqual(residual.map(s=>s.newPiers.length),[8,8,3]);assert.deepEqual(next.map(s=>s.piers.length),[8,6]);
 assert.deepEqual(all.map(s=>s.before.beyond5),[262,44,10,124,40]);
 assert.deepEqual(all.map(s=>s.after.beyond5),[77,15,0,28,0]);
 assert.deepEqual(all.map(s=>s.effective.walkable.length),[2677,1972,1458,1453,1264]);
 for(const s of all){assert.equal(s.id,s.original.id);assert.equal(s.quotaDelta,0);assert.ok(validateBlueprint(s.effective));assert.equal(s.effective.placements.length-s.original.placements.length,s.piers.length*3);assert.equal(s.effective.walkable.length,s.original.walkable.length-s.piers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(o=>o.lintel&&o.left&&o.right));}
});
test('HB6 S12 effective nine support successors versus individual producer boxes',()=>{
 const current=new Map([...getHearthsSupportSuccessors().filter(s=>s.piers.length),...getHearthsSession10SupportSuccessors(),...getHearthsSession11SupportSuccessors(),...getHearthsSession12ResidualCohort(),...getHearthsSession12NextCohort().filter(s=>s.piers.length)].map(s=>[s.id,s]));
 assert.equal(current.size,9);const audits=[...current.values()].map(auditHearthsPierFixtureClearance);assert.ok(audits.every(a=>a.collisions.length===0));
 const sum=k=>audits.reduce((n,a)=>n+a.counts[k],0);
 assert.equal(sum('pierCells'),237);assert.equal(sum('collisionComparisons'),96267);assert.equal(sum('visibleComparisons'),102609);
});
test('HB6 S12 two new paired door overlays',()=>{
 let n=0,probes=0,pairs=0,unchanged=0,lintels=0;
 for(const s of getHearthsSession12DoorSuccessors()){
  const b=s.original;for(let i=0;i<b.placements.length;i++){const p=b.placements[i],q=s.staticPlacements[i];if(p.role!=='door'){assert.equal(p,q);unchanged++;}else assert.ok(q.at.join(',')===p.at.join(',')&&['wall','partition'].includes(q.role));}
  for(const d of s.doors){n++;const o=hearthsDoorBoxes(d,true),c=hearthsDoorBoxes(d,false),sw=hearthsDoorCrossingSweep(d);assert.equal(o.length,6);assert.equal(c.length,6);assert.ok(!o.some(b=>overlap(b,sw)));for(let k=0;k<=22;k++){probes++;const offset=Math.max(-(.5-BODY_RADIUS),Math.min(.5-BODY_RADIUS,-.22+.02*k));assert.ok(c.some(b=>overlap(b,hearthsDoorCrossingSweep(d,offset))));}const reject=transitionHearthsDoor(d,true,[hearthsDoorCrossing(d,0)]),close=transitionHearthsDoor(d,true),open=transitionHearthsDoor(d,false);assert.ok(!reject.ok&&reject.open);assert.ok(close.ok&&!close.open&&close.panels.every(p=>!p.open));assert.ok(open.ok&&open.open&&open.panels.every(p=>p.open));for(const e of s.doors.filter(e=>e!==d)){pairs++;assert.ok(![...hearthsDoorBoxes(e,true),...hearthsDoorBoxes(e,false)].some(b=>overlap(b,sw)));}}
  const e=effectiveHearthsStatic(s);assert.ok(validateBlueprint(e));assert.equal(e.id,b.id);const l=auditHearthsLintels(s);lintels+=l.length;assert.ok(l.every(x=>x.lintel&&x.left&&x.right));
 }
 assert.deepEqual([n,probes,pairs,unchanged,lintels],[18,414,146,35685,69]);
});
