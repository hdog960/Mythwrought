import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession14ResidualCohort} from '../src/building-pool/builder-b-hearths/session14-support.mjs';
import {getHearthsSession22SupportCohort,auditHearthsSession22SupportCohort} from '../src/building-pool/builder-b-hearths/session22-support.mjs';
import {auditHearthsLintels} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
test('S22 exact fourteen additional support piers and individual actual geometry clearance',()=>{
 const old=['r1:house:desert:large:015','r1:house:snow:large:018'].map(id=>getHearthsSession14ResidualCohort().find(s=>s.id===id)),next=getHearthsSession22SupportCohort();assert.deepEqual(next.map(s=>s.before.beyond5),[29,45]);assert.deepEqual(next.map(s=>s.after.beyond5),[0,10]);
 assert.deepEqual(next.map(s=>s.newPiers),[[[40,24],[41,13],[46,12],[54,25],[60,26],[65,25]],[[26,14],[29,26],[29,35],[30,43],[31,31],[34,65],[36,61],[37,68]]]);
 for(let i=0;i<next.length;i++){const s=next[i],p=old[i];assert.ok(validateBlueprint(s.effective));assert.equal(s.id,p.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-p.effective.placements.length,3*s.newPiers.length);assert.equal(s.effective.walkable.length,p.effective.walkable.length-s.newPiers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));assert.deepEqual(s.effective.placements.slice(0,p.effective.placements.length),p.effective.placements);}
 const a=auditHearthsSession22SupportCohort();assert.ok(a.every(x=>!x.collisions.length));const sum=k=>a.reduce((n,x)=>n+x.counts[k],0);
 assert.equal(sum('pierCells'),42);assert.equal(sum('collisionComparisons'),17190);assert.equal(sum('visibleComparisons'),18372);assert.equal(sum('doorComparisons'),4824);assert.equal(sum('sweepComparisons'),402);assert.equal(sum('adjacentBodyComparisons'),327);
});
