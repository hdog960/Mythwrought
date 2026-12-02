import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint,structuralFingerprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession16SupportCohort,auditHearthsSession16SupportCohort} from '../src/building-pool/builder-b-hearths/session16-support.mjs';
import {getHearthsSession16DoorSuccessors} from '../src/building-pool/builder-b-hearths/session16-houses.mjs';
import {getHearthsSession14Houses,getHearthsSession14DoorSuccessors} from '../src/building-pool/builder-b-hearths/session14-houses.mjs';
import {getHearthsSession13DoorSuccessors} from '../src/building-pool/builder-b-hearths/session13-houses.mjs';
import {effectiveHearthsStatic,auditHearthsLintels} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {hearthsDoorBoxes,hearthsDoorCrossing,hearthsDoorCrossingSweep,transitionHearthsDoor} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
test('S16 next support cohort exact 16 piers and individual producer clearance',()=>{
 const ss=getHearthsSession16SupportCohort();
 assert.deepEqual(ss.map(s=>s.before.beyond5),[134,335]);assert.deepEqual(ss.map(s=>s.after.beyond5),[43,117]);
 assert.deepEqual(ss.map(s=>s.piers),[[[14,18],[38,18],[44,17],[6,17],[7,30],[13,30],[19,17],[19,30]],[[8,77],[10,51],[22,32],[23,72],[34,52],[8,8],[8,66],[10,72]]]);
 for(const s of ss){assert.ok(validateBlueprint(s.effective));assert.equal(s.id,s.original.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-s.original.placements.length,s.piers.length*3);assert.equal(s.effective.walkable.length,s.original.walkable.length-s.piers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));}
 const audits=auditHearthsSession16SupportCohort();assert.ok(audits.every(a=>a.collisions.length===0));const sum=k=>audits.reduce((n,a)=>n+a.counts[k],0);
 assert.equal(sum('pierCells'),48);assert.equal(sum('collisionComparisons'),24912);assert.equal(sum('visibleComparisons'),26208);assert.equal(sum('doorComparisons'),6048);assert.equal(sum('sweepComparisons'),504);assert.equal(sum('adjacentBodyComparisons'),375);
});
test('S16 paired approaches and original non-door identities',()=>{
 const rows=getHearthsSession16DoorSuccessors();assert.deepEqual(rows.map(s=>s.doors.length),[7,7]);
 for(const s of rows){assert.ok(validateBlueprint(effectiveHearthsStatic(s)));const old=new Map(s.original.placements.map(p=>[p.at.join(','),p]));for(const p of s.staticPlacements)if(old.get(p.at.join(',')).role!=='door')assert.deepEqual(p,old.get(p.at.join(',')));
 for(const d of s.doors){const sweep=hearthsDoorCrossingSweep(d);assert.ok(hearthsDoorBoxes(d,true).every(x=>!overlap(x,sweep)));assert.ok(hearthsDoorBoxes(d,false).some(x=>overlap(x,sweep)));assert.equal(transitionHearthsDoor(d,true,[hearthsDoorCrossing(d)]).ok,false);assert.ok(transitionHearthsDoor(d,true,[]).ok&&transitionHearthsDoor(d,false,[]).ok);for(const other of s.doors.filter(x=>x!==d))assert.ok(hearthsDoorBoxes(other,true).every(x=>!overlap(x,sweep)));}}
 assert.deepEqual(rows.map(s=>auditHearthsLintels(s).filter(x=>x.lintel&&x.left&&x.right).length),[20,25]);
});
const partition=b=>new Set(b.placements.filter(p=>p.role==='partition'&&p.at[1]===1).map(p=>Math.floor(16*p.at[0]/b.footprint.width)+','+Math.floor(16*p.at[2]/b.footprint.depth)));
const iou=(a,b)=>{let n=0;for(const p of a)if(b.has(p))n++;return n/(a.size+b.size-n||1);};
test('S14 effective partition changes require historical requalification; five effective sibling pairs',()=>{
 const originals=getHearthsSession14Houses(),current=getHearthsSession14DoorSuccessors().map(effectiveHearthsStatic),prior=getHearthsSession13DoorSuccessors().map(effectiveHearthsStatic);
 assert.deepEqual(originals.map(b=>partition(b).size),[46,30]);assert.deepEqual(current.map(b=>partition(b).size),[48,32]);
 for(let i=0;i<current.length;i++)assert.ok(iou(partition(originals[i]),partition(current[i]))<1);
 let count=0;for(let i=0;i<current.length;i++)for(const old of [...prior,...current.slice(0,i)]){assert.ok(iou(partition(current[i]),partition(old))<.88);assert.notEqual(structuralFingerprint(current[i]),structuralFingerprint(old));count++;}assert.equal(count,5);
});
