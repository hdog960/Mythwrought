import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession19SupportCohort} from '../src/building-pool/builder-b-hearths/session19-support.mjs';
import {getHearthsSession20SupportCohort,auditHearthsSession20SupportCohort} from '../src/building-pool/builder-b-hearths/session20-support.mjs';
import {auditHearthsLintels} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
test('S20 exact thirteen additional support piers and individual actual geometry clearance',()=>{
 const old=getHearthsSession19SupportCohort(),next=getHearthsSession20SupportCohort();assert.deepEqual(next.map(s=>s.before.beyond5),[64,15]);assert.deepEqual(next.map(s=>s.after.beyond5),[30,0]);
 assert.deepEqual(next.map(s=>s.newPiers),[[[53,58],[6,22],[6,39],[11,52],[16,59],[17,52],[29,11],[31,7]],[[34,32],[52,32],[56,6],[65,7],[73,18]]]);
 for(let i=0;i<next.length;i++){const s=next[i],p=old[i];assert.ok(validateBlueprint(s.effective));assert.equal(s.id,p.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-p.effective.placements.length,3*s.newPiers.length);assert.equal(s.effective.walkable.length,p.effective.walkable.length-s.newPiers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));assert.deepEqual(s.effective.placements.slice(0,p.effective.placements.length),p.effective.placements);}
 const a=auditHearthsSession20SupportCohort();assert.ok(a.every(x=>!x.collisions.length));const sum=k=>a.reduce((n,x)=>n+x.counts[k],0);
 assert.equal(sum('pierCells'),39);assert.equal(sum('collisionComparisons'),17037);assert.equal(sum('visibleComparisons'),18183);assert.equal(sum('doorComparisons'),4320);assert.equal(sum('sweepComparisons'),360);assert.equal(sum('adjacentBodyComparisons'),312);
});
