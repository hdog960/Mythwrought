import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession21Commerce} from '../src/building-pool/builder-c-bastions/session21-commerce.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
export function checkS21Pack3(assert){const roof=resolvePack3BuilderAsset('pack3:023',0);assert.ok(roof.shape.boxes.some(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]));return getBuilderCSession21Commerce().map(bp=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));let contacts=0;for(const v of bp.voxels.filter(v=>v.material==='pack3:023')){assert.equal(v.orientation,0);assert.equal(map.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');contacts++;}return {id:bp.id,contacts,boxes:contacts*roof.shape.boxes.length};});}
test('S21 actual Pack3 qualification',()=>assert.deepEqual(checkS21Pack3(assert),[{"id":"r2:jeweler:mountain:small:03","contacts":1040,"boxes":9360},{"id":"r2:butcher:enchanted-forest:small:04","contacts":1186,"boxes":10674}]));
