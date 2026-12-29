// Proposed offline review path. No authority to launch, publish or change renderer settings.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {wholeShellWindowPolicy,screenHugeShellSegment} from './prestige-huge-shell-plan.mjs';
import {recheckForegroundExteriorPlan} from './prestige-foreground-clear-exterior.mjs';
import {assertFreshMaterialComposition,recheckMaterialShellFraming} from './material-balanced-shell-plan.mjs';
import {validateShopWarmExteriorSeats} from './shop-warm-exterior-plan.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';
import {fullSourceComposition,fullSourceEnvelope,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
import {sourceVisualOccupancy,visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {verifyCaptureWitness,verifyCapturedCanvasRaster} from '../../tests/helpers/civ-owned-canvas-raster.mjs';
import {sourceOwnerKeys,qualifyVisualViews,stockCamera} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {planHeightStream} from '../../src/world-height-stream.mjs';
import {chunkWindow} from '../../src/voxel.mjs';
import {sectionWindow,sectionChunkRadius} from '../../src/depth.mjs';
import {veilreachSideFrustum} from '../../src/veilreach/native-volume-frustum.mjs';
import {veilreachProductionVP} from '../../src/veilreach/native-volume-appearance.mjs';
import {isDeepStrictEqual} from 'node:util';
import {qualificationCanvasMode} from '../../tests/helpers/civ-qualification-owned-canvas-mode.mjs';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {approvedArmorerRoofSuccessor} from '../../src/civilization/armorer-roof-successors.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';

const eq=assert.deepStrictEqual;
const sha=b=>createHash('sha256').update(b).digest('hex'), hash=x=>sha(JSON.stringify(x));
const bindings=JSON.parse(readFileSync(new URL('./armorer-segment-pins.json',import.meta.url)));
const kind='complementary-shell-segment';
const imageSchema='mythwrought.armorer-segment-image.v1';
export const segmentSchema='mythwrought.armorer-segment-exterior.v1';
const drawing={width:1252,height:595},aspect=drawing.width/drawing.height;
const readJSON=b=>JSON.parse(Buffer.from(b).toString('utf8'));
const unique=a=>[...new Set(a)].sort();

export function exactSegmentBinding({source,pair,native,camera,mask,route}){
  const q=readJSON(camera),match=bindings.find(b=>b.camera===sha(camera));
  assert(match,'Unlisted exact camera');
  eq([sha(source),sha(pair),sha(native),sha(mask),sha(route)],
    [match.version,match.pair,match.native,match.mask,match.route],'Changed source, pair, native, mask or route');
  const approved=approvedArmorerRoofSuccessor(match.id);
  eq([approved.sourceVersion,approved.placementContractSha256],[match.version,match.contract]);
  const {placement,paving}=readJSON(pair),scope=villagePlacementStageScope(placement);
  const plot={canonicalId:match.id,sourceVersion:match.version,origin:match.origin,turns:0};
  eq([scope.site,scope.seed,scope,q.canonicalId,q.sourceVersion,q.contractSha256],
     [match.site,match.seed,q.scope,match.id,match.version,match.contract]);
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  eq(openVillagePlacementStage(paving,scope).stage.plots,[plot]);
  const n=readJSON(native),a=n.results[0].accepted;
  eq([n.site.id,n.site.classification,a.stageSha256,a.pavedStageSha256,a.publicApproachCourse.contractSha256],
     [scope.site,'town',sha(placement),sha(paving),match.contract]);
  const r=readJSON(mask).request;
  eq([r.pairSha256,r.nativeReportSha256,r.routeProofSha256,r.cameraProofSha256],
     [match.pair,match.native,match.route,match.camera]);
  for(const v of q.foregroundProof.views)assert(r.road.some(([x,,z])=>x===v.seat[0]&&z===v.seat[2]));
  const sourceDoc=readJSON(source);
  eq([sourceDoc.id,hash(sourceDoc)],[approved.producerId,match.version]);
  return {match,sourceDoc,scope,plot,paving,q};
}

export function armorerPhysicalRows(source,plot){
  const roles=new Map(source.modules.flatMap(m=>m.cells.map(c=>[c.slice(0,3).join(),m.role])));
  const raw=originalModuleStaticPlacements(source,plot.sourceVersion);
  eq(raw.length,roles.size);
  const rows=raw.map(r=>({...r,at:r.at.map((n,i)=>n+plot.origin[i])}));
  const physical=raw.map((p,i)=>{
    const {numericId:id,sourcePack:pack,orientation,variant}=resolveHearthCell(p);
    const role=roles.get(p.at.join());
    assert(role&&[1,2,3,4,5].includes(pack));
    return {at:rows[i].at,asset:p.asset,role,id,pack,manual:pack===1||pack===4,
            orientation,variant:variant??null};
  });
  return {rows,physical};
}

// Runs through page.evaluate only in a separately authorized future capture.
// No writes. Keep every layer, including the symbolic Pack 5 anchor.
export function observeArmorerCells({physical,reader=globalThis.__mythwroughtTest,scope}){
  const cells=physical.map(({at,pack})=>{
    if(pack===2){
      const c=reader.prestigePack2Cell(...at);
      return [pack,c?.id,reader.block(...at),c?.rotation,c?.variant??null];
    }
    if(pack===3){
      const c=reader.pack3Block(...at);
      return [pack,c?.asset,c?.id,c?.yaw,c?.authoredRoof===true];
    }
    if(pack===5){
      const c=reader.pack5Block(...at);
      return [pack,c?.symbolicId,c?.anchor,c?.rotation,c?.variant??null];
    }
    const c=reader.manual14Block(...at);
    return [c?.sourcePack,c?.asset,c?.numericId,c?.orientation,c?.variant??null];
  });
  if(!scope)return cells;
  const b=reader.civVisualWitnessFrame(),q=reader.prestigeQualificationEcologyStatus();
  return {cells,frame:b.frame,pose:b.pose,seed:b.pose.seed,site:q.site,resident:reader.flightInfo().resident,
          active:q.active,naturalBirthAllowed:q.naturalBirthAllowed,generator:q.generator};
}

function mountedInventory(world,physical){
  return observeArmorerCells({physical,reader:{
    block:(...p)=>world.get(...p),prestigePack2Cell:(...p)=>world.getPack2State(...p),
    pack3Block:(...p)=>world.pack3Runtime.get(p),pack5Block:(...p)=>world.pack5Layer.cell(p),
    manual14Block:(...p)=>world.manual14Layer.get(p)
  }});
}

export function checkArmorerCells(physical,cells){
  eq(cells.length,physical.length);
  const ids=physical.map(({pack,asset,at,id,orientation,variant},i)=>{
    const c=cells[i];
    if(pack===2)eq(c,[2,id,id,orientation,variant]);
    else if(pack===3)eq(c,[3,asset,id,orientation,false]); // both approved nonrotated stage encodings
    else if(pack===5){
      eq(c,[5,asset,at,orientation,variant]);
      return resolveHearthCell({at:c[2],asset:c[1],orientation:c[3],variant:c[4]}).numericId;
    }else eq(c,[pack,asset,id,orientation,variant]);
    return c[2];
  });
  const summary=sourceVisualOccupancy(physical,ids);
  assert(summary.ok&&summary.roof>0);
  return {...summary,physicalRowsSha256:hash(physical),cellsSha256:hash(cells)};
}

// Use the unmodified stock first-hit screen. These are the broad thresholds,
// never the weaker targeted detail thresholds.
export function checkBroadSegment(s){
  assert(s.ratio>=.78&&s.hits.length>=10&&s.hitOwners.length>=3&&s.hitColumns>=3&&
    s.hitRows>=2&&s.occupancy>=.18&&s.occupancy<=.76,'Segment failed stock broad rays');
  assert(s.hits.every(h=>s.countable.includes(h.owner)));
}

export function exactUnion(owners,views){
  eq(views.length,2);
  for(const [i,v] of views.entries()){
    eq(v.visible,owners);
    eq(v.countable,owners.filter(k=>!v.ineligible.includes(k)));
    eq(v.ineligible,owners.filter(k=>!v.countable.includes(k)));
    assert(v.ineligible.length&&v.countable.some(k=>!views[1-i].countable.includes(k)));
  }
  eq(unique(views.flatMap(v=>v.countable)),owners,'Missing owner across segments');
}

// One exact Mountain-A east segment has two deterministic stock allocations at the same legal seat:
// a settled high-surface replan may add three authored ground/upper pairs, while the first airborne
// sub-frame at teleport leaves the stock base25 cached after grounding. Both are recomputed here
// from the sealed world. An actual legal grounded witness must use one complete ordered allocation.
function exactHighSurfaceBaseAlternative(world,rows,view,owners,match){
  assert(match.id==='r3:armorer:mountain:large:4'&&match.site==='civ:surface-v1:2131249359:-22:22');
  eq(view.seat,[-16371,17,17183]);eq(view.target,[-16400,25.18,17158]);
  const {camera}=stockCamera(view.seat,view.target,aspect),planes=veilreachSideFrustum(veilreachProductionVP(camera));
  assert(world.base?.upperSourceProfile);
  const player={x:view.seat[0]+.5,feet:view.seat[1]+.01,z:view.seat[2]+.5,onGround:true,vX:0,vZ:0};
  const sections=sectionWindow(player.feet,false),legacy=sections.flatMap(section=>chunkWindow(player.x,player.z,sectionChunkRadius(section,sections[0])).map(c=>({...c,section})));
  const measure=onGround=>{const stock={};planHeightStream(world,{...player,onGround},legacy,[],planes,[],stock);return stock};
  const primary=measure(true),base=measure(false);
  eq([primary.policy,base.policy,primary.baseOwners.length,primary.selected.length,base.baseOwners.length,base.selected.length,primary.pairedExtras.length,base.pairedExtras.length],['stock-height-surface-pairs-v1','stock-height-surface-pairs-v1',25,28,25,25,3,0]);
  eq(primary.baseOwners,base.baseOwners);eq(base.baseOwners,base.selected);eq(primary.selected,[...base.selected,...primary.pairedExtras.map(p=>p.ground)]);
  assert(primary.pairedExtras.every(p=>p.authoredGround===true&&p.authoredUpper===true&&base.selected.includes(p.above)&&!base.selected.includes(p.ground)));
  eq(owners.filter(k=>primary.selected.includes(k)),view.countable);
  const countable=owners.filter(k=>base.selected.includes(k)),ineligible=owners.filter(k=>!countable.includes(k)),omitted=view.countable.filter(k=>!countable.includes(k));
  eq(omitted,['-1025,1071','-1026,1071','-1026,1072']);eq([...primary.pairedExtras.map(x=>x.ground)].sort(),omitted);assert(countable.length===13&&countable.every(k=>view.countable.includes(k)));
  const sight=screenHugeShellSegment(world,rows,view,aspect,{prediction:{visible:owners,ineligible}});checkBroadSegment(sight);eq([sight.visible,sight.ineligible,sight.countable],[owners,ineligible,countable]);
  return {schema:'mythwrought.armorer-exact-high-surface-base25.v1',primary,base,countable,ineligible,omitted,segmentSight:sight};
}
function exactSegmentSelection(v,stock){
  const alternate=v.highSurfaceBase25;
  if(!alternate)return {mode:'primary',countable:v.countable,ineligible:v.ineligible};
  assert(alternate.schema==='mythwrought.armorer-exact-high-surface-base25.v1');
  if(isDeepStrictEqual(stock,alternate.primary))return {mode:'primary',countable:v.countable,ineligible:v.ineligible};
  if(isDeepStrictEqual(stock,alternate.base))return {mode:'base25',countable:alternate.countable,ineligible:alternate.ineligible};
  throw Error('Stock owner allocation differs from both exact sealed-world allocations');
}

export async function prepareArmorerSegments(input,manifestSha256){
  assert(/^[a-f0-9]{64}$/.test(manifestSha256));
  const {match,sourceDoc,plot,scope,paving,q}=exactSegmentBinding(input);
  const {rows,physical}=armorerPhysicalRows(sourceDoc,plot);
  const owners=sourceOwnerKeys(rows),policy=wholeShellWindowPolicy(rows);
  eq([hash(rows),rows.length,owners.length],[match.rows,match.count,match.owners]);
  assert(!policy.requiresSegments,'Separate stock over-window branch');
  const proof=q.foregroundProof;
  eq([proof.plot,proof.viewport,proof.owners,proof.ready,proof.uncovered,proof.views],
     [plot,drawing,owners,true,[],q.plan.views]);
  exactUnion(owners,proof.views);
  return inspectSavedVillageStage(paving,world=>{
    recheckForegroundExteriorPlan(world,rows,proof,{plot,viewport:drawing,
      manifestSha256:q.stockManifestSha256,pairSha256:match.pair,nativeSha256:match.native,requireSourceAim:true});
    assertFreshMaterialComposition(q.plan);
    recheckMaterialShellFraming(world,rows,q.plan);
    validateShopWarmExteriorSeats(world,{plan:q.plan,rows});
    const occupancy=checkArmorerCells(physical,mountedInventory(world,physical));
    const views=proof.views.map(v=>{
      const sight=screenHugeShellSegment(world,rows,v,aspect);
      checkBroadSegment(sight);
      eq([sight.visible,sight.ineligible,sight.countable],[owners,v.ineligible,v.countable]);
      assert(!v.kind&&v.foreground.clear===20&&v.foreground.blocked===0);
      assert(fullSourceComposition(v.compositionEnvelope)&&fullSourceEnvelope(v.compositionEnvelope));
      eq(v.compositionEnvelope.corners,8*rows.length);
      return {...v,kind,segmentSight:sight};
    });
    if(match.id==='r3:armorer:mountain:large:4'&&match.site==='civ:surface-v1:2131249359:-22:22'){
      const alt=exactHighSurfaceBaseAlternative(world,rows,views[1],owners,match);
      assert(alt.omitted.every(k=>views[0].countable.includes(k)),'Alternate omitted owner absent from complementary segment');
      exactUnion(owners,[views[0],{...views[1],countable:alt.countable,ineligible:alt.ineligible}]);
      views[1].highSurfaceBase25=alt;
    }
    return JSON.parse(JSON.stringify({schema:'mythwrought.armorer-segment-plan.v1',scope,plot,
      manifestSha256,sourceVersion:match.version,contractSha256:match.contract,
      pairSha256:match.pair,nativeReportSha256:match.native,cameraSha256:match.camera,
      maskSha256:match.mask,routeSha256:match.route,rowsSha256:match.rows,
      stockWindowPolicy:policy,authority:false,installed:false,candidateOnly:true,
      wholeShellCredit:false,segmentComposite:true,coverageMode:'complete-union',owners,
      canvas:drawing,aspect,viewport:qualificationCanvasMode(drawing).viewport,
      occupancy,views,uncovered:[]}));
  },{allowCompactPack1:true});
}

// Every frame is judged against every source row. Projecting an owner or
// listing it in a plan is insufficient. Require a real draw in the raw list.
export function checkSegmentFrame(rows,plan,v,priorFrame,frame){
  const {pose:p,camera:c,yaw,pitch,normalStockHeightSelection:stock}=frame;
  assert(Number.isSafeInteger(frame.frame)&&Number.isSafeInteger(priorFrame)&&priorFrame>=0&&frame.frame>priorFrame+8);
  eq(p.seed,plan.scope.seed);
  assert(p.onGround===true&&p.creative===false&&Math.abs(p.x-v.seat[0]-.5)<.025&&
    Math.abs(p.feet-v.seat[1])<.025&&Math.abs(p.z-v.seat[2]-.5)<.025);
  assert(Number.isFinite(yaw)&&Number.isFinite(pitch));
  eq(c.aspect,aspect);
  // JS engines can differ by one representable binary64 value for transcendental Math.tan.
  // Permit only exact or adjacent positive finite IEEE-754 encoding at the stock 72-degree FOV.
  // All actual frame, camera pose, aspect, basis, source-owner and raster checks remain exact.
  const stockTan=Math.tan(72*Math.PI/360);
  assert(Number.isFinite(c.tan)&&c.tan>0,'Finite positive stock FOV tangent required');
  const bits=new DataView(new ArrayBuffer(8));
  const ieee=value=>{bits.setFloat64(0,value,false);return bits.getBigUint64(0,false);};
  const a=ieee(c.tan),b=ieee(stockTan);
  assert((a>b?a-b:b-a)<=1n,'Stock FOV tangent differs by more than one ULP');
  const sx=Math.sin(yaw),cx=Math.cos(yaw),sy=Math.sin(pitch),cy=Math.cos(pitch);
  for(const [key,val] of Object.entries({eye:[p.x,p.feet+1.55,p.z],right:[-cx,0,sx],
    forward:[sx*cy,sy,cx*cy],up:[-sy*sx,cy,-sy*cx]})){
    assert(c[key].length===3&&val.every((n,i)=>Math.abs(n-c[key][i])<1e-6),'Nonstock camera '+key);
  }
  assert(stock?.policy==='stock-height-surface-pairs-v1'&&Array.isArray(stock.selected),'Stock renderer witness required');
  const branch=exactSegmentSelection(v,stock),expected=branch.countable;
  const witness=visualFrameHandoff(rows,frame,{target:v.target,priorFrame});
  assert(witness.legal&&witness.aimed&&witness.healthy&&witness.fresh&&expected.length);
  eq([witness.expected,witness.ineligible,witness.offscreen,witness.missing,witness.pending,witness.notDrawn],
     [expected,branch.ineligible,[],[],[],[]],'Source draw set changed');
  for(const list of [stock.selected,frame.wanted,frame.resident,frame.drawn]){
    assert(Array.isArray(list));
    eq(plan.owners.filter(k=>list.includes(k)),expected,'Incomplete raw stock owner list');
  }
  assert(!frame.pending.some(k=>plan.owners.includes(k)));
  const envelope=projectSourceEnvelopeBounds(rows,c);
  assert(fullSourceEnvelope(envelope)&&fullSourceComposition(envelope)&&envelope.corners===rows.length*8,
    'Cropped source or insufficient composition margin');
  return {witness,envelope,selectionMode:branch.mode};
}

export function checkSegmentSeries(rows,plan,v,c){
  eq([c.kind,c.label,c.seat,c.target,c.canvas,c.faults],
     [kind,v.label,v.seat,v.target,drawing,[]]);
  eq(c.sustained.length,4);
  const check=b=>checkSegmentFrame(rows,plan,v,c.priorFrame,b);
  let last=c.priorFrame;
  const samples=c.sustained.map(b=>{
    assert(b.frame>last,'Repeated or unordered sustained frame');
    last=b.frame;
    return check(b);
  });
  eq(c.frame,c.sustained.at(-1));
  eq(c.witness,samples.at(-1).witness);
  eq(c.actualCompositionEnvelopes,samples.map(x=>x.envelope));
  const mode=samples[0].selectionMode,expected=samples[0].witness.expected;
  const sameMode=sample=>{eq(sample.selectionMode,mode,'Mixed stock allocation within sustained segment');eq(sample.witness.expected,expected);return sample.witness};
  samples.forEach(sameMode);
  const before=c.beforeOwned.witness,after=c.afterOwned.witness;
  assert(before.frame>=last&&after.frame>before.frame,'Stale capture bracket');
  eq(c.postFrame,after);
  verifyCaptureWitness({before,after,last:c.frame,priorFrame:c.priorFrame,plannedDrawing:drawing,
    countable:expected,seat:v.seat,frameValid:b=>sameMode(check(b))});
  return expected;
}

export function checkSegmentCapture({rows,physical,plan,v,c,png,observation}){
  eq(c.wholeShellCredit,false);
  const covered=checkSegmentSeries(rows,plan,v,c);
  for(const m of [c.beforeOwned,c.afterOwned]){
    eq([m.viewport.width,m.viewport.height,m.renderPreset],[plan.viewport.width,plan.viewport.height,'balanced']);
  }
  assert(Buffer.isBuffer(png)&&png.length>1000&&sha(png)===c.imageSha256);
  eq(verifyCapturedCanvasRaster(png,c.beforeOwned,c.afterOwned,c.beforeLocator,c.afterLocator,drawing),c.raster);
  checkBracketInventory(physical,plan,c,observation);
  return covered;
}

export function checkBracketInventory(physical,plan,c,observation){
  // Require direct, full inventory from both brackets, not an asserted count.
  for(const side of ['before','after']){
    const sample=observation[side],b=c[side+'Owned'].witness;
    eq([sample.frame,sample.pose,sample.seed,sample.site,sample.resident],
       [b.frame,b.pose,plan.scope.seed,plan.scope.site,true]);
    eq([sample.active,sample.naturalBirthAllowed,sample.generator],[true,false,plan.scope.generator]);
    eq(checkArmorerCells(physical,sample.cells),plan.occupancy);
  }

}

export async function verifyArmorerSegmentVisual({scope,plot,r,f,proof,v,plan,read,j}){
  const input={};
  for(const [k,p] of Object.entries({source:f.source,native:f.native,pair:f.pair,
    mask:f.segmentMask,camera:f.segmentCamera,route:f.segmentRoute}))input[k]=await read(p);
  // The caller independently binds f.manifest to this site's installed runtime.
  const computed=await prepareArmorerSegments(input,f.manifest);
  eq(plan,computed,'Unsealed camera or source forecast');
  eq([v.schema,v.scope,v.plot,v.manifestSha256,v.pairSha256,v.nativeReportSha256,
      v.sourceVersion,v.planSha256,v.segmentComposite,v.wholeShellCredit,v.installed,
      v.imageReviewPending,v.verified,v.admitted,v.occupancy,r.sourceVisualReportSha256],
     [segmentSchema,scope,plot,f.manifest,f.pair,f.native,plot.sourceVersion,f.plan,true,false,
      true,true,false,false,plan.occupancy,f.visual]);
  eq([scope,plot],[plan.scope,plan.plot]);
  eq([v.visualOnly,v.candidateOnly,v.jobReady,v.offlineRecoveryVerified],[true,true,false,false]);
  const {rows,physical}=armorerPhysicalRows(readJSON(input.source),plot);
  const {captured}=v.visualUnion;
  eq([captured.length,proof.atomic.length,proof.segmentOccupancy.length],[2,2,2]);
  const direct=await j(f.directReview);
  eq([direct.accepted,direct.visualReportSha256,direct.segmentComposite,direct.wholeShellCredit],
     [true,f.visual,true,false]);
  const drawn=new Set(),reviewed=[];
  for(const [i,c] of captured.entries()){
    const atom=await j(proof.atomic[i]),p=proof.segmentOccupancy[i];
    eq(atom,{schema:imageSchema,scope,plot,manifestSha256:f.manifest,pairSha256:f.pair,
      nativeReportSha256:f.native,planSha256:f.plan,occupancySha256:p,view:c,
      imageReviewPending:true,wholeShellCredit:false});
    assert(direct.images.some(t=>t.accepted===true&&t.name===c.imageName&&t.sha256===c.imageSha256));
    const observed=await j(p);
    eq([observed.scope,observed.plot,observed.planSha256,observed.label,observed.imageSha256],
       [scope,plot,f.plan,c.label,c.imageSha256]);
    const keys=checkSegmentCapture({rows,physical,plan,v:plan.views[i],c,
      png:await read(c.imageSha256),observation:observed});
    assert(keys.some(k=>!drawn.has(k)));
    keys.forEach(k=>drawn.add(k));
    reviewed.push({...c,review:{accepted:true}});
  }
  assert(captured[1].priorFrame>=captured[0].postFrame.frame);
  assert(captured[0].imageSha256!==captured[1].imageSha256&&captured[0].imageName!==captured[1].imageName);
  eq([...drawn].sort(),plan.owners);
  const union=qualifyVisualViews(rows,reviewed,{coverageMode:'complete-union'});
  assert(union.ok);
  eq([union.owners,union.covered,union.uncovered],[plan.owners,plan.owners,[]]);
  eq(v.visualUnion,{...union,captured});
  return {wholeShellCredit:false,segmentComposite:true,owners:union.covered};
}
