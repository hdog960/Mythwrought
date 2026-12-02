import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder6Session04Originals} from '../src/building-pool/builder-6/session04-bakeries.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
function qualifyPack3(rows, resolvePack3BuilderAsset, assert){const roof=resolvePack3BuilderAsset('pack3:023',0);assert.ok(roof.shape.boxes.some(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]));return rows.map(bp=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));let contacts=0;for(const v of bp.voxels.filter(v=>v.material==='pack3:023')){assert.equal(v.orientation,0);assert.equal(map.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');contacts++;}return {id:bp.id,contacts,boxes:contacts*roof.shape.boxes.length};});}
test('S04 bakery actual roof producers',()=>assert.deepEqual(qualifyPack3(getBuilder6Session04Originals(),resolvePack3BuilderAsset,assert),[{"id":"r2:bakery:temperate:large:05","contacts":4377,"boxes":39393},{"id":"r2:bakery:snow:large:03","contacts":5521,"boxes":49689}]));
