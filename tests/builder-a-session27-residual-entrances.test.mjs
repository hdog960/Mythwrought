import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession27ResidualSuccessors} from '../src/building-pool/builder-a/session27-residual-successors.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
function qualify(bp,ok){
 const d=planPairedEntrance(bp,p2,{radius:.28,height:1.78});ok(d.openClear&&d.closedBlocks&&d.largestClosedProjectedGap<.56,'static door');
 const posts=bp.structuralSupportSuccessor.alternatePosts;
 for(const p of posts)for(let y=2;y<=5;y++){const box=[p.x,y,p.z,p.x+1,y+1,p.z+1];ok(![0,1,2].every(i=>box[i]<d.sweep[i+3]&&box[i+3]>d.sweep[i]),'pier intersects entrance sweep');}
 return {id:bp.id,cells:bp.voxels.length,door:d,posts:posts.length};
}
test('S27 alternate residual piers clear static entrance sweeps',()=>{for(const bp of getBuilderASession27ResidualSuccessors())qualify(bp,(v,m)=>assert.ok(v,m));});
