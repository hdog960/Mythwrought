import test from 'node:test';
import assert from 'node:assert/strict';
import {getHearthsSession51FrostmaneSuccessor} from '../src/building-pool/builder-b-hearths/session51-frostmane-bearing.mjs';
import {auditHearthsServiceBearing} from '../src/building-pool/builder-b-hearths/session24-bearing.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
test('S51 Frostmane fixed exact residual closure with independent new-cell readback',()=>{
 const s=getHearthsSession51FrostmaneSuccessor(),b=s.original,e=s.effective;
 assert.equal(s.before.beyond5.length,12);assert.equal(s.before.unreachable.length,0);
 assert.equal(s.complete,true,'Frostmane closure is not qualified until this passes');
 assert.equal(s.quotaDelta,0);assert.deepEqual(e.placements.slice(0,b.placements.length),b.placements);
 assert.deepEqual(e.rooms,b.rooms);assert.deepEqual(e.portals,b.portals);
 const added=e.placements.slice(b.placements.length),keys=new Set(b.placements.map(p=>p.at.join(',')));
 assert.equal(added.length,111);assert.deepEqual(s.plans,[[53,17,41],[70,17,42],[48,10,58],[62,15,23],[41,15,35],[71,16,36],[4,19,45],[27,10,62],[45,11,63],[32,15,23]]);assert.equal(s.checks,77367);assert.equal(s.portalChecks,100);
 const boxes=b.placements.filter(p=>p.asset.startsWith('pack4:')).flatMap(p=>{const q=pack4BuilderPlacement(p);return [...q.physical.collision,...q.physical.visible.map(x=>x.bounds)].map(bb=>bb.map((v,i)=>v+p.at[i%3]));});
 for(const p of added){const k=p.at.join(',');assert.ok(!keys.has(k));keys.add(k);assert.equal(p.groundedPost,true);const bb=[...p.at,...p.at.map(v=>v+1)];for(const f of boxes)assert.ok(![0,1,2].every(i=>Math.min(bb[i+3],f[i+3])-Math.max(bb[i],f[i])>1e-7));}
 assert.equal(s.checks,added.length*boxes.length);assert.equal(s.portalChecks,s.plans.length*b.portals.length);
 const a=auditHearthsServiceBearing(e);assert.equal(a.unreachable.length+a.beyond5.length,0);assert.equal(a.groundedPosts,a.postCells);
 const walk=new Set(e.walkable.map(p=>p.join(','))),seen=new Set(),queue=[e.walkable[0]];for(let i=0;i<queue.length;i++){const p=queue[i],k=p.join(',');if(!walk.has(k)||seen.has(k))continue;seen.add(k);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])queue.push([p[0]+dx,p[1],p[2]+dz]);}assert.equal(seen.size,walk.size);
});
