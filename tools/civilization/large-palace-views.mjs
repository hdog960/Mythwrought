// Read-only Large palace cameras. A plan is never an observation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {collides} from '../../src/voxel.mjs';
import {forwardVector} from '../../src/camera.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {rankExteriorCameras} from './prestige-exterior-cameras.mjs';
import {MAX_VIEWS,sourceOwnerKeys,predictStockView,qualifyVisualViews}
  from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';

export const largeSchema='mythwrought.palace-public-access.large-union.v1';
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=assert.deepEqual;
const center=([x,y,z])=>[x+.5,y+.5,z+.5];
const ground=(world,[x,y,z])=>!collides(world,x+.5,y+.01,z+.5)&&collides(world,x+.5,y-.04,z+.5);

export async function planLargePalace({source,plot,paving,aspect}){
  assert(source.size==='large'&&source.type==='castle-palace'&&plot.turns===0&&
    plot.canonicalId===source.id&&sha(JSON.stringify(source))===plot.sourceVersion);
  assert(Number.isFinite(aspect)&&aspect>0);
  same(openVillagePlacementStage(paving,villagePlacementStageScope(paving)).stage.plots,[plot]);
  const at=p=>p.map((n,i)=>n+plot.origin[i]);
  const rows=source.cells.map(c=>({at:at(c.at),role:c.role}));
  const [x,y,z]=at(source.openings.find(o=>o.kind==='entrance').at);
  const interior={label:'interior',seat:[x,y,z+2],target:center([x-2,y+1,z+3])};
  const cold={label:'cold-hall',seat:at(source.spaces[0].access),target:center([x,y+1,z+3])};
  const owners=sourceOwnerKeys(rows);
  return inspectSavedVillageStage(paving,world=>{
    assert(ground(world,interior.seat)&&ground(world,cold.seat),'Ungrounded gate or receiving hall');
    const ranked=rankExteriorCameras(world,rows,undefined,{aspect});
    const exterior=ranked.map(({label,seat,target,exterior:v})=>{
      const p=predictStockView(world,rows,{seat,target,aspect});
      const countable=p.visible.filter(k=>!p.ineligible.includes(k));
      const {wallCells,roofCells,center}=v;
      return {label,seat,target,countable,wallCells,roofCells,center};
    });
    const plan={aspect,owners,exterior,interior,cold};
    const selected=[],covered=new Set();
    for(let n=0;n<MAX_VIEWS-2;n++){
      const next=nextExterior(plan,selected,covered);
      if(!next)break;
      selected.push(next.label);
      next.countable.forEach(k=>covered.add(k));
    }
    assert(selected.length>=2,'No complementary grounded facade and roof views');
    const inside=predictStockView(world,rows,{...interior,aspect});
    const missing=owners.filter(k=>!covered.has(k)&&(!inside.visible.includes(k)||inside.ineligible.includes(k)));
    assert(!missing.length,'Unreachable warm owner set '+JSON.stringify(missing));
    return {...plan,forecast:selected};
  },{allowCompactPack1:true,includePack3:true});
}

// Stable ranking breaks ties. Always include an entrance-facing facade and a different side.
export function nextExterior(plan,labels,covered){
  assert(labels.length<=MAX_VIEWS-2);
  if(labels.length===MAX_VIEWS-2||labels.length>=2&&covered.size===plan.owners.length)return;
  const gain=c=>c.countable.filter(k=>!covered.has(k)).length;
  const choices=plan.exterior.filter(c=>!labels.includes(c.label)&&
    (labels.length===0?c.label.startsWith('north@'):labels.length>1||!c.label.startsWith('north@')));
  if(labels.length===0)return choices[0];
  return choices.filter(c=>labels.length===1||gain(c)>0).sort((a,b)=>gain(b)-gain(a))[0];
}

// Stock camera-selection means outside the view's requested/resident/drawn set.
// Keep the full diagnostic. Never turn a missing, pending or undrawn selected key green.
const near=(a,b)=>Array.isArray(a)&&a.length===3&&a.every((v,i)=>Math.abs(v-b[i])<1e-6);
const ownerOf=key=>physicalRegionAt(...key.split(',').map(Number)).key;
export function judgeFrame(rows,view,frame,priorFrame,aspect){
  const {seat,target}=view,{pose:p,camera:c,yaw,pitch}=frame;
  assert(Number.isSafeInteger(priorFrame)&&priorFrame>0&&Number.isSafeInteger(frame.frame)&&
    frame.frame>priorFrame+8,'Stale palace frame');
  assert(p.onGround===true&&p.creative===false&&Math.hypot(p.x-seat[0]-.5,p.z-seat[2]-.5)<.15&&
    Math.abs(p.feet-seat[1])<.045,'Wrong palace observation seat');
  assert(c.aspect===aspect&&Math.abs(c.tan-Math.tan(Math.PI/5))<1e-7&&
    near(c.eye,[p.x,p.feet+1.55,p.z])&&near(c.forward,forwardVector(yaw,pitch))&&
    near(c.right,[-Math.cos(yaw),0,Math.sin(yaw)])&&
    near(c.up,[-Math.sin(pitch)*Math.sin(yaw),Math.cos(pitch),-Math.sin(pitch)*Math.cos(yaw)]),
    'Camera does not match actual pose');
  for(const k of ['wanted','resident','pending','drawn'])assert(Array.isArray(frame[k])&&
    frame[k].every(v=>typeof v==='string'),'Missing raw '+k);
  const w=visualFrameHandoff(rows,frame,{target,priorFrame});
  assert(w.healthy&&w.legal&&w.aimed&&w.fresh,'Unhealthy or mis-aimed palace frame');
  assert(w.expected.length,'No eligible source owner at '+view.label);
  if(w.missing.length||w.pending.length||w.notDrawn.length)return {ok:false,w};
  assert(w.ready||w.reason==='camera-selection');
  if(view.wallCells){
    const shown=k=>w.expected.includes(ownerOf(k));
    assert(view.wallCells.filter(shown).length>=2&&view.roofCells.some(shown)&&
      shown(view.center.join(',')),'Unselected facade or roof at '+view.label);
  }
  return {ok:true,w};
}

export function checkBurst(rows,view,shot,aspect){
  const {samples,priorFrame}=shot;
  same([shot.label,shot.seat,shot.target],[view.label,view.seat,view.target]);
  assert(samples.length===3,'Require three consecutive stock draws');
  let last;
  for(const [i,f] of samples.entries()){
    if(i)assert.equal(f.frame,samples[i-1].frame+1,'Nonconsecutive palace frames');
    const {ok,w}=judgeFrame(rows,view,f,priorFrame,aspect);
    assert(ok,'Selected owners not ready: '+JSON.stringify([w.missing,w.pending,w.notDrawn]));
    if(last)same(w.expected,last.expected,'Unsettled owner selection');
    last=w;
  }
  const {pose,camera,drawn}=samples.at(-1);
  return {...last,pose,camera,drawn};
}

export function finishWarm(owners,captured){
  const covered=new Set(captured.flatMap(v=>v.witness.expected));
  same([...covered].sort(),owners,'Incomplete or foreign warm owner union');
  return {owners,covered:[...covered].sort(),uncovered:[]};
}

// Re-open the original paved stage and repeat deterministic selection. The proof
// is supplied by the image reviewer after capture. No producer review flag counts.
export async function verifyLargeViews({report,source,pair,read}){
  const u=report.visualUnion,shots=u.captured;
  assert(report.schema===largeSchema&&report.renderPreset==='economy'&&report.gateStart);
  assert(shots.length>=4&&shots.length<=MAX_VIEWS);
  const bytes=read('report.json'), review=JSON.parse(read('visual-union-proof.json'));
  same(JSON.parse(bytes),report);
  same([review.site,review.sourceVersion,review.pairSha256,review.reportSha256,review.imagePins,review.accepted],
    [report.scope.site,report.plot.sourceVersion,report.pairSha256,sha(bytes),shots.map(v=>v.imageSha256),true],
    'Independent image review must bind the exact site, source, pair, report and every image');
  assert.equal(new Set(review.imagePins).size,shots.length,'Repeated screenshot');
  const plan=await planLargePalace({source,plot:report.plot,paving:pair.paving,aspect:u.aspect});
  const rows=source.cells.map(c=>({at:c.at.map((v,i)=>v+report.plot.origin[i])}));
  same(plan.owners,u.owners);
  const labels=[],covered=new Set(),views=[];
  let prior=0;
  for(const [i,v] of shots.entries()){
    const cold=i===shots.length-1,inside=i===shots.length-2;
    const spec=cold?plan.cold:inside?plan.interior:nextExterior(plan,labels,covered);
    assert(spec,'Unplanned palace view');
    if(inside)assert(!nextExterior(plan,labels,covered),'Missing exterior view');
    const name=cold?'cold-hall':inside?'interior':i?'exterior-'+(i+1):'exterior';
    assert.equal(v.imageName,name+'.png');
    const image=read(v.imageName);
    assert(Buffer.isBuffer(image)&&image.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&
      sha(image)===v.imageSha256,'Missing or different palace screenshot');
    if(!cold)assert(v.priorFrame>=prior,'Warm frame sequence restarted');
    const witness=checkBurst(rows,spec,v,plan.aspect);
    same(witness,v.witness);
    prior=witness.frame;
    if(!cold&&!inside){
      labels.push(v.label);
      witness.expected.forEach(k=>covered.add(k));
    }
    if(cold||inside||i===0)same(report[cold?'reopened':inside?'interior':'exterior'],{sha256:v.imageSha256,witness});
    views.push({...v,frame:v.samples.at(-1),review:{accepted:review.accepted}});
  }
  const warm=finishWarm(plan.owners,shots.slice(0,-1));
  same([u.covered,u.uncovered],[warm.covered,warm.uncovered]);
  const audited=qualifyVisualViews(rows,views,{coverageMode:'complete-union'});
  assert(audited.ok,audited.reason);
  same(audited.covered,plan.owners);
  return shots.map(v=>[v.imageName,v.imageSha256]);
}
