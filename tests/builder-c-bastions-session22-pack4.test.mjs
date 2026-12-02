import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession21Commerce} from '../src/building-pool/builder-c-bastions/session21-commerce.mjs';
import {resolvePack4BuilderBlueprint} from '../src/block-packs/pack-4/builder-handoff.mjs';
export function checkS21Pack4(assert){return getBuilderCSession21Commerce().map(bp=>{const placements=bp.voxels.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation??0,orientationProvenance:v.orientation===undefined?'default-preview-only':'authored'})),fixedSupportCells=bp.voxels.filter(v=>['pack2:013','pack1:002'].includes(v.material)).map(v=>[v.x,v.y,v.z]);const q=resolvePack4BuilderBlueprint({id:bp.id,placements},{fixedSupportCells,requireSupport:true});assert.ok(q.allMountsSupported);return {id:bp.id,mounts:q.resolvedCount,boxes:q.placements.reduce((n,v)=>n+v.physical.collision.length,0),orientationReview:q.orientationReviewCount};});}
test('S21 actual Pack4 qualification',()=>assert.deepEqual(checkS21Pack4(assert),[{"id":"r2:jeweler:mountain:small:03","mounts":41,"boxes":352,"orientationReview":11},{"id":"r2:butcher:enchanted-forest:small:04","mounts":38,"boxes":335,"orientationReview":11}]));
