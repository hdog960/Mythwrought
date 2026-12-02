import test from 'node:test';
import assert from 'node:assert/strict';
import {FROSTDEN_SPEC,getFrostdenDoorSuccessor} from '../src/building-pool/builder-c-bastions/session31-frostden-door.mjs';
import {getBuilderCSession29Commerce} from '../src/building-pool/builder-c-bastions/session29-commerce.mjs';
import {planInteriorPairs,transitionPair} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
test('Frostden same-ID targeted door successor',()=>{const a=getBuilderCSession29Commerce()[2],b=getFrostdenDoorSuccessor(),key=v=>[v.x,v.y,v.z].join(','),am=new Map(a.voxels.map(v=>[key(v),v])),bm=new Map(b.voxels.map(v=>[key(v),v]));assert.equal(a.id,b.id);assert.equal(am.size,bm.size);const removed=[...am].filter(([k])=>!bm.has(k)),added=[...bm].filter(([k])=>!am.has(k));assert.equal(removed.length,6);assert.equal(added.length,6);assert.ok([...removed,...added].every(([,v])=>v.z===31&&v.y>=2&&v.y<=4));const q=planInteriorPairs(b,{partitions:FROSTDEN_SPEC.partitions.filter(p=>p[0]==='z'&&p[1]===31)},p2);assert.equal(q.unresolved.length,0);assert.equal(q.pairs.length,1);const p=q.pairs[0],s={open:true},[x,y,z]=p.center,r=transitionPair(p,s,false,[[x-.28,y,z-.28,x+.28,y+1.78,z+.28]]);assert.equal(r.ok,false);assert.equal(r.state,s);assert.ok(p.gap<.56);});
