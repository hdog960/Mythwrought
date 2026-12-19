import test from 'node:test';
import assert from 'node:assert/strict';
import {lateralSpurTerminal, exactOneCellLateralSpur} from '../tools/civilization/rank-road-ready-parcels.mjs';
test('Sunneedle eastward spur geometry reaches only the original retained endpoint',()=>{
 const anchor=[-1871,13,-1070], travel=[0,-1];
 const terminal=lateralSpurTerminal(anchor,travel,-2);
 assert.deepEqual(terminal,[-1873,13,-1070]);
 const at=[-1872,12,-1070], route=[terminal,[-1872,13,-1070],anchor];
 const proposal={route,cells:[{at,prior:258,state:{id:71,rotation:1}}]};
 assert.equal(exactOneCellLateralSpur(proposal,terminal,anchor,()=>false),true);
 assert.equal(exactOneCellLateralSpur(proposal,terminal,anchor,()=>true),false);
 assert.equal(exactOneCellLateralSpur({...proposal,cells:[{...proposal.cells[0],at:[-1871,12,-1070]}]},terminal,anchor,()=>false),false);
 assert.equal(exactOneCellLateralSpur({...proposal,route:[terminal,[-1872,13,-1069],anchor]},terminal,anchor,()=>false),false);
 assert.equal(exactOneCellLateralSpur({...proposal,cells:[]},terminal,anchor,()=>false),false);
 assert.equal(lateralSpurTerminal(anchor,travel,1),null);
});
