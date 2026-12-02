import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession24} from '../src/building-pool/builder-a/session24-commerce.mjs';
import {reinforceDeck} from '../src/building-pool/builder-a/session12-support-successors.mjs';
function checkBlueprint(bp,assert){
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]],k=(x,y,z)=>[x,y,z].join(','),g=(x,z)=>[x,z].join(',');
 const cells=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v]));assert(cells.size===bp.voxels.length,'duplicate cell');
 const walk=(x,z)=>cells.get(k(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!cells.has(k(x,y,z)));
 const entry=bp.openings.find(o=>o.type==='entrance');assert(walk(entry.x,entry.z),'entry blocked');
 const q=[[entry.x,entry.z]],seen=new Set([g(...q[0])]);for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of dirs){const nx=x+dx,nz=z+dz;if(walk(nx,nz)&&!seen.has(g(nx,nz))){seen.add(g(nx,nz));q.push([nx,nz]);}}}
 for(const v of bp.voxels){assert(v.x>=0&&v.x<bp.extents.x&&v.y>=0&&v.y<bp.extents.y&&v.z>=0&&v.z<bp.extents.z,'bounds');if(v.kind==='floor'){assert(cells.get(k(v.x,0,v.z))?.kind==='foundation','floor lacks foundation');assert(cells.get(k(v.x,6,v.z))?.kind==='roof','floor lacks roof');if(walk(v.x,v.z))assert(seen.has(g(v.x,v.z)),'unreachable clear floor');}if(v.kind==='fixture'||v.kind==='decor')assert(cells.get(k(v.x,1,v.z))?.kind==='floor','fixture lacks floor');if(v.kind==='roof'&&v.y===7)assert(cells.get(k(v.x,6,v.z))?.kind==='roof','ridge unsupported');if(v.kind==='window'){assert(cells.get(k(v.x,2,v.z))?.kind==='wall'&&cells.get(k(v.x,4,v.z))?.kind==='wall','window lacks sill or lintel');}}
 for(const o of bp.openings)if(o.type!=='window'){assert(walk(o.x,o.z),'opening blocked');assert(seen.has(g(o.x,o.z)),'unreachable opening');assert(cells.get(k(o.x,5,o.z))?.kind==='wall','opening lacks lintel');}
 for(const p of bp.sourceSupportAudits){for(let y=0;y<=6;y++)assert(cells.has(k(p.x,y,p.z)),'pier gap');}
 for(const r of bp.rooms){const target=bp.routeTargets.find(t=>t.name===r.name);assert(target&&seen.has(g(target.x,target.z)),'unreachable room');assert(target.x>=r.bounds.x0&&target.x<=r.bounds.x1&&target.z>=r.bounds.z0&&target.z<=r.bounds.z1,'room target out of bounds');}
 const solidQ=bp.voxels.filter(v=>v.y===0).map(v=>[v.x,v.y,v.z]),solidSeen=new Set(solidQ.map(p=>k(...p)));
 for(let i=0;i<solidQ.length;i++){const [x,y,z]=solidQ[i];for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const p=[x+dx,y+dy,z+dz],c=k(...p);if(cells.has(c)&&!solidSeen.has(c)){solidSeen.add(c);solidQ.push(p);}}}assert(solidSeen.size===cells.size,'disconnected occupied geometry');
 return {id:bp.id,cells:cells.size,walkable:seen.size,rooms:bp.rooms.length,windows:bp.openings.filter(o=>o.type==='window').length,doors:bp.openings.filter(o=>o.type!=='window').length,foundation:bp.voxels.filter(v=>v.kind==='foundation').length,piers:bp.sourceSupportAudits.length};
}





import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {checkAddedPierCollisions} from '../src/building-pool/builder-a/session14-pier-collisions.mjs';
import * as p4 from '../src/block-packs/pack-4/builder-handoff.mjs';
import * as fx from '../src/block-packs/pack-5/fixture.mjs';
import * as shop from '../src/block-packs/pack-5/shop-workshop.mjs';
import * as workshop from '../src/block-packs/pack-5/workshop-fixtures.mjs';
import {session26FixtureChoices} from '../src/building-pool/builder-a/session26-fixture-choices.mjs';
import {readFileSync} from 'node:fs';
const read=n=>JSON.parse(readFileSync(new URL('../docs/building-pool/builder-a/'+n,import.meta.url),'utf8'));
test('S26 bounded original-preserving supports and affected physical doors',()=>{for(const bp of getBuilderASession24()){const x=reinforceDeck(bp);assert.ok(x.posts.length>0&&x.afterMax<=x.beforeMax&&x.afterBeyondTarget<x.beforeBeyondTarget);const cells=new Map(x.blueprint.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));for(const v of bp.voxels)assert.deepEqual(cells.get([v.x,v.y,v.z].join(',')),v);for(const k of ['id','openings','rooms','routeTargets','circulation','features'])assert.deepEqual(x.blueprint[k],bp[k]);checkBlueprint(x.blueprint,(v,m)=>assert.ok(v,m));const d=planPairedEntrance(x.blueprint,p2,{radius:.28,height:1.78});assert.ok(d.openClear&&d.closedBlocks&&d.largestClosedProjectedGap<.56);const a=read('session25-pack4.json').rows.find(y=>y.id===bp.id),b=read('session25-pack1-2-5-entrances.json').rows.find(y=>y.id===bp.id);assert.deepEqual(checkAddedPierCollisions(x.posts,a.choices,session26FixtureChoices(bp,b),p4,fx,{SHOP_FIXTURES:[...shop.SHOP_FIXTURES,...workshop.WORKSHOP_FIXTURES]}).overlaps,[]);}});
