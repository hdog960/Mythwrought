import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession26Commerce,SPECS} from '../src/building-pool/builder-c-bastions/session26-commerce.mjs';
import {CORE_MASONRY} from '../src/block-packs/pack-1/core-masonry.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {planBuilderCExteriorDoorOverlay} from '../src/building-pool/builder-c-bastions/session6-exterior-doors.mjs';
import {planInteriorPairs,transitionPair} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
export function qualifyS26Pack12Doors(assert){
 const full=b=>b.some(v=>v.join(',')==='0,0,0,1,1,1');assert.ok(full(CORE_MASONRY.find(x=>x.roster===2).shape.boxes));assert.ok(full(p2.resolvePack2BuilderAsset('pack2:013',0).shape.boxes));
 return getBuilderCSession26Commerce().map((bp,i)=>{const map=new Map(bp.voxels.map(v=>[[v.x,v.y,v.z].join(','),v])),m={id:bp.id,foundations:0,oak:0,deckWall:0,wallOak:0,spans:0,other:0,exterior:0,interior:0,panels:0,atomic:0,rejections:0,maxGap:0};
 for(const v of bp.voxels.filter(v=>v.material==='pack2:013')){m.oak++;const below=map.get([v.x,v.y-1,v.z].join(','));if(v.kind==='floor'){assert.equal(below?.material,'pack1:002');m.foundations++}if(v.kind==='roof'){if(below?.kind==='wall'&&below.material==='pack2:013')m.deckWall++;else m.spans++}if(v.kind==='wall'){if(below?.material==='pack2:013')m.wallOak++;else m.other++}}
 const e=planBuilderCExteriorDoorOverlay(bp,p2),inr=planInteriorPairs(bp,SPECS[i],p2);assert.ok(e.openClear&&e.closedBlocks&&e.largestClosedProjectedGap<.56);assert.equal(inr.unresolved.length,0);m.exterior=1;m.panels=e.leaves.length;m.maxGap=e.largestClosedProjectedGap;
 for(const p of inr.pairs){const state={open:true},[x,y,z]=p.center,reject=transitionPair(p,state,false,[[x-.28,y,z-.28,x+.28,y+1.78,z+.28]]);assert.equal(reject.ok,false);assert.equal(reject.state,state);const c=transitionPair(p,state,false),o=transitionPair(p,c.state,true);assert.ok(c.ok&&o.ok&&o.state.panels.every(p=>p.open));assert.ok(p.gap<.56);m.interior++;m.panels+=p.panels.length;m.atomic++;m.rejections++;m.maxGap=Math.max(m.maxGap,p.gap);}return m;});
}
test('S26 actual Pack1/2 and static paired doors',()=>assert.deepEqual(qualifyS26Pack12Doors(assert),[{"id":"r2:tailor:enchanted-forest:large:02","foundations":3001,"oak":8434,"deckWall":638,"wallOak":2348,"spans":2363,"other":84,"exterior":1,"interior":8,"panels":36,"atomic":8,"rejections":8,"maxGap":0.12000000000000455},{"id":"r2:market-square:mountain:medium:02","foundations":1308,"oak":3708,"deckWall":289,"wallOak":1048,"spans":1019,"other":44,"exterior":1,"interior":4,"panels":20,"atomic":4,"rejections":4,"maxGap":0.12000000000000455}]));
