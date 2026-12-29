import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {checkColdCustody} from '../../tests/lunawood-712-stock/helpers/civ-prestige-cold-custody.mjs';
import {observedQualificationHealth} from '../../tests/helpers/civ-institution-health-readiness.mjs';
import {verifyCapturedCanvasRaster,verifyCaptureWitness} from '../../tests/helpers/civ-owned-canvas-raster.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {sourceOwnerKeys,qualifyVisualViews,MAX_VIEWS} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {fullSourceEnvelope,fullSourceComposition,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
import {wholeShellWindowPolicy,verifyHugeShellActual} from './prestige-huge-shell-plan.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x)),eq=assert.deepEqual;
const id='r1:inn:enchanted-forest:large:001',version='55a972eccd1110caabe686339fc44ae94e11dde64984085e781b9086fe4140b8',contract='3b61c61e0487d27760eacb62b16595233fda002b70fd34179b4dcfc220fa64ea',manifestPin='fe9837593a3b83a0620b8d13263a7291c6ab808401f61cec2e30636f45414f73',runtimeHead='6b68d71ace6c0dcb4a8ed4e52951a677a1a7afde';
// Exact closure pins injected only after both fresh actuals close and Root directly signs.
const exactSites=Object.freeze([
  {
    "label": "A2",
    "site": "civ:surface-v1:27051:-2:1",
    "seed": 27051,
    "origin": [
      -1182,
      9,
      1076
    ],
    "report": "4944ebe5bbb7676e14c03a5fb541afc0be77b056a52d3a80763e4f23feebb014",
    "go": "65d4e44dcbf951ab9e77a30ab5871883dfb2db0b7d66a1259017f921dd658bf7",
    "direct": "22d627db0de0759a7b44186bee1fd9da2af42325d89fc82e7a7389b1ae9c6d9b",
    "independent": "cbeb93fc5965f4ae6f5647a1db96c251b496548b3e97c4f4d1215526d9971384",
    "dispatch": "1bb6364dff241f5c861d6f92c1943b95c7d496eaa7ce380924a8301070c1fca4"
  },
  {
    "label": "B",
    "site": "civ:surface-v1:2131249359:-3:3",
    "seed": 2131249359,
    "origin": [
      -1865,
      6,
      2721
    ],
    "report": "5323303bfceb087504625dc1172e293327bf002407cf097bff993469aa177198",
    "go": "1bdd862fd3f3855c2f8524624c5ce959f1e838446b7a15b79f08b25a492d6c79",
    "direct": "1425f806f0a4870d4bbd50570bde05cbba0f35897501a4cdd4cf4644115733ce",
    "independent": "0eac68f2fb6305658698212ed963c583d0f2315b94ba8e7446ee6b5870ca4531",
    "dispatch": "c03e47138a8ae2f6b1a7675e3eabf175da6552a39935c55df379608a05dc0b80"
  }
]);
const drawing={width:1252,height:595},ev=(assertion,artifactSha256)=>({assertion,artifactSha256});
const unique=v=>[...new Set(v)].sort(),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);


export function checkVisit(r,role,plot){
 const move=tradePlacementTransform(role,plot);
 const centre=cell=>move(cell).map((n,i)=>i===1?n:n+.5);
 const near=([x,y,z],[a,b,c])=>Math.hypot(x-a,z-c)<.18&&Math.abs(y-b)<=.025;
 eq(r.shift.length,3);
 for(const [i,s] of r.shift.entries()){
  eq(s.intent,role.intents.rest[i%2]);
  assert(vec(s.position)&&near(s.position,centre(role.route.at(i%2?0:-1))),'Shift stop away from registered station');
  assert(Number.isFinite(s.seconds)&&s.seconds>=0&&(!i||s.seconds>r.shift[i-1].seconds));
 }
 for(const [walk,target] of [[r.walkedIn,null],[r.walkedToDesk,centre(role.publicCell)],[r.walkedToOther,move(role.rooms[1].stance,0)],[r.walkedToPaid,move(role.rooms[0].stance,0)]]){
  const p=walk?.reached;
  assert(Number.isSafeInteger(walk?.stops)&&walk.stops>0&&p?.seed===r.scope.seed&&p.onGround===true&&p.creative===false);
  assert(vec([p.x,p.feet,p.z])&&(!target||near([p.x,p.feet,p.z],target)),'Guest walk did not reach the exact inn stop');
 }
}

export function health(record,scope,seat=null){
 eq([record.ready,record.requireHealth,record.requireCanonicalHealth,record.seat],[true,true,true,seat]);
 assert(record.samples.length>0);
 for(const [i,s] of record.samples.entries()){
  assert(Number.isFinite(s.elapsedMs)&&s.elapsedMs>=(record.samples[i-1]?.elapsedMs??0));
  const actual=observedQualificationHealth(s.raw,scope,{seat,allowGroundPending:true,requireCanonicalHealth:record.requireCanonicalHealth===true});
  eq(s.state,actual);
  eq(actual.ready,i===record.samples.length-1);
 }
 const last=record.samples.at(-1);
 eq(record.measurement,last.state);eq(record.measurement.health,100);
 assert(record.elapsedMs>=last.elapsedMs);
}

export function visuals({plan,scope,plot,bp,seg,get,readPNG}){
 const rows=bp.placements.map(c=>({at:c.at.map((v,i)=>v+plot.origin[i]),asset:c.asset,role:c.role,orientation:c.orientation,variant:c.variant??null}));
 const owners=sourceOwnerKeys(rows),views=plan.views;
 eq([plan.plot,plan.owners,plan.rowsSha256,plan.ready,plan.wholeShellCredit===undefined?false:plan.wholeShellCredit,plan.uncovered],[plot,owners,hash(rows),true,false,[]]);
 assert(views.length>=2&&views.length<=MAX_VIEWS&&new Set(views.map(v=>v.label)).size===views.length);
 const broad=views.filter(v=>!v.kind);
 eq(plan.viewport,drawing);
 assert(broad.length===2||(!broad.length&&views.filter(v=>v.kind==='complementary-shell-segment').length>=2),'Missing complementary views');
 eq(unique(views.flatMap(v=>v.countable)),owners,'Incomplete planned source coverage');
 eq([seg.wholeShellCredit,seg.rootDirectReviewPending,seg.captures.length],[false,true,views.length]);
 const layout=get('segment-layout.json');
 eq([layout.ready,layout.planned],[true,drawing]);assert(layout.stableFrames>=3&&layout.samples.length>=3);
 let prior=0;
 for(const s of layout.samples.slice(-3)){
  assert(s.raster&&!s.reason&&s.renderedFrame===s.witnessFrame&&s.renderedFrame>prior);
  eq(s.drawing,drawing);prior=s.renderedFrame;
 }
 for(const [i,v] of views.entries()){
  assert(v.label&&vec(v.seat)&&v.seat.every(Number.isSafeInteger)&&vec(v.target)&&v.countable.length);
  const stem='source-segment-'+i,c=get(stem+'.json'),png=readPNG(stem+'.png');
  eq(c,seg.captures[i],'Changed atomic capture');
  eq([c.label,c.seat,c.target,c.kind,c.image,c.imageSha256,c.reviewPending,c.wholeShellCredit,c.sustained.length],
     [v.label,v.seat,v.target,v.kind??'whole-projected-source',stem+'.png',sha(png),true,false,4]);
  assert(!c.review&&Number.isSafeInteger(c.priorFrame)&&c.priorFrame>=prior);
  for(const when of ['before','after'])health(get('health-segment-'+when+'-'+i+'.json'),scope,v.seat);
  const judge=f=>{
   assert(Number.isSafeInteger(f.frame)&&f.frame>c.priorFrame+8&&f.pose.seed===scope.seed&&f.pose.onGround===true&&f.pose.creative===false);
   assert(Math.abs(f.pose.x-v.seat[0]-.5)<.025&&Math.abs(f.pose.feet-v.seat[1])<.025&&Math.abs(f.pose.z-v.seat[2]-.5)<.025);
   eq(f.camera.aspect,drawing.width/drawing.height);
   const w=visualFrameHandoff(rows,f,{target:v.target,priorFrame:c.priorFrame});
   assert(w.legal&&w.aimed&&w.fresh&&w.healthy&&!w.missing.length&&!w.pending.length&&!w.notDrawn.length);
   assert(v.countable.every(k=>w.expected.includes(k))&&w.expected.every(k=>owners.includes(k)));
   if(!v.kind){
    w.actualComposition=projectSourceEnvelopeBounds(rows,f.camera);
    assert(fullSourceEnvelope(w.actualComposition)&&fullSourceComposition(w.actualComposition),'Cropped broad exterior');
   }
   return w;
  };
  for(const [j,s] of c.sustained.entries()){
   if(j)eq(s.frame.frame,c.sustained[j-1].frame.frame+1);
   eq(s.witness,judge(s.frame));
  }
  eq(c.pre,judge(c.before.witness));eq(c.post,judge(c.after.witness));eq(c.frame,c.after.witness);
  eq(c.raster,verifyCapturedCanvasRaster(png,c.before,c.after,c.beforeLocator,c.afterLocator,drawing));
  assert(verifyCaptureWitness({before:c.before.witness,after:c.after.witness,last:c.sustained.at(-1).frame,priorFrame:c.priorFrame,plannedDrawing:drawing,countable:v.countable,seat:v.seat,frameValid:judge}));
  prior=c.frame.frame;
 }
 eq(seg.union,unique(seg.captures.flatMap(c=>c.post.expected)));eq(seg.union,owners);
 return {rows,owners};
}


export async function verifyReviewedLunawoodInnFreshVisual({entry,blueprint,sites,basis,readArtifact}){
 eq([entry.canonicalId,entry.sourceVersion,entry.role,entry.classes,entry.biome,hash(entry.placement)],[id,version,'innkeeper',['town'],'enchanted-forest',contract]);eq(hash(blueprint),version);eq(blueprint.placements.length,9896);
 assert(exactSites.length===2,'Two closed, individually Root-reviewed site actuals required');assert(sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2&&basis.lunawoodFreshVisuals?.length===2);
 const pins=new Set(),bytes=async h=>{assert.match(h,/^[a-f0-9]{64}$/);const b=Buffer.from(await readArtifact(h));eq(sha(b),h);pins.add(h);return b},json=async h=>JSON.parse(await bytes(h));const manifest=await json(manifestPin),payloadPin=manifest.assets['./assets/civilization/ordinary-desert-production/services/'+version+'.json.gz'];eq(sha(gunzipSync(await bytes(payloadPin))),version);
 const failed=basis.historicalFailed;eq([failed?.report,failed?.image],['eaad6872880364540b37bc44a3129e743ad9756d5581a94168f21620a6ec8598','7b4b533b6a869461a28d6c3445ec8789319cffa0611f880fecf0938c5e4ed880']);const failedReport=await json(failed.report);assert(!failedReport.verified&&!failedReport.jobReady&&failedReport.failure);await bytes(failed.image);
 const runner=basis.runnerProof;eq([runner?.runner,runner?.shell,runner?.closure],['caa8cbb61e0c3d8192386d4fb5cc7a03c607818a033e52300b58522de9d79739','26190f85b8f318bd998381d9dcf394e6f0ce4cb912700f7a5f30752cb51e6d17','053aef93a4b71faaf7dedd31cb0e839f9a4414f24ae416bed2b15e2b588dedce']);const closure=await json(runner.closure);eq(closure['tests/civ-lunawood-inn-offline-v2-DOT.mjs'],runner.runner);eq(closure['tests/civ-lunawood-offline-shell-DOT.mjs'],runner.shell);await bytes(runner.runner);await bytes(runner.shell);
 const histories=[],workers=[];
 for(const [i,s] of sites.entries()){
  const x=exactSites[i],a=basis.lunawoodFreshVisuals.find(v=>v.site===x.site),scope={site:s.scope.site,seed:s.scope.seed,generator:s.scope.generator},plot={canonicalId:id,sourceVersion:version,origin:s.scope.origin,turns:s.scope.turns};assert(a);eq([scope.site,scope.seed,plot.origin,plot.turns],[x.site,x.seed,x.origin,0]);eq([a.report,a.go,a.directReview,a.independent,a.dispatch],[x.report,x.go,x.direct,x.independent,x.dispatch]);
  const bank=new Map();for(const [name,h]of Object.entries(a.files))bank.set(name,await bytes(h));const get=n=>JSON.parse(bank.get('output/'+n)),input=n=>JSON.parse(bank.get('packet/'+n)),readPNG=n=>{const b=bank.get('output/'+n);assert(b?.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.subarray(-8).toString('hex')==='49454e44ae426082');return b};
  const r=get('report.json'),receipt=get('job-ready-receipt.json'),pair=input('scoped-pair.json'),native=input('native-report.json'),dispatch=await json(a.dispatch),plan=dispatch.plan,go=await json(a.go),direct=await json(a.directReview),independent=await json(a.independent);
  eq(a.files['output/report.json'],x.report);eq([scope,plot],[r.scope,r.plot]);eq(pair,get('pair.json'));assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));eq(openVillagePlacementStage(pair.placement,scope).stage.plots,[plot]);
  eq([dispatch.schema,dispatch.scope,dispatch.plot,dispatch.sourceVersion,dispatch.operation,dispatch.manifestSha256,dispatch.pairSha256,dispatch.nativeReportSha256],['mythwrought.lunawood-foreground-inn-dispatch.v1',scope,plot,version,'role',manifestPin,a.files['packet/scoped-pair.json'],a.files['packet/native-report.json']]);
  eq([r.binding.head,r.binding.scope,r.binding.plot,r.binding.label,r.binding.operation,r.binding.manifestSha256,r.binding.cameraPlanSha256,r.binding.pairSha256,r.binding.nativeSha256,r.binding.dispatchSha256,r.binding.runnerSha256],[runtimeHead,scope,plot,x.label,'full-inn-role',manifestPin,hash(plan),a.files['packet/scoped-pair.json'],a.files['packet/native-report.json'],a.dispatch,r.runnerSha256]);
  eq(go.binding,r.binding);eq(r.binding,input('binding.json'));eq([r.binding.runnerSha256,r.binding.closureSha256],[runner.runner,runner.closure]);eq(r.rootGoSha256,x.go);eq([go.signer,go.decision,go.ownerVerified,go.fullExclusionVerified,go.projectionVerified,go.publicationAuthorized],['Root','GO',true,true,true,false]);assert(Date.parse(go.signedUTC)<=r.custody.profileAbsentMs&&r.custody.launches[1].closedMs<=Date.parse(go.expiresUTC));
  assert(r.installed&&r.jobReady&&r.verified&&r.candidateOnly&&!r.admitted&&!r.visualOnly&&!r.priorRoleReplayed&&!r.priorSaveReplayed&&!r.errors.length&&r.saved==='World edits verified and saved'&&r.cold.originState==='ECONNREFUSED'&&r.cold.offline&&r.cold.sameWorker&&r.cold.exactOwners);
  eq([r.manifestSha256,r.pairSha256,r.nativeSha256,r.visualDispatchSha256,r.cameraPlanSha256],[manifestPin,a.files['packet/scoped-pair.json'],a.files['packet/native-report.json'],a.dispatch,hash(plan)]);eq([s.evidence.bearing.artifactSha256,s.evidence.road.artifactSha256,s.evidence.gameplay.artifactSha256,s.evidence.settingsSave.artifactSha256,s.evidence.offlineRecovery.artifactSha256],[r.pairSha256,r.pairSha256,x.report,x.report,x.report]);eq(s.scope.runtimeDependenciesSha256,manifestPin);eq(r.role.rooms.length,3);eq(receipt.tariff,120);
  checkVisit(r,r.role,plot);checkColdCustody(r.custody,get('cold-audit.json'));for(const l of r.custody.launches)for(const f of l.sessions)assert.equal((await bytes(f.sha256)).length,f.bytes);const history=r.custody.launches[1].historySha256;await bytes(history);histories.push(history);workers.push(r.innkeeper.id);
  for(const label of ['warm','saved','cold'])health(get('health-'+label+'.json'),scope);
  eq([plan.pairSha256,plan.nativeSha256,plan.manifestSha256],[r.pairSha256,r.nativeSha256,manifestPin]);eq(plan.schema,'mythwrought.huge-shell-segments.v1');eq(plan.views.length,2);assert(plan.views.every(v=>v.kind==='complementary-shell-segment')&&!plan.wholeShellCredit);
  const f=plan.fallback;eq([f.schema,f.visualOnly,f.wholeShellCredit,f.plot,f.rowsSha256,f.pairSha256,f.nativeSha256,f.viewport,f.priorRuntimeManifestSha256],['mythwrought.source-bound-segmented-fallback.v1',true,false,plot,plan.rowsSha256,plan.pairSha256,plan.nativeSha256,plan.viewport,manifestPin]);assert(f.foregroundRefusals.length===2&&new Set(f.priorPlanPins).size===2);eq(f.foregroundRefusals.map(hash),f.priorPlanPins);eq(a.priorPlans,f.priorPlanPins);
  for(const [i,p]of a.priorPlans.entries()){const refusal=await json(p);eq(refusal,f.foregroundRefusals[i]);assert(refusal.ready===false&&refusal.reason==='no-complementary-grounded-whole-shell'&&refusal.views.length<2&&refusal.candidateOnly&&!refusal.installed&&!refusal.verified);eq([refusal.plot,refusal.rowsSha256,refusal.pairSha256,refusal.nativeSha256,refusal.viewport,refusal.manifestSha256],[plot,plan.rowsSha256,plan.pairSha256,plan.nativeSha256,plan.viewport,manifestPin]);}
  eq(a.materialRefusal,f.materialRefusal.rawReceiptSha256);const materialText=(await bytes(a.materialRefusal)).toString('utf8');const material={code:'No lawful complementary shell source-owner union',...JSON.parse(materialText.match(/No lawful complementary shell source-owner union: (\{[^\r\n]+\})/)[1])};eq(material,{code:'No lawful complementary shell source-owner union',count:0,covered:0,owners:12});eq([f.materialRefusal.count,f.materialRefusal.covered,f.materialRefusal.owners],[0,0,12]);
  assert(a.oldRawRefusals?.length===3);for(const [i,h]of a.oldRawRefusals.slice(0,2).entries()){const raw=await json(h);eq(raw.plan??raw,f.foregroundRefusals[i]);}const rawMaterial=await json(a.oldRawRefusals[2]);eq(rawMaterial.materialRefusal,material);eq(rawMaterial.rowsSha256,plan.rowsSha256);
  const seg=get('segmented-visual-report.json');eq(seg,r.segmentedVisual);eq([seg.schema,seg.scope,seg.plot,seg.sourceVersion,seg.manifestSha256,seg.pairSha256,seg.nativeSha256],['mythwrought.private-inn-exterior.v1',scope,plot,version,manifestPin,r.pairSha256,r.nativeSha256]);
  const {rows,owners}=visuals({plan,scope,plot,bp:blueprint,seg,get,readPNG});eq(owners.length,12);eq(plan.policy,wholeShellWindowPolicy(rows));
  const imageSha256s=['exterior','interior','counter','cold-counter'].map(n=>sha(readPNG(n+'.png'))).concat(seg.captures.map(c=>c.imageSha256));const rolePins=['report','pair','manifest','native','bookedLedger','ledger','workday','exterior','interior'].map(k=>receipt.pins[k]);
  const bindings={source:id,version,site:x.site,rolePins,imageSha256s,planSha256:hash(plan),evidenceSha256:hash(a.files)};
  eq([direct.schema,direct.reviewer,direct.accepted,direct.wholeShellCredit,direct.bindings],['mythwrought.private-inn-root-review.v1','Root',true,false,bindings]);assert(Date.parse(direct.reviewedUtc)>=r.custody.launches[1].closedMs&&Date.parse(direct.reviewedUtc)<=Date.now());
  eq([independent.label,independent.reportPin,independent.goPin,independent.custodyVerified,independent.proof.bindings,independent.proof.verifiedRole,independent.proof.health,independent.proof.owners],[x.label,x.report,x.go,true,bindings,true,100,owners]);eq(independent.proof.files,a.files);
  const approved=verifyHugeShellActual(rows,plan,seg.captures.map(c=>({...c,review:direct})),{readImage:c=>readPNG(c.image)});assert(approved.ok&&!approved.uncovered.length&&!approved.wholeShellCredit&&approved.segmentComposite);eq(approved.covered,owners);
 }
 assert.equal(new Set(histories).size,2);assert.equal(new Set(workers).size,2);return [...pins];
}
