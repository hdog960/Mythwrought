import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder6Session03Originals} from '../src/building-pool/builder-6/session03-commerce.mjs';
import * as p4 from '../src/block-packs/pack-4/builder-handoff.mjs';
import * as p5 from '../src/block-packs/pack-5/fixture.mjs';
import * as shop from '../src/block-packs/pack-5/shop-workshop.mjs';
import * as work from '../src/block-packs/pack-5/workshop-fixtures.mjs';
export function qualifyBakeries(rows,p4,p5,shop,work,assert){
return rows.map(bp=>{const key=(x,y,z)=>[x,y,z].join(','),map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]),q=p4.resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});assert.ok(q.allMountsSupported);
const fixture=p5.makePack5Fixture([...shop.SHOP_FAMILIES,...work.WORKSHOP_FAMILIES]);let fixtures=0,colliderProbes=0,ovenCount=0,ovenCells=0;
for(const v of bp.voxels.filter(v=>v.material.startsWith('pack5:'))){const at=[v.x,v.y,v.z],oven=v.material==='pack5:090',variant=oven?'ashstone-bake-oven':v.material==='pack5:086'?'ledger-service':'curio-arcade',d=oven?work.getWorkshopFixture(v.material,variant):shop.getShopFixture(v.material,variant),parts=p5.orientedParts(d,v.orientation??0);
for(const part of parts){const cell=part.cell.map((n,i)=>n+at[i]);assert.equal(map.get(key(cell[0],cell[1]-1,cell[2]))?.material,'pack2:013');fixture.setSupport([cell[0],cell[1]-1,cell[2]]);if(cell.some((n,i)=>n!==at[i]))assert.ok(!map.has(key(...cell)));}
const placed=fixture.place(v.material,at,v.orientation??0,variant);assert.ok(placed.ok);assert.deepEqual(placed.cells.map(c=>c.join(',')).sort(),parts.map(p=>p.cell.map((n,i)=>n+at[i]).join(',')).sort());fixtures++;
if(oven){ovenCount++;ovenCells+=placed.cells.length;}
for(const part of parts)for(const b of part.collisionBoxes){assert.ok(fixture.collides(b.map((n,i)=>n+at[i%3]+part.cell[i%3])));colliderProbes++;}}
const snapshot=fixture.snapshot();assert.ok(fixture.restore(snapshot));assert.deepEqual(fixture.snapshot(),snapshot);return {id:bp.id,pack4:{mounts:q.resolvedCount,boxes:q.placements.reduce((n,v)=>n+v.physical.collision.length,0),orientationReview:q.orientationReviewCount},pack5:{fixtures,colliderProbes,ovenCount,ovenCells,snapshots:1}};});}

test('S03 commerce actual Pack4/5 including specialist ovens',()=>assert.deepEqual(qualifyBakeries(getBuilder6Session03Originals(),p4,p5,shop,work,assert),[{"id":"r2:bakery:desert:large:04","pack4":{"mounts":79,"boxes":532,"orientationReview":11},"pack5":{"fixtures":5,"colliderProbes":114,"ovenCount":2,"ovenCells":2,"snapshots":1}},{"id":"r2:potion-shop:temperate:large:05","pack4":{"mounts":90,"boxes":645,"orientationReview":15},"pack5":{"fixtures":5,"colliderProbes":130,"ovenCount":0,"ovenCells":0,"snapshots":1}}]));
