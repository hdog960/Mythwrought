import test from 'node:test';
import assert from 'node:assert/strict';
import {projectTreeZoom} from '../src/path-of-mastery/tree-viewport.mjs';
const base={oldZoom:1,newZoom:1.5,scrollX:100,scrollY:20,anchorX:120,anchorY:50,width:1000,height:300,viewportWidth:300,viewportHeight:120};
test('zoom preserves tree coordinate under touch or viewport center',()=>{
 const p=projectTreeZoom(base);assert.equal(p.zoom,1.5);assert.equal(p.x,210);assert.equal(p.y,55);
 assert.equal((p.x+120)/p.zoom,220);assert.equal((p.y+50)/p.zoom,70);
 const q=projectTreeZoom({...base,oldZoom:p.zoom,newZoom:1,scrollX:p.x,scrollY:p.y});assert.equal(q.x,100);assert.equal(q.y,20);
});
test('zoom and offsets remain bounded; invalid dimensions fail closed',()=>{
 for(const newZoom of [-2,1,1.3,2,100]){
  const p=projectTreeZoom({...base,newZoom,scrollX:100000,scrollY:-1000});assert.ok(p.zoom>=1&&p.zoom<=1.6);assert.ok(p.x>=0&&p.x<=1000*p.zoom-300);assert.ok(p.y>=0&&p.y<=300*p.zoom-120);
 }
 for(const data of [{oldZoom:0},{width:0},{height:-1},{newZoom:NaN},{scrollX:Infinity},{viewportWidth:-1}])assert.equal(projectTreeZoom({...base,...data}),null);
 const p=projectTreeZoom({...base,width:10,height:10});assert.equal(p.x,0);assert.equal(p.y,0);
});
