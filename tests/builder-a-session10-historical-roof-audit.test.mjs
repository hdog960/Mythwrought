import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession02} from '../src/building-pool/builder-a/session02-commerce.mjs';
import {getBuilderASession03} from '../src/building-pool/builder-a/session03-commerce.mjs';
import {getBuilderASession04} from '../src/building-pool/builder-a/session04-commerce.mjs';
import * as p3 from '../src/builder-assets/pack3.mjs';
function auditRoof(bp,p3){const roof=bp.voxels.filter(v=>v.kind==="roof"),base=new Map(roof.filter(v=>v.y===6).map(v=>[[v.x,v.z].join(','),v]));let bad=[],contacts=0;for(const v of roof.filter(v=>v.y===7)){const b=base.get([v.x,v.z].join(','));if(!b)throw Error("missing original base roof");const a=p3.resolvePack3BuilderAsset(b.material,0).shape.boxes,top=p3.resolvePack3BuilderAsset(v.material,0).shape.boxes;if(!a.some(x=>x[4]===1&&top.some(y=>y[1]===0&&x[0]<y[3]&&x[3]>y[0]&&x[2]<y[5]&&x[5]>y[2])))bad.push([v.x,v.y,v.z]);else contacts++;}return {id:bp.id,ridges:roof.filter(v=>v.y===7).length,unsupported:bad.length,contacts,coordinates:bad};}
test('S10 historical source roof defect baseline (not acceptance)',()=>{const rows=[...getBuilderASession02(),...getBuilderASession03(),...getBuilderASession04()].filter(b=>b.id!=='r2:bookshop:desert:small:04').map(b=>auditRoof(b,p3));assert.deepEqual(rows.map(r=>[r.id,r.unsupported,r.contacts]),[["r2:tailor:snow:small:03",23,0],["r2:jeweler:desert:medium:03",73,0],["r2:bookshop:snow:medium:02",73,0],["r2:market-square:desert:medium:03",89,0],["r2:butcher:enchanted-forest:medium:01",61,0]]);});
