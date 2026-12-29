import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import {observedQualificationHealth} from '../../tests/helpers/civ-institution-health-readiness.mjs';
import {verifyCapturedCanvasRaster,verifyCaptureWitness} from '../../tests/helpers/civ-owned-canvas-raster.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {sourceOwnerKeys,qualifyVisualViews,MAX_VIEWS} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {fullSourceEnvelope,fullSourceComposition,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x)),eq=assert.deepEqual;
const id='r1:inn:enchanted-forest:large:002',version='18aa681988217ab4402eb9789db0b142a9463562041855618eadf53931a1105f',contract='b2e5f64497f7e46945d7bc4755f56a12f4812cfa1b651b495a21b62a61680435',manifestPin='50c837ba12589dc629c87b32f5fec1cb61873294931339d11ae669663ee40e62',runtimeHead='bf34058f77e341caae6eba292ca61b0e2afd20e8';
const exactSites=[
 {label:'A2',site:'civ:surface-v1:1165802:-1:-2',seed:1165802,origin:[-387,9,-1168],go:'f4a73000fb3461121bce42ac2593c27f4cacb66f30696c4fa2962ddf965f2524',report:'f105bd86ee21a59cc36fe464b587812b0f850061a4bd87ca4566b3f72ccf7f77',owners:14,views:2,direct:'6124e4f9d90755032d8be769036631d716678327152fe6a5afa99991fd1a0700',independent:'78174ddbf8260aedee5cbb4da4a563780cb40313730e0c5cc3ea14184d5ef274'},
 {label:'B',site:'civ:surface-v1:1775983142:2:-2',seed:1775983142,origin:[1791,9,-1176],go:'da078fadf4abfe5744f54ce6fb6a960d9e20026fd90b6c67b8faa0a2e45d4a75',report:'6febc640e96eb9c446acc9bcf6a861908ed23b7597d025fafeb68fec754cc218',owners:16,views:3,direct:'6b0d7dc926856289f3e051267fccc5a1b0ce52c622b4a384dd7d759e640ae2c2',independent:'4143ae22d0cbc52cec57400acc3adf9507023c2cf74df516097599c2981a3fd8'}
];
const drawing={width:1252,height:595},ev=(assertion,artifactSha256)=>({assertion,artifactSha256});
const unique=v=>[...new Set(v)].sort(),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);


function checkVisit(r,role,plot){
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

function health(record,scope,seat=null){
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

function visuals({plan,scope,plot,bp,seg,get,readPNG}){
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
   assert(Number.isSafeInteger(f.frame)&&f.pose.seed===scope.seed&&f.pose.onGround===true&&f.pose.creative===false);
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


export async function verifyReviewedForestInnFreshVisual({entry,blueprint,sites,basis,readArtifact}){
 eq([entry.canonicalId,entry.sourceVersion,entry.role,entry.classes,entry.biome,hash(entry.placement)],[id,version,'innkeeper',['town'],'enchanted-forest',contract]);assert.equal(hash(blueprint),version);
 assert(sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2&&basis.forestFreshVisuals?.length===2);
 const pins=new Set(),bytes=async h=>{assert.match(h,/^[a-f0-9]{64}$/);const b=Buffer.from(await readArtifact(h));assert.equal(sha(b),h);pins.add(h);return b},json=async h=>JSON.parse(await bytes(h));const manifest=await json(manifestPin),payloadPin=manifest.assets['./assets/civilization/ordinary-desert-production/services/'+version+'.json.gz'];assert.equal(sha(gunzipSync(await bytes(payloadPin))),version);
 const histories=[],workers=[];
 for(const [i,s] of sites.entries()){
  const x=exactSites[i],a=basis.forestFreshVisuals.find(v=>v.site===x.site),scope={site:s.scope.site,seed:s.scope.seed,generator:s.scope.generator},plot={canonicalId:id,sourceVersion:version,origin:s.scope.origin,turns:s.scope.turns};assert(a);eq([scope.site,scope.seed,plot.origin,plot.turns],[x.site,x.seed,x.origin,0]);eq([a.report,a.go,a.directReview,a.independent],[x.report,x.go,x.direct,x.independent]);
  const bank=new Map();for(const [name,h]of Object.entries(a.files))bank.set(name,await bytes(h));const get=n=>JSON.parse(bank.get('output/'+n)),input=n=>JSON.parse(bank.get('packet/'+n)),readPNG=n=>{const b=bank.get('output/'+n);assert(b?.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.subarray(-8).toString('hex')==='49454e44ae426082');return b};
  const r=get('report.json'),receipt=get('job-ready-receipt.json'),pair=input('scoped-pair.json'),native=input('native-report.json'),raw=input('raw-pair.json'),plan=await json(a.plan),seal=await json(a.seal),go=await json(a.go),direct=await json(a.directReview),independent=await json(a.independent);
  eq([a.files['output/report.json'],a.files['packet/original-source.json'],a.files['packet/contract.json']],[x.report,version,contract]);eq(blueprint,input('original-source.json'));eq(input('contract.json'),entry.placement);eq([scope,plot],[r.scope,r.plot]);eq([pair.scope,pair.placement,pair.paving],[scope,raw.placement,raw.paving]);eq(pair,get('pair.json'));assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));eq(openVillagePlacementStage(pair.placement,scope).stage.plots,[plot]);
  eq([seal.source,seal.version,seal.scope,seal.plot,seal.label,seal.head,seal.manifestSha256],[id,version,scope,plot,x.label,runtimeHead,manifestPin]);for(const n of ['entry.json','original-source.json','contract.json','native-report.json','raw-pair.json','scoped-pair.json'])eq(a.files['packet/'+n],seal.files[n]);eq(a.seal,r.binding.sealPin);eq([r.binding.head,r.binding.scope,r.binding.plot,r.binding.label,r.binding.operation,r.binding.manifestSha256,r.binding.cameraPlanSha256,r.binding.pairSha256,r.binding.nativeSha256],[runtimeHead,scope,plot,x.label,'full-inn-role',manifestPin,hash(plan),a.files['packet/scoped-pair.json'],a.files['packet/native-report.json']]);
  eq(go.binding,r.binding);eq(r.rootGoSha256,x.go);eq([go.signer,go.decision,go.ownerVerified,go.fullExclusionVerified,go.projectionVerified,go.publicationAuthorized],['Root','GO',true,true,true,false]);assert(Date.parse(go.signedUTC)<=r.custody.profileAbsentMs&&r.custody.launches[1].closedMs<=Date.parse(go.expiresUTC));
  assert(r.installed&&r.jobReady&&r.verified&&r.candidateOnly&&!r.admitted&&!r.visualOnly&&!r.priorRoleReplayed&&!r.priorSaveReplayed&&!r.errors.length&&r.saved==='World edits verified and saved'&&r.cold.originState==='ECONNREFUSED'&&r.cold.offline&&r.cold.sameWorker&&r.cold.exactOwners);
  eq([r.manifestSha256,r.pairSha256,r.nativeSha256],[manifestPin,a.files['packet/scoped-pair.json'],a.files['packet/native-report.json']]);eq([s.evidence.bearing.artifactSha256,s.evidence.road.artifactSha256,s.evidence.gameplay.artifactSha256,s.evidence.settingsSave.artifactSha256,s.evidence.offlineRecovery.artifactSha256],[r.pairSha256,r.pairSha256,x.report,x.report,x.report]);eq(s.scope.runtimeDependenciesSha256,manifestPin);
  checkVisit(r,r.role,plot);const audit=get('cold-audit.json');checkColdCustody(r.custody,audit);eq(r.custody.launcherSha256,'b1488dc86d889d328a1656ae4f789f70792198848f23ba5a065d5a5ab28093b8');for(const l of r.custody.launches)for(const f of l.sessions)assert.equal((await bytes(f.sha256)).length,f.bytes);const history=r.custody.launches[1].historySha256;await bytes(history);assert(!['e11f9a364e4826c34342551941b1f4ae2742b9be1f127f7ff030322118d07bb5','e1d227043122761a888d17bd2f9a37b442329fb712f95591a6a5b113c2d190c9'].includes(history));histories.push(history);workers.push(r.innkeeper.id);
  for(const label of ['warm','saved','cold'])health(get('health-'+label+'.json'),scope);
  eq([plan.pairSha256,plan.nativeSha256,plan.manifestSha256],[a.files['packet/raw-pair.json'],r.nativeSha256,manifestPin]);assert.equal(hash(plan),seal.boundCameraSha256);eq(plan.schema,'mythwrought.foreground-clear-exterior-plan.v1');assert.equal(plan.views.filter(v=>!v.kind).length,2);assert(plan.views.slice(2).every(v=>v.kind==='targeted-owner'));eq(plan.views.length,x.views);
  const seg=get('segmented-visual-report.json');eq(seg,r.segmentedVisual);eq([seg.schema,seg.scope,seg.plot,seg.sourceVersion,seg.manifestSha256,seg.pairSha256,seg.nativeSha256],['mythwrought.private-inn-exterior.v1',scope,plot,version,manifestPin,r.pairSha256,r.nativeSha256]);
  const {rows,owners}=visuals({plan,scope,plot,bp:blueprint,seg,get,readPNG});assert.equal(owners.length,x.owners);
  const imageSha256s=['exterior','interior','counter','cold-counter'].map(n=>sha(readPNG(n+'.png'))).concat(seg.captures.map(c=>c.imageSha256));const rolePins=['report','pair','manifest','native','bookedLedger','ledger','workday','exterior','interior'].map(k=>receipt.pins[k]);
  const bindings={source:id,version,site:x.site,rolePins,imageSha256s,planSha256:hash(plan),evidenceSha256:hash(a.files)};
  eq([direct.schema,direct.reviewer,direct.accepted,direct.wholeShellCredit,direct.bindings],['mythwrought.private-inn-root-review.v1','Root',true,false,bindings]);assert(Date.parse(direct.reviewedUTC)>=r.custody.launches[1].closedMs&&Date.parse(direct.reviewedUTC)<=Date.now());
  eq([independent.label,independent.reportPin,independent.goPin,independent.custodyVerified,independent.proof.bindings,independent.proof.verifiedRole,independent.proof.health,independent.proof.owners],[x.label,x.report,x.go,true,bindings,true,100,owners]);eq(independent.proof.files,a.files);
  const approved=qualifyVisualViews(rows,seg.captures.map(c=>({...c,review:direct})),{coverageMode:'complete-union'});assert(approved.ok&&!approved.uncovered.length);eq(approved.covered,owners);assert(!seg.wholeShellCredit);
 }
 assert.equal(new Set(histories).size,2);assert.equal(new Set(workers).size,2);return [...pins];
}