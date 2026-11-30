import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession07EffectiveWalls} from '../src/building-pool/builder-c-bastions/session7-pillar-contacts.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
import {stoneShapeDescriptor} from '../src/block-packs/pack-1/stone-shapes.mjs';
test('S07 pillar top bearing contacts',()=>{let contacts=0,changes=0;const oak=resolvePack2BuilderAsset('pack2:013',0).shape.boxes;assert.ok(oak.some(b=>b.join(',')==='0,0,0,1,1,1'));for(const b of getBuilderCSession07EffectiveWalls()){changes+=b.pillarSuccessor.replacedCells;const map=new Map(b.modules.flatMap(m=>m.cells.map(c=>[c.slice(0,3).join(','),c])));for(const m of b.modules.filter(m=>/^(second-)?shelter-roof$/.test(m.role)))for(const [x,y,z,ref] of m.cells){const lower=map.get([x,y-1,z].join(','));if(!lower)continue;assert.equal(ref,'pack2:013');const boxes=lower[3]==='pack2:013'?oak:lower[3]==='pack1:010'?stoneShapeDescriptor(18,{rotation:0}).boxes:[];assert.ok(boxes.some(q=>q[4]===1&&(q[3]-q[0])*(q[5]-q[2])>0));contacts++;}}assert.equal(changes,48);assert.equal(contacts,32);});
