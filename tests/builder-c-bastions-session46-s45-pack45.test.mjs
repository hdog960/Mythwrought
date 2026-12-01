import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuilderCSession45Commerce} from '../src/building-pool/builder-c-bastions/session45-commerce.mjs';
import * as p4 from '../src/block-packs/pack-4/builder-handoff.mjs';
import * as p5 from '../src/block-packs/pack-5/fixture.mjs';
import * as shop from '../src/block-packs/pack-5/shop-workshop.mjs';
import * as residential from '../src/block-packs/pack-5/residential-furnishings.mjs';
export function qualifyPack45(rows, p4, p5, shop, residential, assert) {
return rows.map(bp=>{const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);const q=p4.resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});assert.ok(q.allMountsSupported);const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v])),fixture=p5.makePack5Fixture([...shop.SHOP_FAMILIES,...residential.RESIDENTIAL_FAMILIES]);let fixtures=0,colliderProbes=0;
for(const v of bp.voxels.filter(v=>v.material.startsWith('pack5:'))){const at=[v.x,v.y,v.z],variant=v.material==='pack5:084'?'scholar-oak-stack':v.material==='pack5:086'?'ledger-service':'curio-arcade',d=v.material==='pack5:084'?residential.getResidentialFurniture(v.material,variant):shop.getShopFixture(v.material,variant);assert.equal(map.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');fixture.setSupport([v.x,v.y-1,v.z]);const placed=fixture.place(v.material,at,v.orientation??0,variant);assert.ok(placed.ok);assert.deepEqual(placed.cells,[at]);fixtures++;for(const part of p5.orientedParts(d,v.orientation??0))for(const b of part.collisionBoxes){assert.ok(fixture.collides(b.map((v,i)=>v+at[i%3]+part.cell[i%3])));colliderProbes++;}}
const snapshot=fixture.snapshot();assert.ok(fixture.restore(snapshot));assert.deepEqual(fixture.snapshot(),snapshot);return {id:bp.id,pack4:{mounts:q.resolvedCount,boxes:q.placements.reduce((n,v)=>n+v.physical.collision.length,0),orientationReview:q.orientationReviewCount},pack5:{fixtures,colliderProbes,snapshots:1}};});}
test('S45 actual pack4 and pack5 producers',()=>assert.deepEqual(qualifyPack45(getBuilderCSession45Commerce(),p4,p5,shop,residential,assert),JSON.parse(readFileSync(new URL('../docs/building-pool/builder-c-bastions/session46-s45-pack45.json',import.meta.url),'utf8')).results));
