import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession14NextCohort} from '../src/building-pool/builder-b-hearths/session14-support.mjs';
import {getHearthsSession19SupportCohort,auditHearthsSession19SupportCohort} from '../src/building-pool/builder-b-hearths/session19-support.mjs';
import {getHearthsSession19HoneybrookFixtureSuccessor} from '../src/building-pool/builder-b-hearths/session19-fixture.mjs';
import {getHearthsSession18AppletwistFixtureSuccessor} from '../src/building-pool/builder-b-hearths/session18-fixture.mjs';
import {auditHearthsLintels,effectiveHearthsStatic} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {buildHearthsDoorSuccessor,hearthsDoorBoxes,hearthsDoorCrossingSweep} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
test('S19 S14-next residual continuation exact sixteen pier locations and individual clearance',()=>{
 const old=getHearthsSession14NextCohort(),next=getHearthsSession19SupportCohort();assert.deepEqual(next.map(s=>s.before.beyond5),[176,86]);assert.deepEqual(next.map(s=>s.after.beyond5),[64,15]);
 assert.deepEqual(next.map(s=>s.newPiers),[[[7,54],[10,58],[19,8],[27,24],[27,39],[33,23],[33,38],[45,58]],[[47,19],[61,19],[62,33],[68,19],[6,6],[15,6],[20,7],[26,32]]]);
 for(let i=0;i<next.length;i++){const s=next[i],p=old[i];assert.ok(validateBlueprint(s.effective));assert.equal(s.id,p.id);assert.equal(s.quotaDelta,0);assert.equal(s.effective.placements.length-p.effective.placements.length,3*s.newPiers.length);assert.equal(s.effective.walkable.length,p.effective.walkable.length-s.newPiers.length);assert.equal(s.before.deck,s.after.deck);assert.ok(auditHearthsLintels(s).every(x=>x.lintel&&x.left&&x.right));assert.deepEqual(s.effective.placements.slice(0,p.effective.placements.length),p.effective.placements);}
 const a=auditHearthsSession19SupportCohort();assert.ok(a.every(x=>!x.collisions.length));const sum=k=>a.reduce((n,x)=>n+x.counts[k],0);
 assert.equal(sum('pierCells'),48);assert.equal(sum('collisionComparisons'),21096);assert.equal(sum('visibleComparisons'),22512);assert.equal(sum('doorComparisons'),5184);assert.equal(sum('sweepComparisons'),432);assert.equal(sum('adjacentBodyComparisons'),375);
});
const key=p=>p.join(','),shift=(a,p)=>a.map((x,i)=>x+p[i%3]),overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
test('S19 affected Appletwist and Honeybrook relocated fixture-to-fixture and paired-door clearance',()=>{
 const rows=[getHearthsSession18AppletwistFixtureSuccessor(),getHearthsSession19HoneybrookFixtureSuccessor()];
 assert.deepEqual(rows.map(s=>s.supportAt),[[40,1,12],[39,1,9]]);let count=[0,0,0,0,0];
 for(const s of rows){const b=s.effective;assert.ok(validateBlueprint(b));assert.equal(b.placements.length,s.original.placements.length);assert.equal(b.walkable.length,s.original.walkable.length);const changed=b.placements.find(p=>key(p.at)===key(s.to)),m=pack4BuilderPlacement(changed).physical;
 const walk=new Set(b.walkable.map(key)),seen=new Set(),queue=[b.walkable[0]];for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p);if(seen.has(k)||!walk.has(k))continue;seen.add(k);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])queue.push([p[0]+dx,p[1],p[2]+dz]);}assert.equal(seen.size,walk.size);
 for(const p of b.placements.filter(p=>p.asset.startsWith('pack4:')&&p!==changed)){const q=pack4BuilderPlacement(p).physical;for(const [i,aa,bb] of [[0,m.collision,q.collision],[1,m.visible.map(x=>x.bounds),q.visible.map(x=>x.bounds)]])for(const a of aa)for(const z of bb){count[i]++;assert.ok(!overlap(shift(a,s.to),shift(z,p.at)));}}
 const doors=buildHearthsDoorSuccessor(b);assert.ok(validateBlueprint(effectiveHearthsStatic(doors)));const box=[...s.to,...s.to.map(x=>x+1)];
 for(const d of doors.doors){for(const z of [...hearthsDoorBoxes(d,true),...hearthsDoorBoxes(d,false)]){count[2]++;assert.ok(!overlap(box,z));}count[3]++;assert.ok(!overlap(box,hearthsDoorCrossingSweep(d)));}
 for(const p of b.footprintReservations)for(const z of [p.anchor,...p.extraCells]){count[4]++;assert.ok(!overlap(box,[...z,...z.map(x=>x+1)]));}}
 assert.deepEqual(count,[4693,8232,216,18,6]);
});
