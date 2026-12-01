import test from 'node:test';
import assert from 'node:assert/strict';
import {reinforceHearthsServiceBearing} from '../src/building-pool/builder-b-hearths/session24-bearing.mjs';
import {getHearthsSession20Services} from '../src/building-pool/builder-b-hearths/session20-services.mjs';
import {getHearthsSession23Services} from '../src/building-pool/builder-b-hearths/session23-services.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i])),shift=(a,p)=>a.map((x,i)=>x+p[i%3]);
test('S24 actual fixture clearance for new service bearing cells only',()=>{let rows=[];for(const b of [getHearthsSession20Services()[0],getHearthsSession23Services()[0]]){const s=reinforceHearthsServiceBearing(b),boxes=s.effective.placements.slice(b.placements.length).map(p=>[...p.at,...p.at.map(v=>v+1)]);let n={id:b.id,collision:0,visible:0,mounts:0};for(const p of b.placements.filter(x=>x.asset.startsWith('pack4:'))){const q=pack4BuilderPlacement(p);for(const a of boxes){for(const bb of q.physical.collision){n.collision++;assert.ok(!overlap(a,shift(bb,p.at)));}for(const bb of q.physical.visible){n.visible++;assert.ok(!overlap(a,shift(bb.bounds,p.at)));}}if(q.supportAt){n.mounts++;assert.ok(b.placements.some(x=>x.at.join(',')===q.supportAt.join(',')));}}rows.push(n);}assert.deepEqual(rows,[{id:'r1:farm-barn:temperate:small:002',collision:13160,visible:15120,mounts:7},{id:'r1:stable:temperate:medium:001',collision:14388,visible:16104,mounts:5}]);});
