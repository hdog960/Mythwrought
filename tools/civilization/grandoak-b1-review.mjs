import{verifyAdaptiveActualPhase}from'./grandoak-b1-adaptive-actual-union.mjs';import{sourceOwnerKeys}from'../../tests/helpers/civ-prestige-visual-views.mjs';// Private verifier for Root's actual evidence. No write, admission or ticket issuance.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyLedgerJobArtifacts} from './reviewed-ledger-job.mjs';
import {qualifyVisualViews} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {fullSourceEnvelope,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
import {verifyUnionActualPhase} from './installed-render-practical-contract-DOT.mjs';
import {eq,hash,sha,identity,physical,projection,validate,checkNative,canvas,exact,pin} from './grandoak-b1-plan.mjs';
import {occupancy} from '../../tests/helpers/b1-finance-union.mjs';
import {readCells} from './grandoak-b1-bank-cells.mjs';
import {cases} from './grandoak-b1-pins.mjs';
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
 const review=doc('root-review.json');
 eq([review.reviewer,review.site,review.sourceVersion,review.reportSha256,review.accepted,review.ownerReviewed,review.wholeShell,review.roof,review.grounding,review.foreground,review.role],
 ['Root',c.scope.site,b.id===proof.id&&proof.version,proof.reportSha256,true,true,true,true,true,true,true]);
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
  if(plan.adaptivePolicy==='b1-source-bound-adaptive-union-v1'){eq(visual.schema,'mythwrought.b1-adaptive-actual-union-candidate.v1');for(const [k,v]of Object.entries(id))eq(visual[k],v);assert(visual.installed&&visual.candidateOnly&&!visual.verified&&!visual.admitted&&!visual.jobReady&&visual.imageReviewPending&&visual.visualOnly&&!visual.workdayReplayed&&!visual.saveInvoked&&!visual.tradeInvoked);eq([visual.engine.seed,visual.engine.generator,visual.engine.saveLease],[id.scope.seed,id.scope.generator,true]);const chosen=captures.map(v=>({...v,review:{...review.images.find(x=>x.name===prefix+v.imageName&&x.sha256===v.imageSha256),reviewer:review.reviewer}}));const check=verifyAdaptiveActualPhase({plan,rows,captures:chosen,readImage:k=>get(prefix+k),visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds,sourceOwnerKeys,ownerColumns:plan.ownerColumns,verifyPhysical:()=>JSON.stringify(verifiedPhysical)===JSON.stringify(['before','after'])});eq(check.covered,c.owners);eq(visual.visualUnion.covered,c.owners);eq(visual.visualUnion.uncovered,[]);}else{const checked=verifyUnionActualPhase({plan,identity:id,rows,receipt:visual,readImage:k=>get(prefix+k),qualifyVisualViews,visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds});
  eq(checked.covered,c.owners);
  const judged=qualifyVisualViews(rows,captures.map(v=>({...v,review:review.images.find(x=>x.name===prefix+v.imageName&&x.sha256===v.imageSha256)})),{coverageMode:'complete-union'});
  assert(judged.ok);eq(judged.covered,c.owners);}
 }
 eq(role.healthChecks.map(x=>x.phase),labels);
 for(const h of role.healthChecks){
  eq([h.state,h.measured?.authority,h.measured?.health,h.firstHealth,h.lease,h.customer.seed,h.customer.onGround,h.customer.creative,h.readinessFault,h.incident],['ready','canonical',100,100,true,c.scope.seed,true,false,undefined,undefined]);
  assert(Number.isFinite(h.measured.elapsed)&&h.measured.elapsed>=0);
 }
 const sort=q=>q.toSorted((a,b)=>a.name.localeCompare(b.name));eq(sort(review.images),sort(images));
 return proof;
}
export async function historical(spec,readCommitted,bytes){
 const {expected:e,artifacts:a}=spec;
 const dir=e.receiptPath.slice(0,e.receiptPath.lastIndexOf('/')+1);
 const get=name=>{
  assert(/^[\w.-]+$/.test(name)&&!name.includes('..'));
  const r=a[name];eq(r.path,dir+name);
  const b=readCommitted(e.head,r.path);eq(sha(b),pin(r.sha256));return b;
 };
 eq(get('actual-job-report.json'),bytes.report);eq(get('native-pair.json'),bytes.pair);
 const proof=await reviewSite(get);
 eq(proof,JSON.parse(bytes.receipt));eq(proof.placementContractSha256,e.contractSha256);
 const slot=exact(proof.scope,JSON.parse(bytes.report).plot).slot;
 assert(slot.endsWith('A'));const b=cases[slot.slice(0,2)+'B'];
 eq([spec.target.id,spec.target.version,spec.target.site,spec.target.seed],[b.plot.canonicalId,b.plot.sourceVersion,b.scope.site,b.scope.seed]);
 return {...proof,site:proof.scope.site,seed:proof.scope.seed,pairSha256:proof.nativePairSha256};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const dir=resolve(process.argv[2]);
 console.log(JSON.stringify(await reviewSite(k=>read(join(dir,k))),null,2));
}


