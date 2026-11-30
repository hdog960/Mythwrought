import {getBuilderCSession30Commerce,SPECS} from '../src/building-pool/builder-c-bastions/session30-commerce.mjs';
import {CORE_MASONRY} from '../src/block-packs/pack-1/core-masonry.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs,transitionPair} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
export function qualify(assert){
 const full=b=>b.some(v=>v.join(',')==='0,0,0,1,1,1');assert.ok(full(CORE_MASONRY.find(x=>x.roster===2).shape.boxes));assert.ok(full(p2.resolvePack2BuilderAsset('pack2:013',0).shape.boxes));
 return getBuilderCSession30Commerce().map((bp,i)=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v])),m={id:bp.id,foundations:0,oak:0,deckWall:0,wallOak:0,spans:0,other:0};
 for(const v of bp.voxels.filter(v=>v.material==='pack2:013')){m.oak++;const below=map.get([v.x,v.y-1,v.z].join(','));if(v.kind==='floor'){assert.equal(below?.material,'pack1:002');m.foundations++}if(v.kind==='roof'){if(below?.kind==='wall'&&below.material==='pack2:013')m.deckWall++;else m.spans++}if(v.kind==='wall'){if(below?.material==='pack2:013')m.wallOak++;else m.other++}}
 const e=planBuilderCExteriorDoorOverlay(bp,p2),ir=planInteriorPairs(bp,SPECS[i],p2);assert.ok(e.openClear&&e.closedBlocks&&e.largestClosedProjectedGap<.56);let pairs=[];for(const p of ir.pairs){const s={open:true},[x,y,z]=p.center,r=transitionPair(p,s,false,[[x-.28,y,z-.28,x+.28,y+1.78,z+.28]]);assert.equal(r.ok,false);assert.equal(r.state,s);const c=transitionPair(p,s,false),o=transitionPair(p,c.state,true);assert.ok(c.ok&&o.ok&&o.state.panels.every(p=>p.open));assert.ok(p.gap<.56);pairs.push({id:p.id,gap:p.gap,panels:p.panels.length})}return {...m,exterior:{panels:e.leaves.length,gap:e.largestClosedProjectedGap},pairs,unresolved:ir.unresolved};});
}

import test from 'node:test';
import assert from 'node:assert/strict';
test('S30 Pack1/2 static pairs',()=>assert.deepEqual(qualify(assert),[{"id":"r2:general-store:temperate:small:03","foundations":1006,"oak":2926,"deckWall":242,"wallOak":880,"spans":764,"other":34,"exterior":{"panels":4,"gap":0.120000000000001},"pairs":[{"id":"16,2,15|16,2,16","gap":0.11999999999999922,"panels":4},{"id":"26,2,15|26,2,16","gap":0.11999999999999922,"panels":4},{"id":"33,2,25|34,2,25","gap":0.12000000000000455,"panels":4},{"id":"33,2,33|34,2,33","gap":0.12000000000000455,"panels":4}],"unresolved":[]},{"id":"r2:pet-shop:snow:small:01","foundations":1102,"oak":3240,"deckWall":274,"wallOak":996,"spans":828,"other":40,"exterior":{"panels":4,"gap":0.11999999999999744},"pairs":[{"id":"12,2,14|13,2,14","gap":0.120000000000001,"panels":4},{"id":"12,2,23|13,2,23","gap":0.120000000000001,"panels":4},{"id":"28,2,14|29,2,14","gap":0.11999999999999744,"panels":4},{"id":"28,2,29|29,2,29","gap":0.11999999999999744,"panels":4}],"unresolved":[]}]));
