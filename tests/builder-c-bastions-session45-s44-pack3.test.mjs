import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuilderCSession44Commerce} from '../src/building-pool/builder-c-bastions/session44-commerce.mjs';
import {resolvePack3BuilderAsset} from '../src/builder-assets/pack3.mjs';
export function qualifyPack3(rows, resolvePack3BuilderAsset, assert){const roof=resolvePack3BuilderAsset('pack3:023',0);assert.ok(roof.shape.boxes.some(b=>b[1]===0&&b[3]>b[0]&&b[5]>b[2]));return rows.map(bp=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v]));let contacts=0;for(const v of bp.voxels.filter(v=>v.material==='pack3:023')){assert.equal(v.orientation,0);assert.equal(map.get([v.x,v.y-1,v.z].join(','))?.material,'pack2:013');contacts++;}return {id:bp.id,contacts,boxes:contacts*roof.shape.boxes.length};});}
test('S44 actual Pack3 producer',()=>assert.deepEqual(qualifyPack3(getBuilderCSession44Commerce(),resolvePack3BuilderAsset,assert),JSON.parse(readFileSync(new URL('../docs/building-pool/builder-c-bastions/session45-s44-pack3.json',import.meta.url),'utf8')).results));
