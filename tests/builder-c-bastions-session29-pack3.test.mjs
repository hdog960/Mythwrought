import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession28Commerce} from '../src/building-pool/builder-c-bastions/session28-commerce.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
export function checkS28Pack3(assert){const roof=resolvePack3BuilderAsset('pack3:023',0);assert.ok(roof.shape.boxes.some(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]));return getBuilderCSession28Commerce().map(bp=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));let contacts=0;for(const v of bp.voxels.filter(v=>v.material==='pack3:023')){assert.equal(v.orientation,0);assert.equal(map.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');contacts++;}return {id:bp.id,contacts,boxes:contacts*roof.shape.boxes.length};});}
test('S28 actual Pack3 qualification',()=>assert.deepEqual(checkS28Pack3(assert),[{"id":"r2:market-square:enchanted-forest:large:02","contacts":4069,"boxes":36621},{"id":"r2:market-square:mountain:large:01","contacts":3762,"boxes":33858},{"id":"r2:theater:enchanted-forest:large:02","contacts":3695,"boxes":33255}]));
