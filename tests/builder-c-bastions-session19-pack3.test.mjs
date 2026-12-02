import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession18Commerce} from '../src/building-pool/builder-c-bastions/session18-commerce.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
export function checkS18Pack3(assert){const roof=resolvePack3BuilderAsset('pack3:023',0);assert.ok(roof.shape.boxes.some(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]));return getBuilderCSession18Commerce().map(bp=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));let contacts=0;for(const v of bp.voxels.filter(v=>v.material==='pack3:023')){assert.equal(v.orientation,0);assert.equal(map.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');contacts++;}return {id:bp.id,contacts,boxes:contacts*roof.shape.boxes.length};});}
test('S18 actual Pack3 north-cover deck contact and box inventory',()=>assert.deepEqual(checkS18Pack3(assert),[{"id":"r2:butcher:mountain:small:03","contacts":948,"boxes":8532},{"id":"r2:jeweler:enchanted-forest:medium:03","contacts":2165,"boxes":19485}]));
