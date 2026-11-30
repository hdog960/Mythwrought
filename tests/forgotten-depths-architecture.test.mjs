import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon,verifyGatePlanes} from '../src/forgotten-depths/interior.mjs';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {meshDepthSection} from '../src/depth-mesh.mjs';
import {sectionBounds} from '../src/depth.mjs';
function gateWalk(reader,stepPlayer,collides,{x,z,feet,axis,sign,destination,frames=240}){
 const p={x,z,feet,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0};let peak=p.feet,hit=false,n=0;
 if(collides(reader,p.x,p.feet,p.z))throw Error("gate start collides");
 for(;n<frames;n++){const result=stepPlayer(reader,p,{strafe:axis==="x"?sign:0,forward:axis==="z"?sign:0,jump:false},1/60);hit||=result.hitWall;peak=Math.max(peak,p.feet);if(collides(reader,p.x,p.feet,p.z))throw Error("gate controller clipping");if((p[axis]-destination)*sign>=0)break;}
 return {position:p[axis],feet:p.feet,peak,hit,arrived:(p[axis]-destination)*sign>=0,frames:n+1};
}
function independentFaces(reader,cx,cz,sy,bounds){
 let faces=0;const {minY,maxY}=bounds(sy);
 for(let x=cx*16;x<cx*16+16;x++)for(let z=cz*16;z<cz*16+16;z++)for(let y=minY;y<=maxY;y++){
  if(reader.get(x,y,z)===0)continue;
  for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(reader.get(x+dx,y+dy,z+dz)===0)faces++;
 }
 return faces;
}
function exercise(base,f,read,stepPlayer,collides,meshDepthSection,sectionBounds){
 const closed=read(f.view()),open=read(f.view(f.gates.map(g=>g.id))),report={hiddenApproaches:0,hatchApproaches:0,controllerFrames:0,meshSections:0,meshFaces:0,maxBytes:0,changedMeshes:0};
 for(const s of base.stairs){
  const args={x:s.x-7.5,z:s.z+.5,feet:s.y+1,axis:"x",sign:1,destination:s.x+6.4,frames:300},c=gateWalk(closed,stepPlayer,collides,args),o=gateWalk(open,stepPlayer,collides,args);
  if(c.peak>=s.y+12||!c.hit||!o.arrived||Math.abs(o.feet-(s.y+13))>.08)throw Error("hatch traversal "+JSON.stringify({c,o,id:s.id}));
  report.hatchApproaches++;report.controllerFrames+=c.frames+o.frames;
 }
 const hidden=base.corridors.filter(e=>e.kind==="hidden");
 for(const e of hidden){
  const [x,y,z]=e.gate,axis=e.axis;
  for(const sign of [-1,1]){const args={x:x+.5-(axis==="x"?3.5*sign:0),z:z+.5-(axis==="z"?3.5*sign:0),feet:y,axis,sign,destination:(axis==="x"?x:z)+.5+2.5*sign,frames:150};
   const c=gateWalk(closed,stepPlayer,collides,args),o=gateWalk(open,stepPlayer,collides,args);
   if(c.arrived||!c.hit||!o.arrived||Math.abs(o.feet-y)>.08)throw Error("concealed traversal "+JSON.stringify({c,o,id:e.id}));report.hiddenApproaches++;report.controllerFrames+=c.frames+o.frames;}
 }
 const sections=new Set();
 for(const g of f.gates)for(const [x,y,z] of g.cells)sections.add(`${Math.floor(x/16)},${Math.floor(z/16)},${Math.floor((y+3)/16)}`);
 for(const q of base.rooms.slice(0,4))sections.add(`${Math.floor(q.x/16)},${Math.floor(q.z/16)},${Math.floor((q.y+3)/16)}`);
 for(const k of sections){const [cx,cz,sy]=k.split(",").map(Number);let sizes=[];for(const reader of [closed,open]){
   const verts=meshDepthSection(reader,cx,cz,sy),faces=independentFaces(reader,cx,cz,sy,sectionBounds);
   if(!(verts instanceof Float32Array)||verts.length!==faces*54||verts.byteLength>884736||!verts.every(Number.isFinite))throw Error("mesh parity "+k+" "+verts.length+" "+faces);
   sizes.push(verts.length);report.meshSections++;report.meshFaces+=faces;report.maxBytes=Math.max(report.maxBytes,verts.byteLength);
  }if(sizes[0]!==sizes[1])report.changedMeshes++;
 }
 return report;
}
test('authored room templates are deterministic, distinct and preserve central construction lanes',()=>{const ids=new Set();for(let seed=-4;seed<=4;seed++)for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const c=candidateForRegion(seed,x,z);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b);for(const t of f.templates)ids.add(t.templateId);assert.deepEqual(f.templates,furnishDungeon(b).templates);const v=f.view();for(const q of b.rooms){assert.equal(v.edit(q.x,q.y+1,q.z,'place'),'delegate');assert.equal(v.edit(q.x,q.y,q.z,'mine'),'deny');}}assert.equal(ids.size,68);});
test('original controller and deep mesher agree on closed/open gate states, preserve source save',()=>{const seen=new Set();for(let seed=-4;seed<=4;seed++)for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const c=candidateForRegion(seed,x,z);if(!c||seen.has(c.floors))continue;seen.add(c.floors);const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b),world=new VoxelWorld(c.seed),before=JSON.stringify(world.save());const read=v=>({get(x,y,z){const q=v.cell(x,y,z);return q===0?world.get(x,y,z):q===2?BLOCK.AIR:BLOCK.STONE;}});const results=exercise(b,f,read,stepPlayer,collides,meshDepthSection,sectionBounds);assert.ok(results.changedMeshes>0);assert.ok(results.hatchApproaches>0&&results.hiddenApproaches>0);assert.equal(JSON.stringify(world.save()),before);}assert.equal(seen.size,5);});
