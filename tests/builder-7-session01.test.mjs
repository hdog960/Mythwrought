import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder7Services,correctBuilder7Service} from '../src/building-pool/builder-7/session01-service-successors.mjs';
import {getEn51Services} from '../src/building-pool/builder-d-enlightenment/en51-services.mjs';
import {getEn50Services} from '../src/building-pool/builder-d-enlightenment/en50-services.mjs';
import {furnishingShape,furnishingAsset,furnishingMountOffset} from '../src/block-packs/pack-4/furnishings.mjs';
test('Builder 7 same-ID corrections preserve source placement, routes, rooms and quota',()=>{
 const before=[...getEn51Services(),getEn50Services().find(b=>b.id==='r1:harbor-office:mountain:medium:003')],after=getBuilder7Services();
 assert.deepEqual(after.map(b=>b.id),before.map(b=>b.id));
 assert.deepEqual(after.map(b=>b.placements.length),[3990,3706,7601]);
 assert.deepEqual(after.map(b=>b.walkable.length),[690,698,1699]);
 assert.deepEqual(after.slice(0,2).map(b=>b.builder7Correction.changes.length),[3,4]);
 for(let i=0;i<after.length;i++){const b=after[i],p=before[i];assert.deepEqual(b.placements.map(v=>v.at),p.placements.map(v=>v.at));assert.deepEqual(b.walkable,p.walkable);assert.deepEqual(b.rooms,p.rooms);assert.deepEqual(b.portals,p.portals);assert.equal(b.worldPlacement,false);assert.equal(b.liveIntegration,false);
 const cells=new Map(b.placements.map(v=>[v.at.join(','),v]));
 for(const v of b.placements.filter(v=>v.role==='furnishing'&&v.asset.startsWith('pack4:'))){const id=113+Number(v.asset.split(':')[1]);assert.ok(furnishingShape(id,0).collision.length);assert.deepEqual(furnishingMountOffset(id,0),[0,-1,0]);assert.ok(cells.has([v.at[0],v.at[1]-1,v.at[2]].join(',')));if(/seat|bench/.test(v.label)&&!v.label.includes('workbench'))assert.equal(furnishingAsset(id).key,'carved-bench');if(/table|desk|workbench/.test(v.label))assert.equal(furnishingAsset(id).key,'traveler-table');}
 }
 assert.throws(()=>correctBuilder7Service(getEn50Services()[0]),/outside Builder 7/);
});
