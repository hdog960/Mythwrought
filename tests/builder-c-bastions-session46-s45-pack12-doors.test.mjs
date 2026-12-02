import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuilderCSession45Commerce,SPECS} from '../src/building-pool/builder-c-bastions/session45-commerce.mjs';
import {CORE_MASONRY} from '../src/block-packs/pack-1/core-masonry.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs,transitionPair} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
export function qualifyPack12(rows,specs,CORE_MASONRY,p2,planBuilderCExteriorDoorOverlay,planInteriorPairs,transitionPair,assert){
const full=b=>b.some(v=>v.join(',')==='0,0,0,1,1,1');assert.ok(full(CORE_MASONRY.find(x=>x.roster===2).shape.boxes));assert.ok(full(p2.resolvePack2BuilderAsset('pack2:013',0).shape.boxes));
return rows.map((bp,i)=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v])),m={id:bp.id,foundations:0,oak:0,deckWall:0,wallOak:0,spans:0,other:0};
for(const v of bp.voxels.filter(v=>v.material==='pack2:013')){m.oak++;const below=map.get([v.x,v.y-1,v.z].join(','));if(v.kind==='floor'){assert.equal(below?.material,'pack1:002');m.foundations++}if(v.kind==='roof'){if(below?.kind==='wall'&&below.material==='pack2:013')m.deckWall++;else m.spans++}if(v.kind==='wall'){if(below?.material==='pack2:013')m.wallOak++;else m.other++}}
const e=planBuilderCExteriorDoorOverlay(bp,p2),ir=planInteriorPairs(bp,specs[i],p2);assert.ok(e.openClear&&e.closedBlocks&&e.largestClosedProjectedGap<.56);assert.equal(ir.unresolved.length,0);let pairs=[];for(const p of ir.pairs){const s={open:true},[x,y,z]=p.center,r=transitionPair(p,s,false,[[x-.28,y,z-.28,x+.28,y+1.78,z+.28]]);assert.equal(r.ok,false);assert.equal(r.state,s);const c=transitionPair(p,s,false),o=transitionPair(p,c.state,true);assert.ok(c.ok&&o.ok&&o.state.panels.every(p=>p.open));assert.ok(p.gap<.56);pairs.push({id:p.id,gap:p.gap,panels:p.panels.length})}return {...m,exterior:{panels:e.leaves.length,gap:e.largestClosedProjectedGap},pairs,unresolved:ir.unresolved};});}
test('S45 actual Pack1/2 support and static paired doors',()=>assert.deepEqual(qualifyPack12(getBuilderCSession45Commerce(),SPECS,CORE_MASONRY,p2,planBuilderCExteriorDoorOverlay,planInteriorPairs,transitionPair,assert),JSON.parse(readFileSync(new URL('../docs/building-pool/builder-c-bastions/session46-s45-pack12-doors.json',import.meta.url),'utf8')).results));
