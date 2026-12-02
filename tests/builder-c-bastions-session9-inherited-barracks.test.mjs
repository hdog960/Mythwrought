import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession09InheritedRepairs} from '../src/building-pool/builder-c-bastions/session9-inherited-barracks.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
test('S09 inherited stacked roof direct bearing',()=>{let n=0;const oak=resolvePack2BuilderAsset('pack2:013',0).shape.boxes;assert.ok(oak.some(b=>b.join(',')==='0,0,0,1,1,1'));for(const bp of getBuilderCSession09InheritedRepairs()){const map=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[c.slice(0,3).join(','),c])));for(const [x,y,z] of bp.roofSuccessor.contacts){const lower=map.get([x,y-1,z].join(',')),upper=map.get([x,y,z].join(','));assert.equal(lower[3],'pack2:013');const boxes=upper[3]==='pack2:013'?oak:resolvePack3BuilderAsset(upper[3],0).shape.boxes;assert.ok(boxes.some(b=>b[1]===0&&(b[3]-b[0])*(b[5]-b[2])>0));n++;}assert.equal(bp.roofSuccessor.quotaDelta,0);}assert.equal(n,2821);});
