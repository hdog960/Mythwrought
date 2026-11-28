import test from 'node:test';
import assert from 'node:assert/strict';
import {getMasterBuilderSession10Research,MASTER_FINAL_RESEARCH_PLANS} from '../src/building-pool/master-builder/session10-research.mjs';
import {validateBlueprint,expectedIds,geometrySignature} from '../src/building-pool/roadmap-4b/schema.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
const fresh=getMasterBuilderSession10Research();
const expected=[[18718,4285,10,90,5,7,5755,71],[4451,786,6,26,3,4,1476,13],[9830,2022,8,55,4,4,3082,26]];
const dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
for(let i=0;i<fresh.length;i++)test('Master research institute rooms, windows, skywells and Pack4 '+fresh[i].id,()=>{
 const b=fresh[i],p=MASTER_FINAL_RESEARCH_PLANS[i],e=expected[i],v=new Map(b.cells.map(c=>[c.at.join(','),c])),nav=new Set(b.navigation.map(n=>n.at.join(',')));
 assert.ok(expectedIds().includes(b.id));assert.equal(validateBlueprint(b).physicalCells,e[0]);assert.equal(b.navigation.length,e[1]);assert.equal(b.spaces.length,e[2]);assert.equal(b.openings.filter(o=>o.kind==='window').length,e[3]);assert.equal(b.openings.filter(o=>o.kind!=='window').length,e[4]);assert.equal(b.cells.filter(c=>c.feature==='sealed-corner').length,e[5]);assert.equal(b.cells.filter(c=>c.role==='roof').length,e[6]);
 for(const o of b.openings.filter(o=>o.kind==='window')){const [x,y,z]=o.at,[dx,dz]=dirs[o.facing];assert.equal(v.get(o.at.join(',')).facing,o.facing);assert.ok(nav.has([x-dx,2,z-dz].join(',')));for(let j=0;j<8;j++)assert.ok(!v.has([x+dx,j,z+dz].join(',')));}
 let holes=0;for(const [cx,cz,rx,rz] of p.holes)for(let x=cx-rx;x<=cx+rx;x++)for(let z=cz-rz;z<=cz+rz;z++)if(((x-cx)/rx)**2+((z-cz)/rz)**2<=1.000001){holes++;for(let y=0;y<b.bounds[1];y++)assert.ok(!v.has([x,y,z].join(',')));}assert.equal(holes,e[7]);
 for(const cell of b.cells.filter(c=>c.asset.startsWith('pack4:'))){const q=pack4BuilderPlacement(cell);assert.ok(q.physical.hasRealPhysicalGeometry&&q.physical.visible.length&&q.physical.selection.length&&q.physical.collision.length);if(q.supportAt)assert.ok(v.has(q.supportAt.join(',')));assert.equal(q.productionPlacement,false);}
 assert.deepEqual([b.integrated,b.worldPlaced,b.creatorApproved],[false,false,false]);
});
test('research identities and geometry signatures distinct',()=>{assert.equal(new Set(fresh.map(x=>x.id)).size,3);assert.equal(new Set(fresh.map(geometrySignature)).size,3);});
