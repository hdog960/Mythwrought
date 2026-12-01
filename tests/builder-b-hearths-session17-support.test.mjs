import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession16SupportCohort} from '../src/building-pool/builder-b-hearths/session16-support.mjs';
import {getHearthsSession17SupportCohort,auditHearthsSession17SupportCohort} from '../src/building-pool/builder-b-hearths/session17-support.mjs';
import {auditHearthsLintels} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
test('S17 continued S16 support preserves prior cells and individual actual producer clearance',()=>{
 const prior=getHearthsSession16SupportCohort(),next=getHearthsSession17SupportCohort();
 assert.deepEqual(next.map(s=>s.before.beyond5),[43,117]);assert.deepEqual(next.map(s=>s.after.beyond5),[5,9]);
 assert.deepEqual(next.map(s=>s.newPiers),[[[25,30],[44,6],[48,19],[52,17],[61,30],[64,17],[69,18],[75,30]],[[20,8],[23,79],[25,51],[25,66],[35,32],[7,13],[19,38],[20,28]]]);
 for(let i=0;i<next.length;i++){const s=next[i],p=prior[i];assert.ok(validateBlueprint(s.effective));assert.equal(s.id,p.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-p.effective.placements.length,3*s.newPiers.length);assert.equal(s.effective.walkable.length,p.effective.walkable.length-s.newPiers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));assert.deepEqual(s.effective.placements.slice(0,p.effective.placements.length),p.effective.placements);}
 const a=auditHearthsSession17SupportCohort();assert.ok(a.every(x=>!x.collisions.length));const sum=k=>a.reduce((n,x)=>n+x.counts[k],0);
 assert.equal(sum('pierCells'),48);assert.equal(sum('collisionComparisons'),24912);assert.equal(sum('visibleComparisons'),26208);assert.equal(sum('doorComparisons'),6048);assert.equal(sum('sweepComparisons'),504);assert.equal(sum('adjacentBodyComparisons'),369);
});
