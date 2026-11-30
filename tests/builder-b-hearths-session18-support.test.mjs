import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession17SupportCohort} from '../src/building-pool/builder-b-hearths/session17-support.mjs';
import {getHearthsSession18SupportCohort,auditHearthsSession18SupportCohort} from '../src/building-pool/builder-b-hearths/session18-support.mjs';
import {getHearthsSession18AppletwistFixtureSuccessor} from '../src/building-pool/builder-b-hearths/session18-fixture.mjs';
import {auditHearthsLintels} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
test('S18 last five S16 cohort piers close geometric span exceptions',()=>{
 const old=getHearthsSession17SupportCohort(),next=getHearthsSession18SupportCohort();assert.deepEqual(next.map(s=>s.before.beyond5),[5,9]);assert.deepEqual(next.map(s=>s.after.beyond5),[0,0]);assert.deepEqual(next.map(s=>s.newPiers),[[[80,31]],[[22,12],[29,53],[35,38],[36,27]]]);
 for(let i=0;i<next.length;i++){const s=next[i],p=old[i];assert.ok(validateBlueprint(s.effective));assert.equal(s.id,p.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-p.effective.placements.length,3*s.newPiers.length);assert.equal(s.effective.walkable.length,p.effective.walkable.length-s.newPiers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));assert.deepEqual(s.effective.placements.slice(0,p.effective.placements.length),p.effective.placements);}
 const a=auditHearthsSession18SupportCohort();assert.ok(a.every(x=>!x.collisions.length));const sum=k=>a.reduce((n,x)=>n+x.counts[k],0);
 assert.equal(sum('pierCells'),15);assert.equal(sum('collisionComparisons'),8172);assert.equal(sum('visibleComparisons'),8622);assert.equal(sum('doorComparisons'),2052);assert.equal(sum('sweepComparisons'),171);assert.equal(sum('adjacentBodyComparisons'),114);
});
test('S18 Appletwist fixture successor preserves source and restores actual backing',()=>{
 const s=getHearthsSession18AppletwistFixtureSuccessor(),b=s.effective,key=p=>p.join(',');assert.deepEqual(s.from,[40,1,10]);assert.deepEqual(s.to,[40,1,11]);assert.deepEqual(s.supportAt,[40,1,12]);assert.equal(s.quotaDelta,0);assert.ok(validateBlueprint(b));assert.equal(b.placements.length,s.original.placements.length);assert.equal(b.walkable.length,741);
 const v=new Map(b.placements.map(p=>[key(p.at),p]));let mounts=0;for(const p of b.placements.filter(x=>x.asset.startsWith('pack4:'))){const q=pack4BuilderPlacement(p);if(q.supportAt){assert.ok(v.has(key(q.supportAt)));mounts++;}}assert.equal(mounts,6);
 const walk=new Set(b.walkable.map(key)),seen=new Set(),queue=[b.walkable[0]];for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p);if(seen.has(k)||!walk.has(k))continue;seen.add(k);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])queue.push([p[0]+dx,p[1],p[2]+dz]);}assert.equal(seen.size,walk.size);
});
