import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession08EffectiveWalls} from '../src/building-pool/builder-c-bastions/session8-pillar-footings.mjs';
import {CORE_MASONRY} from '../src/block-packs/pack-1/core-masonry.mjs';
import {stoneShapeDescriptor} from '../src/block-packs/pack-1/stone-shapes.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
test('S08 full-cube footing direct pillar-base contacts',()=>{const full=CORE_MASONRY.find(m=>m.roster===2).shape.boxes;assert.ok(full.some(b=>b.join(',')==='0,0,0,1,1,1'));assert.ok(stoneShapeDescriptor(15,{rotation:0}).boxes.every(b=>b[4]<1));let count=0;for(const b of getBuilderCSession08EffectiveWalls()){const map=new Map(b.modules.flatMap(m=>m.cells.map(c=>[c.slice(0,3).join(','),c])));for(const c of b.footingSuccessor.columns){const [x,y,z]=c.at;assert.equal(map.get(c.at.join(','))[3],'pack1:002');const upper=map.get([x,y+1,z].join(','))[3];const boxes=upper==='pack2:013'?resolvePack2BuilderAsset(upper,0).shape.boxes:upper==='pack1:010'?stoneShapeDescriptor(18,{rotation:0}).boxes:[];assert.ok(boxes.some(q=>q[1]===0&&(q[3]-q[0])*(q[5]-q[2])>0));assert.ok(c.lowerOccupiedDepth>0);count++;}}assert.equal(count,32);});
