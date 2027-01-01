import{verifyAdaptiveActualPhase}from'./Grand-Oak-B-hardware-stage/tools/civilization/b1-adaptive-actual-union.mjs';import{sourceOwnerKeys}from'./Grand-Oak-B-hardware-stage/tests/helpers/civ-prestige-visual-views.mjs';// Private verifier for Root's actual evidence. No write, admission or ticket issuance.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyLedgerJobArtifacts} from './Grand-Oak-B-hardware-stage/tools/civilization/reviewed-ledger-job.mjs';
import {qualifyVisualViews} from './Grand-Oak-B-hardware-stage/tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from './Grand-Oak-B-hardware-stage/tests/helpers/civ-prestige-visual-handoff.mjs';
import {fullSourceEnvelope,projectSourceEnvelopeBounds} from './Grand-Oak-B-hardware-stage/tools/civilization/source-composition-screen.mjs';
import {verifyUnionActualPhase} from './Grand-Oak-B-hardware-stage/tools/civilization/installed-render-practical-contract-DOT.mjs';
import {eq,hash,sha,identity,physical,projection,validate,checkNative,canvas,exact,pin} from './Grand-Oak-B-hardware-stage/tools/civilization/b1-plan.mjs';
import {occupancy} from './Grand-Oak-B-hardware-stage/tests/helpers/b1-finance-union.mjs';
import {readCells} from './Grand-Oak-B-hardware-stage/tools/civilization/b1-bank-cells.mjs';
import {cases} from './Grand-Oak-B-hardware-stage/tools/civilization/b1-pins.mjs';
export const family='business1-two-town-banks-practical-v1';
export async function reviewSite(get){
 const doc=k=>JSON.parse(get(k)),role=doc('actual-job-report.json'),proof=await verifyLedgerJobArtifacts(get);
 const c=exact(role.scope,role.plot),b=doc('original.json'),pair=doc('native-pair.json'),native=doc('native-report.json');
 checkNative(c,native,pair,proof.nativePairSha256);
 const id=identity(c,proof.manifestSha256,proof.nativePairSha256,proof.nativeReportSha256);
 const rows=await physical(c,b);projection(c,rows,b);await readCells(c,pair,rows);
 const plan=doc('exterior-plan.json');eq(sha(get('exterior-plan.json')),role.planSha256);validate(c,plan,id,rows);
 eq(role.prestigeQualification.length,2);
 for(const marker of role.prestigeQualification)eq([marker.active,marker.naturalBirthAllowed,marker.site,marker.seed,marker.generator,marker.placementSha256,marker.pavedStageSha256],[true,false,c.scope.site,c.scope.seed,c.scope.generator,...(c.plot.canonicalId==='r2:bank:temperate:large:03'&&c.plot.sourceVersion==='65c233aa302f7640372aa9a67f409136f9044320dac8418cbbbd06ae85af786b'&&c.contractSha256==='164c84d0b2c54fb5047853c8f454de07ea88400e50dcd9e4e0965dc218f6cafb'?[c.placementSha256,c.pavingSha256]:[c.dryPlacement,c.dryPaving])]);
 const images=Object.entries(role.screenshots).map(([k,v])=>({name:k+'.png',sha256:v,accepted:true}));
 const labels=[];
 for(const phase of ['warm','cold']){
  labels.push(phase+'-boot');
  if(phase==='cold')labels.push('cold-before-role','cold-after-role');
  const prefix=phase+'-',union=role[phase+'Union'],visual=doc(prefix+'source-visual-report.json');
  eq(union.sha256,sha(get(prefix+'source-visual-report.json')));eq(visual.phase,phase);
  const layout=doc(prefix+'layout.json');
  assert(layout.ready&&layout.stableFrames>=3&&layout.samples.length>=3);
  for(const q of layout.samples.slice(-3)){eq(q.renderPreset,'balanced');eq(q.drawing,{width:canvas.width,height:canvas.height});}
  const verifiedPhysical=[];for(const tag of ['before','after']){
   const d=doc(prefix+'physical-'+tag+'.json');eq(hash(d),union[tag]);
   for(const k in id)eq(d[k],id[k]);eq([d.phase,d.tag,d.rowsSha256],[phase,tag,hash(rows)]);
   const exactPhysical=occupancy(rows,d.obs);eq(d.evidence,exactPhysical);assert(exactPhysical.ok);verifiedPhysical.push(tag);
  }
  const captures=visual.visualUnion.captured;
  for(const [i,v] of captures.entries()){
   eq(v.imageName,'source-exterior-'+i+'.png');eq(v.actualUnionFrames,v.broadFrames);
   eq(v.frame,v.broadFrames.at(-1));eq(v.canvas,{width:canvas.width,height:canvas.height});
   for(const f of v.broadFrames.slice(-4))eq(f.pose.seed,c.scope.seed);
   for(const k of ['before','after']){
    const name=phase+'-'+v.label+'-'+k;
    labels.push(name);const p=role.healthChecks.find(x=>x.phase===name).customer;
    assert(Math.abs(p.feet-v.seat[1])<=.025&&Math.hypot(p.x-v.seat[0]-.5,p.z-v.seat[2]-.5)<.04);
   }
   images.push({name:prefix+v.imageName,sha256:v.imageSha256,accepted:true});
  }
  if(phase==='warm')labels.push('warm-before-role','warm-after-role','warm-after-save');
  else labels.push('cold-visual-complete');
  if(plan.adaptivePolicy==='b1-source-bound-adaptive-union-v1'){eq(visual.schema,'mythwrought.b1-adaptive-actual-union-candidate.v1');for(const [k,v]of Object.entries(id))eq(visual[k],v);assert(visual.installed&&visual.candidateOnly&&!visual.verified&&!visual.admitted&&!visual.jobReady&&visual.imageReviewPending&&visual.visualOnly&&!visual.workdayReplayed&&!visual.saveInvoked&&!visual.tradeInvoked);eq([visual.engine.seed,visual.engine.generator,visual.engine.saveLease],[id.scope.seed,id.scope.generator,true]);const chosen=captures;const check=verifyAdaptiveActualPhase({plan,rows,captures:chosen,readImage:k=>get(prefix+k),visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds,sourceOwnerKeys,ownerColumns:plan.ownerColumns,requireRootReview:false,verifyPhysical:()=>JSON.stringify(verifiedPhysical)===JSON.stringify(['before','after'])});eq(check.covered,c.owners);eq(visual.visualUnion.covered,c.owners);eq(visual.visualUnion.uncovered,[]);}else throw Error('B convergence exact policy mandatory');
 }
 eq(role.healthChecks.map(x=>x.phase),labels);
 for(const h of role.healthChecks){
  eq([h.state,h.measured?.authority,h.measured?.health,h.firstHealth,h.lease,h.customer.seed,h.customer.onGround,h.customer.creative,h.readinessFault,h.incident],['ready','canonical',100,100,true,c.scope.seed,true,false,undefined,undefined]);
  assert(Number.isFinite(h.measured.elapsed)&&h.measured.elapsed>=0);
 }
 for(const image of images){eq(sha(get(image.name)),image.sha256);delete image.accepted}
 return {authority:false,actualVerifiedWithoutVisualAcceptance:true,proof,images,all23ActualOwnerUnion:true,allPhysicalExact:true,directRootVisualPending:true};
}
import fs from 'node:fs';
const D=import.meta.dirname.replaceAll('\\','/')+'/',L=D+'root-live-B-hardware/',rawPin=process.argv[2];assert(/^[0-9a-f]{64}$/.test(rawPin));eq(sha(read(L+'actual-job-report.json')),rawPin);const raw=JSON.parse(read(L+'actual-job-report.json'));assert(raw.verified&&raw.jobReady&&!raw.admitted&&!raw.failure&&!raw.errors.length);eq(raw.hardwareRenderer,['warm','cold'].map(phase=>({phase,renderer:'ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)',vendor:'Google Inc. (Intel)',contextLost:false,webgl2:true})));const receipt=await reviewSite(k=>read(L+k));assert(receipt.proof.scope.site==='civ:surface-v1:27051:4:3');const file=L+'independent-actual-audit-hardware.json';fs.writeFileSync(file,JSON.stringify({...receipt,rawPin,hardwareRenderer:raw.hardwareRenderer},null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({file,sha:sha(read(file)),images:receipt.images,proof:receipt.proof,authority:false}));
