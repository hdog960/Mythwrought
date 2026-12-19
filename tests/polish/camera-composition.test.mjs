import test from 'node:test';
import assert from 'node:assert/strict';
import {forwardVector,MAX_PITCH} from '../../src/camera.mjs';
import {createCameraEffects,CAMERA_CAPS} from '../../src/polish/camera/effects.mjs';
import {permitsRenderPitch} from '../../src/polish/camera/view-guard.mjs';
// Analytic wall fixture, not the live voxel raycast. Uses the released camera math.
const eye=Object.freeze([.5,1.55,0]);
const pick=p=>{const dir=forwardVector(0,p),distance=3/dir[2];const y=Math.floor(eye[1]+distance*dir[1]);return {hit:[0,y,3],adjacent:[0,y,2]};};
const frame={epoch:1,active:true,dt:.035,distance:.12,grounded:true,landed:false,sprinting:false};
function fixture(pitch){let clear=true,near=false;const camera=createCameraEffects({clearance:offset=>permitsRenderPitch({pitch,offset:offset.pitch,maxPitch:MAX_PITCH,clear:()=>clear,creatureNear:()=>near,voxelPick:pick,sceneryPick:()=>null,furniturePick:()=>null})});camera.configure({enabled:true});camera.step(frame);return {camera,deny:()=>clear=false,near:()=>near=true};}
test('composed gait produces bounded render pitch while the original eye and wall target stay unchanged',()=>{const {camera}=fixture(0);let moving=0;for(let i=0;i<30;i++){const {pitch}=camera.step(frame);assert.ok(Math.abs(pitch)<=CAMERA_CAPS.pitch);assert.deepEqual(pick(pitch),pick(0));if(pitch!==0)moving++;}assert.ok(moving>20);assert.deepEqual(eye,[.5,1.55,0]);});
test('composed guard denies a real analytic cell-boundary crossing, clearance and creature changes',()=>{const boundary=Math.atan((2-eye[1])/3)-.0001;const sample=fixture(0).camera.step(frame).pitch;assert.ok(sample>0);assert.notDeepEqual(pick(boundary+sample),pick(boundary));assert.equal(fixture(boundary).camera.step(frame).pitch,0);const f=fixture(0);assert.notEqual(f.camera.step(frame).pitch,0);f.deny();assert.equal(f.camera.step(frame).pitch,0);const g=fixture(0);g.near();assert.equal(g.camera.step(frame).pitch,0);});
test('composed motion remains zero during Photo suspension and reduced motion',()=>{const {camera}=fixture(0);const resume=camera.suspend();assert.equal(camera.step(frame).pitch,0);resume();assert.notEqual(camera.step(frame).pitch,0);camera.configure({enabled:true,reducedMotion:true});assert.equal(camera.step(frame).pitch,0);assert.equal(camera.step({...frame,epoch:2}).pitch,0);});
