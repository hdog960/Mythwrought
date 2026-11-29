import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDistinctive4B} from '../src/building-pool/roadmap-4b/m2-distinctive.mjs';
import {validateBlueprint} from '../src/building-pool/roadmap-4b/schema.mjs';
import {getMasterWave9RemainingApertureRepairs,D_WAVE9_REMAINING_REPAIR_PLANS} from '../src/building-pool/master-builder/session28-wave9-aperture-repairs.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
const expected=[[88,86,63,2],[97,92,70,5],[82,77,56,5],[80,78,60,2]];
const repairs=getMasterWave9RemainingApertureRepairs(),dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
for(let i=0;i<repairs.length;i++)test('Protected D wave9 aperture repair '+repairs[i].id,()=>{
 const old=buildDistinctive4B(D_WAVE9_REMAINING_REPAIR_PLANS[i]),b=repairs[i],e=expected[i];
 assert.equal(b.id,old.id);assert.equal(b.cells.length,old.cells.length);assert.deepEqual(b.navigation,old.navigation);assert.deepEqual(b.spaces,old.spaces);assert.deepEqual(b.bounds,old.bounds);assert.deepEqual(b.openings.filter(o=>o.kind!=='window'),old.openings.filter(o=>o.kind!=='window'));
 let oriented=0,sealed=0;for(let j=0;j<old.cells.length;j++){const a=old.cells[j],c=b.cells[j];if(JSON.stringify(a)===JSON.stringify(c))continue;assert.equal(a.role,'window');assert.deepEqual(a.at,c.at);if(c.role==='wall'){assert.equal(c.feature,'sealed-corner');sealed++;}else{assert.equal(c.role,'window');assert.ok(a.facing!==c.facing);oriented++;}}
 assert.equal(oriented,e[2]);assert.equal(sealed,e[3]);assert.equal(old.openings.filter(o=>o.kind==='window').length,e[0]);assert.equal(b.openings.filter(o=>o.kind==='window').length,e[1]);assert.equal(validateBlueprint(b).physicalCells,b.cells.length);
 const v=new Map(b.cells.map(c=>[c.at.join(','),c])),nav=new Set(b.navigation.map(n=>n.at.join(',')));
 for(const o of b.openings.filter(o=>o.kind==='window')){const [x,y,z]=o.at,[dx,dz]=dirs[o.facing];assert.equal(v.get(o.at.join(',')).facing,o.facing);assert.ok(nav.has([x-dx,2,z-dz].join(',')));for(let j=0;j<8;j++)assert.ok(!v.has([x+dx,j,z+dz].join(',')));}
 for(const cell of b.cells.filter(c=>c.asset.startsWith('pack4:'))){const q=pack4BuilderPlacement(cell);assert.ok(q.physical.hasRealPhysicalGeometry&&q.physical.visible.length&&q.physical.selection.length&&q.physical.collision.length);if(q.supportAt)assert.ok(v.has(q.supportAt.join(',')));assert.equal(q.productionPlacement,false);}
 assert.deepEqual([b.integrated,b.worldPlaced,b.creatorApproved],[false,false,false]);
});
