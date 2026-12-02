import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession30Commerce} from '../src/building-pool/builder-c-bastions/session30-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
export function checkS30Pack4(assert){return getBuilderCSession30Commerce().map(bp=>{const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});assert.ok(q.allMountsSupported);return {id:bp.id,mounts:q.resolvedCount,boxes:q.placements.reduce((n,v)=>n+v.physical.collision.length,0),orientationReview:q.orientationReviewCount};});}
test('S30 actual Pack4 qualification',()=>assert.deepEqual(checkS30Pack4(assert),[{"id":"r2:general-store:temperate:small:03","mounts":32,"boxes":270,"orientationReview":8},{"id":"r2:pet-shop:snow:small:01","mounts":40,"boxes":334,"orientationReview":10}]));
