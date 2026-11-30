import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession29Commerce} from '../src/building-pool/builder-c-bastions/session29-commerce.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
export function checkS29Pack3(assert){const roof=resolvePack3BuilderAsset('pack3:023',0);assert.ok(roof.shape.boxes.some(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]));return getBuilderCSession29Commerce().map(bp=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));let contacts=0;for(const v of bp.voxels.filter(v=>v.material==='pack3:023')){assert.equal(v.orientation,0);assert.equal(map.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');contacts++;}return {id:bp.id,contacts,boxes:contacts*roof.shape.boxes.length};});}
test('S29 actual Pack3 qualification',()=>assert.deepEqual(checkS29Pack3(assert),[{"id":"r2:general-store:mountain:medium:02","contacts":1578,"boxes":14202},{"id":"r2:magic-shop:desert:small:02","contacts":991,"boxes":8919},{"id":"r2:pet-shop:snow:medium:04","contacts":1840,"boxes":16560}]));
