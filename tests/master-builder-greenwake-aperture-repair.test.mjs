import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDistinctive4B} from '../src/building-pool/roadmap-4b/m2-distinctive.mjs';
import {validateBlueprint} from '../src/building-pool/roadmap-4b/schema.mjs';
import {getGreenwakeApertureRepair,GREENWAKE_ORIGINAL_PLAN,GREENWAKE_ORIGINAL_SOURCE} from '../src/building-pool/master-builder/greenwake-aperture-repair.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
test('Greenwake inherited source repair changes only defective aperture cells',()=>{
 const old=buildDistinctive4B(GREENWAKE_ORIGINAL_PLAN),b=getGreenwakeApertureRepair();
 assert.equal(b.id,GREENWAKE_ORIGINAL_SOURCE.id);assert.equal(b.id,old.id);assert.equal(b.cells.length,old.cells.length);
 assert.deepEqual(b.navigation,old.navigation);assert.deepEqual(b.spaces,old.spaces);assert.deepEqual(b.bounds,old.bounds);
 assert.deepEqual(b.openings.filter(o=>o.kind!=='window'),old.openings.filter(o=>o.kind!=='window'));
 let oriented=0,sealed=0;
 for(let i=0;i<old.cells.length;i++){const a=old.cells[i],c=b.cells[i];if(JSON.stringify(a)===JSON.stringify(c))continue;
 assert.equal(a.role,'window');assert.deepEqual(a.at,c.at);if(c.role==='wall'){assert.equal(c.feature,'sealed-corner');sealed++;}else{assert.equal(c.role,'window');assert.ok(a.facing!==c.facing);oriented++;}
 }
 assert.equal(oriented,25);assert.equal(sealed,4);assert.equal(old.openings.filter(o=>o.kind==='window').length,36);assert.equal(b.openings.filter(o=>o.kind==='window').length,32);
 assert.equal(validateBlueprint(b).physicalCells,b.cells.length);
});
test('Greenwake repair real Pack4 geometry and clear outward apertures',()=>{
 const b=getGreenwakeApertureRepair(),v=new Map(b.cells.map(c=>[c.at.join(','),c])),nav=new Set(b.navigation.map(n=>n.at.join(','))),dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
 for(const o of b.openings.filter(o=>o.kind==='window')){const [x,y,z]=o.at,[dx,dz]=dirs[o.facing];assert.equal(v.get(o.at.join(',')).facing,o.facing);assert.ok(nav.has([x-dx,2,z-dz].join(',')));for(let j=0;j<8;j++)assert.ok(!v.has([x+dx,j,z+dz].join(',')));}
 for(const cell of b.cells.filter(c=>c.asset.startsWith('pack4:'))){const q=pack4BuilderPlacement(cell);assert.ok(q.physical.hasRealPhysicalGeometry&&q.physical.visible.length&&q.physical.selection.length&&q.physical.collision.length);if(q.supportAt)assert.ok(v.has(q.supportAt.join(',')));assert.equal(q.productionPlacement,false);}
 assert.deepEqual([b.integrated,b.worldPlaced,b.creatorApproved],[false,false,false]);
});
