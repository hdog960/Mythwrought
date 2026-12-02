import test from 'node:test';
import assert from 'node:assert/strict';
import {getMasterSession30Gatehouses,MASTER_GATEHOUSE_PLANS} from '../src/building-pool/master-builder/session30-gatehouses.mjs';
import {validateBlueprint} from '../src/building-pool/roadmap-3b/contract.mjs';
import {ASSET_CATALOG} from '../src/building-pool/roadmap-3b/assets.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
const bs=getMasterSession30Gatehouses();
for(let i=0;i<bs.length;i++)test('Actual gatehouse through-route, stair treads, upper deck and physical support '+bs[i].id,()=>{
 const b=bs[i],p=MASTER_GATEHOUSE_PLANS[i],cells=b.modules.flatMap(m=>m.cells),occ=new Set(cells.map(c=>c.slice(0,3).join(','))),g=b.modules.find(m=>m.role==='foundation').cells,K=(x,y,z)=>[x,y,z].join(',');
 validateBlueprint(b,ASSET_CATALOG);assert.equal(occ.size,cells.length);assert.equal(b.openings.length,2);assert.equal(b.openings[0].z,p.d-1);assert.equal(b.openings[1].z,0);assert.ok(b.navigation.edges.some(e=>e.from==='upper-lookout'&&e.to==='wing-lookout'));
 for(const c of b.clearances)for(let x=c.x;x<c.x+c.width;x++)for(let z=c.z;z<c.z+c.depth;z++){assert.ok(occ.has(K(x,c.y-1,z)));for(let y=c.y;y<c.y+c.height;y++)assert.ok(!occ.has(K(x,y,z)));}
 assert.equal(b.modules.find(m=>m.role==='stair').cells.length,p.steps*2);
 for(let j=0;j<p.steps;j++)for(let x=p.run;x<p.run+2;x++)for(let y=0;y<=j+1;y++)assert.ok(occ.has(K(x,y,p.start+j)));
 const queue=[g[0].slice(0,3)],seen=new Set([queue[0].join(',')]);for(let j=0;j<queue.length;j++)for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const v=queue[j].map((x,k)=>x+d[k]),k=v.join(',');if(occ.has(k)&&!seen.has(k)){seen.add(k);queue.push(v);}}assert.equal(seen.size,occ.size);
 const pack=resolvePack4BuilderBlueprint(b,{fixedSupportCells:cells.map(c=>c.slice(0,3)),requireSupport:true});assert.equal(pack.resolvedCount,1);assert.ok(pack.allMountsSupported);assert.equal(b.activated,false);
});