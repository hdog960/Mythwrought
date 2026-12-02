import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession23PriorCohort,getHearthsSession23SupportCohort,auditHearthsSession23SupportCohort} from '../src/building-pool/builder-b-hearths/session23-support.mjs';
import {auditHearthsLintels} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
test('S23 exact final five additional support piers and individual actual geometry clearance',()=>{
 const old=getHearthsSession23PriorCohort(),next=getHearthsSession23SupportCohort();assert.deepEqual(next.map(s=>s.before.beyond5),[10,1]);assert.deepEqual(next.map(s=>s.after.beyond5),[0,0]);
 assert.deepEqual(next.map(s=>s.newPiers),[[[42,15],[42,61],[44,7],[45,12]],[[63,24]]]);
 for(let i=0;i<next.length;i++){const s=next[i],p=old[i];assert.ok(validateBlueprint(s.effective));assert.equal(s.id,p.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-p.effective.placements.length,3*s.newPiers.length);assert.equal(s.effective.walkable.length,p.effective.walkable.length-s.newPiers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));assert.deepEqual(s.effective.placements.slice(0,p.effective.placements.length),p.effective.placements);}
 const a=auditHearthsSession23SupportCohort();assert.ok(a.every(x=>!x.collisions.length));const sum=k=>a.reduce((n,x)=>n+x.counts[k],0);
 assert.equal(sum('pierCells'),15);assert.equal(sum('collisionComparisons'),6366);assert.equal(sum('visibleComparisons'),6798);assert.equal(sum('doorComparisons'),1764);assert.equal(sum('sweepComparisons'),147);assert.equal(sum('adjacentBodyComparisons'),120);
});
