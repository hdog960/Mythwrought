import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {auditHearthsLintels} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {getHearthsSession11SupportCohort,getHearthsSession11AffectedPierAudits} from '../src/building-pool/builder-b-hearths/session11-support.mjs';
test('HB6 S11 bounded next four support successors preserve original identities and opening chains',()=>{
 const c=getHearthsSession11SupportCohort();
 assert.deepEqual(c.map(s=>s.piers.length),[8,4,8,8]);
 assert.deepEqual(c.map(s=>s.before.deck),[3221,1185,2502,1866]);
 assert.deepEqual(c.map(s=>s.before.max),[11,7,10,9]);
 assert.deepEqual(c.map(s=>s.after.max),[8,5,6,6]);
 assert.deepEqual(c.map(s=>s.before.beyond5),[621,52,256,190]);
 assert.deepEqual(c.map(s=>s.after.beyond5),[262,0,44,10]);
 assert.deepEqual(c.map(s=>s.effective.walkable.length),[2685,829,1980,1461]);
 for(const s of c){
  assert.equal(s.id,s.original.id);assert.equal(s.effective.id,s.original.id);assert.equal(s.quotaDelta,0);
  assert.equal(s.effective.placements.length-s.original.placements.length,3*s.piers.length);
  assert.ok(validateBlueprint(s.effective));assert.ok(auditHearthsLintels(s).every(o=>o.lintel&&o.left&&o.right));
  assert.equal(s.effective.footprint,s.original.footprint);assert.equal(s.effective.rooms,s.original.rooms);assert.equal(s.effective.portals,s.original.portals);
 }
});
test('HB6 S11 actual affected oak pier versus Pack4 and Pack5 producer boxes plus door and body',()=>{
 const a=getHearthsSession11AffectedPierAudits();
 assert.equal(a.length,7);assert.ok(a.every(x=>x.collisions.length===0&&x.quotaDelta===0));
 const total=k=>a.reduce((n,x)=>n+x.counts[k],0);
 assert.equal(total('pierCells'),138);assert.equal(total('pierBoxes'),138);
 assert.equal(total('unresolvedVariant'),1);
 assert.equal(total('collisionComparisons'),55299);assert.equal(total('visibleComparisons'),59022);
 assert.equal(total('doorComparisons'),16416);assert.equal(total('sweepComparisons'),1368);assert.equal(total('adjacentBodyComparisons'),1065);
});
