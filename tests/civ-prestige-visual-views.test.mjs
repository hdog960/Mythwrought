import assert from 'node:assert/strict';
import test from 'node:test';
import {physicalRegionAt} from '../src/world-height.mjs';
import {visualFrameHandoff} from './helpers/civ-prestige-visual-handoff.mjs';
import {MAX_VIEWS,qualifyVisualViews,sourceOwnerKeys,stockCamera} from './helpers/civ-prestige-visual-views.mjs';

// Two owner columns 16 blocks apart. Each seat sees exactly one column; the other is offscreen.
const block=(x0,z0)=>Array.from({length:4*4*4},(_,i)=>({at:[x0+i%4,5+(i>>4),z0+(i>>2&3)],id:1,manual:false,role:'wall'}));
const rows=[...block(0,0),...block(16,0)],[west,east]=['0,0','1,0'];
const graphics={shaderReady:true,lost:false,faults:[]};
function view(label,seat,target,{select,frame=40,priorFrame=20,pose={},extra={},review={accepted:true}}={}){
 const {camera,yaw,pitch}=stockCamera(seat,target,16/9);
 return {label,seat,target,priorFrame,imageSha256:'a'.repeat(64),review,
  frame:{frame,camera,yaw,pitch,pose:{onGround:true,creative:false,...pose},graphics,wanted:select,resident:select,pending:[],drawn:select,...extra}};
}
const westView=o=>view('west',[1,5,-6],[2,7,2],{select:[west],...o}),eastView=o=>view('east',[17,5,-6],[18,7,2],{select:[east],...o});

test('the fixture views see one column each, with the other offscreen', () => {
 assert.deepEqual(sourceOwnerKeys(rows),[west,east]);
 const w=westView();
 assert.deepEqual([visualFrameHandoff(rows,w.frame,{target:w.target,priorFrame:20}).expected,visualFrameHandoff(rows,w.frame,{target:w.target,priorFrame:20}).offscreen],[[west],[east]]);
});

test('two individually ready, reviewed views qualify only together', () => {
 const both=qualifyVisualViews(rows,[westView(),eastView()]);
 assert.equal(both.reason,'all-source-owners-reviewed');assert.deepEqual(both.covered,[west,east]);
 const one=qualifyVisualViews(rows,[westView()]);
 assert.deepEqual([one.ok,one.reason,one.uncovered],[false,'uncovered-source-owners',[east]]);
});

test('a visible owner outside stock selection fails even when another view covers it', () => {
 // Wide seat sees both columns but stock selected only the west one.
 const wide=view('wide',[9,5,-14],[10,7,2],{select:[west]});
 assert.equal(visualFrameHandoff(rows,wide.frame,{target:wide.target,priorFrame:20}).reason,'camera-selection');
 const result=qualifyVisualViews(rows,[wide,eastView()]);
 assert.deepEqual([result.ok,result.reason,result.views[0].ineligible],[false,'camera-selection',[east]]);
});

test('every stock check still applies per view, recomputed from the raw frame', () => {
 const cases={frame:westView({frame:25}),'illegal-camera':westView({pose:{creative:true}}),graphics:westView({extra:{graphics:{...graphics,faults:['x']}}}),
  pending:westView({extra:{pending:[west]}}),'not-drawn':westView({extra:{drawn:[]}}),residency:westView({extra:{resident:[],wanted:[west]}}),
  'actual-image-not-accepted':westView({review:{accepted:false}})};
 for(const [reason,bad] of Object.entries(cases))assert.equal(qualifyVisualViews(rows,[bad,eastView()]).reason,reason,reason);
 // A caller-supplied verdict is ignored.
 assert.equal(qualifyVisualViews(rows,[{...westView({frame:25}),witness:{ready:true}},eastView()]).reason,'frame');
 const aimedAway=westView();aimedAway.target=[18,7,2];
 assert.equal(qualifyVisualViews(rows,[aimedAway,eastView()]).reason,'aim');
});

test('the view list is bounded and labels are distinct', () => {
 assert.equal(qualifyVisualViews(rows,[]).reason,'no-views');
 assert.equal(qualifyVisualViews(rows,Array.from({length:MAX_VIEWS+1},(_,i)=>westView()).map((v,i)=>({...v,label:'v'+i}))).reason,'too-many-views');
 assert.equal(qualifyVisualViews(rows,[westView(),{...eastView(),label:'west'}]).reason,'view-label');
 assert.throws(()=>qualifyVisualViews(rows,[westView()],{maxViews:MAX_VIEWS+1}),/Bounded/);
 assert.throws(()=>sourceOwnerKeys([{at:[0,9999,0]}]),/outside/);
});

test('explicit stitched coverage accepts only a complete union of genuinely drawn owners', () => {
 const wide=view('wide',[9,5,-14],[10,7,2],{select:[west]});
 const stitched=qualifyVisualViews(rows,[wide,eastView()],{coverageMode:'complete-union'});
 assert.equal(stitched.ok,true);assert.deepEqual(stitched.covered,[west,east]);
 assert.equal(qualifyVisualViews(rows,[wide],{coverageMode:'complete-union'}).ok,false);
 const missing=view('wide',[9,5,-14],[10,7,2],{select:[west],extra:{drawn:[]}});
 assert.equal(qualifyVisualViews(rows,[missing,eastView()],{coverageMode:'complete-union'}).ok,false);
 assert.equal(qualifyVisualViews(rows,[wide,eastView({review:{accepted:false}})],{coverageMode:'complete-union'}).ok,false);
});

test('a half-grid floor requires the actual grounded stock pose and all existing capture evidence',()=>{
 const half=()=>view('slab',[1,5.5,-6],[2,7,2],{select:[west],pose:{x:1.5,feet:5.505,z:-5.5}});
 for(const mode of ['strict','complete-union']){
  const judge=v=>qualifyVisualViews(rows,[v,eastView()],{coverageMode:mode});
  assert.equal(judge(half()).ok,true);
  assert.deepEqual(qualifyVisualViews(rows,[half()]).uncovered,[east]);
  for(const mutate of [
   v=>v.seat[1]+=.25,v=>v.seat[0]+=.5,v=>v.seat[2]+=.5,v=>v.seat[1]='5.5',
   v=>v.frame=null,v=>delete v.frame.pose,v=>v.frame.pose.onGround=false,v=>v.frame.pose.creative=true,
   v=>v.frame.pose.feet+=.04,v=>v.frame.pose.x+=.04,v=>v.frame.pose.z+=.04,v=>v.frame.pose.feet=NaN,
   v=>delete v.frame.pose.x,v=>delete v.seat[0]
  ]){
   const v=half();mutate(v);
   assert.equal(judge(v).reason,'view-pose',String(mutate));
  }
  for(const [reason,mutate] of [
   ['graphics',v=>v.frame.graphics={...graphics,faults:['upload']}],
   ['frame',v=>v.priorFrame=v.frame.frame],
   ['residency',v=>v.frame.resident=[]],['not-drawn',v=>v.frame.drawn=[]],
   ['actual-image-not-accepted',v=>v.review.accepted=false],
   ['actual-image-not-accepted',v=>v.imageSha256='invalid']
  ]){
   const v=half();mutate(v);assert.equal(judge(v).reason,reason);
  }
 }
});
