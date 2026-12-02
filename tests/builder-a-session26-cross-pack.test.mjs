import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as p4 from '../src/block-packs/pack-4/builder-handoff.mjs';
import * as fx from '../src/block-packs/pack-5/fixture.mjs';
import * as shop from '../src/block-packs/pack-5/shop-workshop.mjs';
import * as workshop from '../src/block-packs/pack-5/workshop-fixtures.mjs';
import {getBuilderASession24} from '../src/building-pool/builder-a/session24-commerce.mjs';
import {session26FixtureChoices} from '../src/building-pool/builder-a/session26-fixture-choices.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../docs/building-pool/builder-a/'+p,import.meta.url),'utf8'));
function cross(a,b,p4,fx,shop){let comparisons=0,overlaps=[];const translate=(x,at)=>x.map((n,i)=>n+at[i%3]);for(let i of a.choices){let x=p4.pack4BuilderPlacement({at:i.at,asset:i.ref,candidateId:i.id,orientation:i.rotation}).physical.collision.map(b=>translate(b,i.at));for(let j of b.choices){let d=shop.SHOP_FIXTURES.find(x=>x.symbolicId===j.ref&&x.variant===j.variant),y=fx.orientedParts(d,j.rotation).flatMap(p=>p.collisionBoxes.map(b=>translate(b,p.cell.map((n,i)=>n+j.at[i]))));for(let u of x)for(let v of y){comparisons++;if([0,1,2].every(k=>u[k]<v[k+3]-1e-7&&u[k+3]>v[k]+1e-7))overlaps.push({a:i.at,b:j.at})}}}return {id:a.id,comparisons,overlaps}}
test('S26 Embercrust Frostvial actual Pack4/5 collision including workshop',()=>{const a=read('session25-pack4.json').rows,b=read('session25-pack1-2-5-entrances.json').rows;for(const bp of getBuilderASession24()){const choices=session26FixtureChoices(bp,b.find(x=>x.id===bp.id));assert.deepEqual(cross(a.find(x=>x.id===bp.id),{choices},p4,fx,{SHOP_FIXTURES:[...shop.SHOP_FIXTURES,...workshop.WORKSHOP_FIXTURES]}).overlaps,[]);}});
