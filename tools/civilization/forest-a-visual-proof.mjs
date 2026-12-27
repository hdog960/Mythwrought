// Both an offline prediction and a captured camera must pass the current whole-source guard.
import assert from 'node:assert/strict';
import {sha} from './shop-cohort-roles.mjs';
import {forestAEnvelope} from './forest-a-plan.mjs';
import {checkForgeCapture} from './forest-pair-forge.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {requireFullSourceComposition} from './source-composition-screen.mjs';
const same=assert.deepStrictEqual;
export function assessForestFrame(checked,frame,priorFrame){
  const {plan,rows,owners}=checked,[v]=plan.views;
  const witness=visualFrameHandoff(rows,frame,{target:v.target,priorFrame});
  assert(witness.ready&&witness.offscreen.length===0&&witness.ineligible.length===0,'Incomplete fresh source draw');
  same(witness.expected,owners);
  const {x,z,feet}=frame.pose;
  assert(Math.floor(x)===v.seat[0]&&Math.floor(z)===v.seat[2]&&Math.abs(feet-v.seat[1])<.025,'Different standing pose');
  const envelope=forestAEnvelope(rows,frame.camera);
  // Also require the stock framing margin for every actual centre projection.
  const {eye,forward,right,up,aspect,tan}=frame.camera;
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for(const {at}of rows){
    const dot=axis=>axis.reduce((s,n,i)=>s+n*(at[i]+.5-eye[i]),0);
    const z=dot(forward);assert(z>0);
    const u=dot(right)/(z*tan*aspect),v=dot(up)/(z*tan);
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
  }
  requireFullSourceComposition({...v,sight:{bounds:[u0,u1,v0,v1],behind:envelope.behind}});
  return {witness,envelope};
}
export function verifyForestCanvas(png,aspect){
  assert(png.length>1000&&png.subarray(0,8).toString('hex')==='89504e470d0a1a0a');
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
  assert(width>=16&&height>=16&&width<=8192&&height<=8192&&Math.abs(width/height-aspect)<=1/width+1/height,'Expected actual scene canvas dimensions');
}
export function verifyForestFrames(job,checked,c,png){
  const {plan}=checked,[v]=plan.views;
  same([plan.coverageMode,plan.views.length,c.label,c.seat,c.target,c.faults,c.imageSha256,c.ready],
    ['strict',1,v.label,v.seat,v.target,[],sha(png),true]);
  assert(Number.isSafeInteger(c.priorFrame)&&c.priorFrame>=0&&c.sustained?.length===4,'Four fresh frames required');
  let last=c.priorFrame,result;
  for(const frame of c.sustained){
    assert(Number.isSafeInteger(frame.frame)&&frame.frame>last,'Frame reused or out of order');
    result=assessForestFrame(checked,frame,c.priorFrame);last=frame.frame;
  }
  same([c.frame,c.witness,c.envelope],[c.sustained.at(-1),result.witness,result.envelope]);
  verifyForestCanvas(png,plan.aspect);
  if(job.role==='blacksmith')checkForgeCapture({broad:checked.broad,checked},c,png,job.input.sourceBytes);
}
