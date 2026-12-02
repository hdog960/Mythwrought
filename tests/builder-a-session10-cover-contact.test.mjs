import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession10RoofRepairs} from '../src/building-pool/builder-a/session10-roof-repairs.mjs';
import {getBuilderASession09} from '../src/building-pool/builder-a/session09-commerce.mjs';
import * as p3 from '../src/builder-assets/pack3.mjs';
function qualifyCover(bp,p3,ok){const covers=bp.voxels.filter(v=>v.y===7&&v.kind==="roof"),plan=p3.planPack3BuilderStructure(covers.map(v=>({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation})),{maxCells:covers.length});const deck=new Set(bp.voxels.filter(v=>v.y===6&&v.material==="pack2:013").map(v=>[v.x,v.z].join(',')));for(const c of plan.cells){ok(deck.has([c.at[0],c.at[2]].join(',')),"no deck cell");ok(c.shape.boxes.some(b=>b[1]===0&&(b[3]-b[0])*(b[5]-b[2])>0),"no lower bearing face");}return {id:bp.id,cover:plan.cells.length,boxes:plan.worldBoxes.length,ridges:plan.cells.filter(v=>v.asset==="pack3:029").length,rotations:[...new Set(plan.cells.filter(v=>v.asset==="pack3:029").map(v=>v.yaw))]};}
test('S10 actual roof cover bearing faces',()=>{for(const bp of [...getBuilderASession10RoofRepairs(),...getBuilderASession09()])qualifyCover(bp,p3,(x,m)=>assert.ok(x,m));});
