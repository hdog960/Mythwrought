import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession28Commerce} from '../src/building-pool/builder-c-bastions/session28-commerce.mjs';
import {SHOP_FAMILIES,getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {RESIDENTIAL_FAMILIES,getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {makePack5Fixture,orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
export function checkS28Pack5(assert){
 return getBuilderCSession28Commerce().map(bp=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v])),fixture=makePack5Fixture([...SHOP_FAMILIES,...RESIDENTIAL_FAMILIES]);let fixtures=0,colliderProbes=0;
 for(const v of bp.voxels.filter(v=>v.material.startsWith('pack5:'))){const at=[v.x,v.y,v.z],variant=v.material==='pack5:084'?'scholar-oak-stack':v.material==='pack5:086'?'ledger-service':'curio-arcade',d=v.material==='pack5:084'?getResidentialFurniture(v.material,variant):getShopFixture(v.material,variant);
 assert.equal(map.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');fixture.setSupport([v.x,v.y-1,v.z]);const q=fixture.place(v.material,at,0,variant);assert.ok(q.ok);assert.deepEqual(q.cells,[at]);fixtures++;
 for(const part of orientedParts(d,0))for(const b of part.collisionBoxes){assert.ok(fixture.collides(b.map((v,i)=>v+at[i%3]+part.cell[i%3])));colliderProbes++;}
 }const snapshot=fixture.snapshot();assert.ok(fixture.restore(snapshot));assert.deepEqual(fixture.snapshot(),snapshot);return {id:bp.id,fixtures,colliderProbes,snapshots:1};});
}
test('S28 actual Pack5 qualification',()=>assert.deepEqual(checkS28Pack5(assert),[{"id":"r2:market-square:enchanted-forest:large:02","fixtures":3,"colliderProbes":78,"snapshots":1},{"id":"r2:market-square:mountain:large:01","fixtures":3,"colliderProbes":78,"snapshots":1},{"id":"r2:theater:enchanted-forest:large:02","fixtures":2,"colliderProbes":52,"snapshots":1}]));
