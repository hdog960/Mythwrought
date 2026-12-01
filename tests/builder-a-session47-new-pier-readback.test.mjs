import test from 'node:test';
import assert from 'node:assert/strict';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {getBuilderASession45} from '../src/building-pool/builder-a/session45-commerce.mjs';
import {getBuilderASession47SupportSuccessors} from '../src/building-pool/builder-a/session47-support-successors.mjs';
function readback(old,b,p2,ok){const k=v=>[v.x,v.y,v.z].join(","),prior=new Set(old.voxels.map(k)),added=b.voxels.filter(v=>!prior.has(k(v))),plan=p2.planPack2BuilderStructure(added.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:0})),{maxCells:added.length}),map=new Map(plan.cells.map(c=>[c.at.join(","),c]));ok(plan.actualGeometry&&!plan.livePlaced&&!plan.saveWritten,"nonlive");ok(plan.cells.length===added.length,"count");for(const v of added){let c=map.get(k(v));ok(v.material==="pack2:013"&&v.kind==="wall","source");ok(c?.shape.boxes.length===1&&c.shape.boxes[0].join(",")==="0,0,0,1,1,1","full cube");}ok(plan.worldBoxes.length===added.length,"world boxes");return {id:b.id,cells:added.length,boxes:plan.worldBoxes.length};}
test('exact S47 added pier producer geometry',()=>{const old=getBuilderASession45();let n=0;for(const b of getBuilderASession47SupportSuccessors())n+=readback(old.find(x=>x.id===b.id),b,p2,(x,m)=>assert.ok(x,m)).cells;assert.equal(n,220);});
