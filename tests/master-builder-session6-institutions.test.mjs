import test from 'node:test';
import assert from 'node:assert/strict';
import {getMasterBuilderSession6Institutions,MASTER_INSTITUTION_PLANS} from '../src/building-pool/master-builder/session6-institutions.mjs';
import {validateBlueprint,expectedIds,geometrySignature} from '../src/building-pool/roadmap-4b/schema.mjs';
const fresh=getMasterBuilderSession6Institutions();
const expected=[{"id":"r4:schoolhouse:snow:medium:04","cells":6827,"walk":1243,"rooms":7,"windows":49,"doors":3,"roof":2135,"comparisons":38,"max":0.4380415944540728},{"id":"r4:magical-research-institute:mountain:small:03","cells":4768,"walk":847,"rooms":6,"windows":28,"doors":3,"roof":1562,"comparisons":36,"max":0.4144449830344159},{"id":"r4:arcane-academy:temperate:small:03","cells":6999,"walk":1308,"rooms":7,"windows":48,"doors":3,"roof":2204,"comparisons":34,"max":0.6253883710608078}];
const dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
for(let i=0;i<fresh.length;i++)test('Master 4B original reachable rooms and physical apertures '+fresh[i].id,()=>{
 const b=fresh[i],p=MASTER_INSTITUTION_PLANS[i],e=expected[i],v=new Map(b.cells.map(c=>[c.at.join(','),c])),nav=new Set(b.navigation.map(n=>n.at.join(',')));
 assert.ok(expectedIds().includes(b.id));assert.equal(validateBlueprint(b).physicalCells,e.cells);assert.equal(b.navigation.length,e.walk);assert.equal(b.spaces.length,e.rooms);assert.equal(b.openings.filter(o=>o.kind==='window').length,e.windows);assert.equal(b.openings.filter(o=>o.kind!=='window').length,e.doors);
 for(const o of b.openings.filter(o=>o.kind==='window')){const [x,y,z]=o.at,[dx,dz]=dirs[o.facing];assert.equal(v.get(o.at.join(',')).facing,o.facing);assert.ok(nav.has([x-dx,2,z-dz].join(',')));for(let j=0;j<8;j++)assert.ok(!v.has([x+dx,j,z+dz].join(',')));}
 for(const [cx,cz,rx,rz] of p.holes)for(let x=cx-rx;x<=cx+rx;x++)for(let z=cz-rz;z<=cz+rz;z++)if(((x-cx)/rx)**2+((z-cz)/rz)**2<=1.000001)for(let y=0;y<b.bounds[1];y++)assert.ok(!v.has([x,y,z].join(',')));
 assert.deepEqual([b.integrated,b.worldPlaced,b.creatorApproved],[false,false,false]);
});
test('three original canonical institution IDs and signatures are distinct',()=>{assert.equal(new Set(fresh.map(x=>x.id)).size,3);assert.equal(new Set(fresh.map(geometrySignature)).size,3);});
