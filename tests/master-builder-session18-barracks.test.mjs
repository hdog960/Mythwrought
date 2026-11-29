import test from 'node:test';
import assert from 'node:assert/strict';
import {getMasterSession18Barracks,MASTER_SMALL_BARRACKS_PLANS} from '../src/building-pool/master-builder/session18-barracks.mjs';
import {validateBlueprint,geometryFingerprint} from '../src/building-pool/roadmap-3b/contract.mjs';
import {ASSET_CATALOG} from '../src/building-pool/roadmap-3b/assets.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
const fresh=getMasterSession18Barracks(),expected=[[12157,2278,5,97,52],[12080,2397,5,111,56],[13493,2532,5,116,48]],dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(let i=0;i<fresh.length;i++)test('Original small barracks physical source '+fresh[i].id,()=>{
 const b=fresh[i],p=MASTER_SMALL_BARRACKS_PLANS[i],e=expected[i],cells=b.modules.flatMap(m=>m.cells),occupied=new Set(cells.map(c=>c.slice(0,3).join(','))),ground=b.modules.find(m=>m.role==='foundation').cells;
 validateBlueprint(b,ASSET_CATALOG);assert.equal(cells.length,e[0]);assert.equal(occupied.size,e[0]);assert.equal(ground.length,e[1]);assert.equal(b.spaces.length,e[2]);assert.equal(b.architecture.actualRemovedCourtyardCells,e[3]);assert.equal(b.modules.find(m=>m.role==='roof-watch-spur').cells.length,e[4]);
 // Real two-wide bridge and room clearances have continuous ground and headroom.
 for(const c of b.clearances)for(let x=c.x;x<c.x+c.width;x++)for(let z=c.z;z<c.z+c.depth;z++){assert.ok(occupied.has([x,1,z].join(',')));for(let y=c.y;y<c.y+c.height;y++)assert.ok(!occupied.has([x,y,z].join(',')));}
 for(const [a,b0,c,d] of p.voids)for(let x=a;x<=b0;x++)for(let z=c;z<=d;z++)for(let y=0;y<20;y++)assert.ok(!occupied.has([x,y,z].join(',')));
 // Every structural cell is face-connected to the ground; no detached roof masses.
 const visited=new Set(),queue=ground.map(c=>c.slice(0,3));for(const v of queue)visited.add(v.join(','));
 for(let j=0;j<queue.length;j++){const v=queue[j];for(const d of dirs){const q=v.map((x,k)=>x+d[k]),key=q.join(',');if(occupied.has(key)&&!visited.has(key)){visited.add(key);queue.push(q);}}}
 assert.equal(visited.size,occupied.size);
 // The foundation itself is connected, not merely multiple independently supported islands.
 const g=new Set(ground.map(c=>[c[0],c[2]].join(','))),gq=[[ground[0][0],ground[0][2]]],gs=new Set([gq[0].join(',')]);for(let j=0;j<gq.length;j++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=[gq[j][0]+dx,gq[j][1]+dz],k=q.join(',');if(g.has(k)&&!gs.has(k)){gs.add(k);gq.push(q);}}assert.equal(gs.size,g.size);
 const pack=resolvePack4BuilderBlueprint(b,{fixedSupportCells:cells.map(c=>c.slice(0,3)),requireSupport:true});assert.equal(pack.resolvedCount,4);assert.ok(pack.allMountsSupported);for(const q of pack.placements){assert.ok(q.physical.visible.length&&q.physical.selection.length&&q.physical.collision.length);assert.equal(q.productionPlacement,false);}
 assert.equal(b.activated,false);assert.equal(b.architecture.worldPlaced,false);assert.equal(b.architecture.creatorApproved,false);
});
test('Master small barracks geometry and canonical identities differ',()=>{for(let i=0;i<fresh.length;i++)for(let j=0;j<i;j++){assert.ok(fresh[i].id!==fresh[j].id);assert.ok(geometryFingerprint(fresh[i])!==geometryFingerprint(fresh[j]));}});
