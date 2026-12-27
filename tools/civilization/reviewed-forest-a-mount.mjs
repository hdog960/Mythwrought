// An independent visual rider on one exact historical job. No stored-run flag
// can authorize it. The owner supplies the approved review hash out of band.
import assert from 'node:assert/strict';
import {sha} from './shop-cohort-roles.mjs';
import {forestGeometry} from './forest-a-geometry.mjs';
import {planForestA,visualManifest} from './forest-a-plan.mjs';
import {verifyForestVisit} from './forest-a-visit.mjs';
import {verifyForestFrames} from './forest-a-visual-proof.mjs';
import {verifyFreshForestPixels} from './forest-a-pixels.mjs';
import {qualifyVisualViews} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {verifyScreenshotPng} from '../../tests/block-packs/pack-1/png-proof.mjs';
import {mountSchema,parentPins,runner,runnerPin,readLocal,visualOnly,checkAOwner,
  checkMountLedger,openForestBuild} from './forest-a-mount.mjs';

const same=assert.deepStrictEqual,hex=/^[a-f0-9]{64}$/;
const pin=p=>assert.match(p??'',hex,'Missing mounted visual pin');
export const directSchema='mythwrought.reviewed-forest-a-fresh-visual.v1';
export function checkParent(job,{entry,site,artifact:a}){
  same([entry.canonicalId,entry.sourceVersion,entry.role,entry.biome,entry.classes,entry.placement],
    [job.plot.canonicalId,job.plot.sourceVersion,job.role,job.entry.biome,['village'],job.entry.placement],'Wrong A original');
  for(const [k,v]of Object.entries(job.site.subject))same(site.subject[k],v,'Wrong historical subject '+k);
  for(const [k,v]of Object.entries(job.site.scope))same(site.scope[k],v,'Wrong A scope '+k);
  assert.equal(site.scope.cohortOwnerPairSha256,undefined);
  for(const [k,v]of Object.entries(job.site.evidence))same(site.evidence[k]?.artifactSha256,v.artifactSha256,'Missing historical '+k);
  for(const [k,v]of Object.entries(job.artifact))same(a[k],v,'Changed historical '+k);
  same(Object.keys(a).sort(),[...Object.keys(job.artifact),'forestVisualMount','visualImages','directVisualReviewSha256'].sort(),
    'Separate fresh visual field set required');
}
const exactActualAClosure={"butcher":{"runSha256":"1c43981a89c240ef0601fa5535c6923a21870a30543693fc50bf6848716c993c","changes":{"tools/civilization/shop-cohort-native.mjs":{"current":"9a0465c62c7a5ec38395e02521d79b4c42174abdb33ca6dc035f77989454a6a3","old":"4c40d65160794e158cc9c550f18c1df93ecd160e898e6b7c7d62fcaca5ffa2e4"},"tools/civilization/reviewed-shop-cohort.mjs":{"current":"a4b21123201d58e4005e91627a347cb3c1ccbaca2ae782895c29404da7d7dcb0","old":"d36a4b846efd1431d49d66eb20239c97d2083a44baf27831c28a0fe882838134"},"tools/civilization/reviewed-forest-a-mount.mjs":{"selfVerifier":true,"old":"4f8db6d8c3301c2364ecea2d8edc757b59e4708e201e4ef1f2d095a7407b9bdd"}},"dispatchSha256":"10afa8e5ea6b99e7995a7936da292f92dec3b1b97bb6255dd4c77b9efb6f89a7"},"blacksmith":{"runSha256":"eba9d29c5617f2de9d67a23ccd3116cbe0242c4d6b9af69b450c529dd0f6d0f2","changes":{"tools/civilization/shop-cohort-native.mjs":{"current":"9a0465c62c7a5ec38395e02521d79b4c42174abdb33ca6dc035f77989454a6a3","old":"4c40d65160794e158cc9c550f18c1df93ecd160e898e6b7c7d62fcaca5ffa2e4"},"tools/civilization/forest-a-plan.mjs":{"current":"848176154e31b78de3f6b0043de010c91fe9bb59cb7db20a8d63defa0eb4e930","old":"71b385a967c00d8ef7ec0db3366acf8b95f1a7b47c2492c1c32d26e2eaaf7ea6"},"tools/civilization/reviewed-shop-cohort.mjs":{"current":"a4b21123201d58e4005e91627a347cb3c1ccbaca2ae782895c29404da7d7dcb0","old":"d36a4b846efd1431d49d66eb20239c97d2083a44baf27831c28a0fe882838134"},"tools/civilization/reviewed-forest-a-mount.mjs":{"selfVerifier":true,"old":"4f8db6d8c3301c2364ecea2d8edc757b59e4708e201e4ef1f2d095a7407b9bdd"}},"dispatchSha256":"2f17e92b547d439003869e953272c5388ec8b0a3c6debddf76639cb6960191f1"}};
export function checkVisualDispatch(d,assets,historical=new Map()){
  same([d.runner,d.runnerSha256,d.manifestSha256],[runner,runnerPin(),visualManifest]);
  assert.equal(d.pins[runner],d.runnerSha256);
  for(const name of ['forest-a-archive','forest-a-geometry','forest-a-plan','forest-a-pixels','forest-a-mount',
    'forest-a-visual-proof','forest-a-visit','reviewed-forest-a-mount'])pin(d.pins['tools/civilization/'+name+'.mjs']);
  for(const [path,hash] of Object.entries(d.pins)){
    assert(/^(?:tools|tests|scripts|src|assets)\/[\w./-]+$/.test(path)&&!path.includes('..'),'Unexpected runner path');
    const current=assets['./'+path]??sha(readLocal(path));
    if(hash!==current){const approved=historical.get(path);assert(approved&&approved.old===hash&&(approved.selfVerifier||approved.current===current),'Different visual runner dependency '+path);}
  }
}
export function checkScreens(job,checked,run,canvas,screen){
  const {capture:c,readbackSha256,screenSha256}=run;
  same([sha(screen),sha(canvas)],[screenSha256,c.imageSha256]);
  assert(![canvas,screen].some(b=>Object.values(job.pins).includes(sha(b))),'Archived image reuse');
  const stats=verifyFreshForestPixels(canvas,readbackSha256);
  same(run.pixels,stats);
  same(verifyScreenshotPng(screen,{width:932,minHeight:520}).height,520);
  verifyForestFrames(job,checked,c,canvas);
}

export function checkObservation(job,run,owner,assets,geometry,ledger){
  same([run.schema,run.mode,run.parent,run.owner,run.runnerSha256,run.manifestSha256],
    [mountSchema,visualOnly,parentPins(job),owner,runnerPin(),visualManifest],'Different visual parent or invented custody');
  same(Object.keys(run).sort(),('schema mode parent owner runnerSha256 manifestSha256 configSha256 dispatchSha256 browser '+
    'planSha256 preflightSha256 origin visit shell empty installed originClosed stoppedMs document leaseMs '+
    'before after captures errors').split(' ').sort(),'Unrecognized visual claim');
  same([run.empty,run.installed,run.errors,run.originClosed],[[0,0,0],true,[],'ECONNREFUSED']);
  for(const p of [run.configSha256,run.dispatchSha256,run.browser.executableSha256,run.browser.moduleSha256,
    run.browser.packageSha256,run.planSha256])pin(p);
  assert(run.origin!==job.custody.origin,'Historical launch cannot stand in for a new visit');
  verifyForestVisit(run.visit,run.origin);
  const visit=run.visit.custody.launches[0];
  assert(Number.isSafeInteger(run.stoppedMs)&&run.stoppedMs>=visit.visits[0].ms&&run.stoppedMs<=visit.navigationStarts[1].ms);
  same([run.shell.state,run.shell.verified],['activated',Object.keys(assets).length-2]);
  assert(run.shell.cache.startsWith('mythwrought-m5-shell-'));
  same(run.document,{url:run.origin+'/?alpha-preview',status:200,offline:true,serviceWorker:true,htmlSha256:assets['./']});
  assert(Number.isFinite(run.leaseMs)&&run.leaseMs>0&&run.leaseMs<30000);
  const geometrySha256=sha(geometry),ledgerSha256=checkMountLedger(job,ledger);
  for(const state of [run.before,run.after]){
    same(state,{geometrySha256,ledgerSha256,lease:true,offline:true,health:100,incident:null,glError:0,lost:false,
      faults:[],seed:job.scope.seed,generator:job.scope.generator});
  }
}

export async function verifyReviewedForestMount({entry,site,artifact:a,readArtifact,used,review}){
  const tag=a.forestVisualMount;
  assert(review&&review.reviewSha256&&review.reviewSha256===a.directVisualReviewSha256,'Independent visual review pin required');
  same(tag,{schema:mountSchema,runSha256:tag.runSha256});
  const pins=new Set();
  const open=async p=>{
    pin(p);
    const raw=Buffer.from(await readArtifact(p));
    assert.equal(sha(raw),p,'Changed visual bytes');
    pins.add(p);
    return raw;
  };
  const direct=JSON.parse(await open(review.reviewSha256));
  same([direct.schema,direct.runSha256,direct.accepted],[directSchema,tag.runSha256,true],'Unapproved visual observation');
  const run=JSON.parse(await open(tag.runSha256));
  const {job,manifestBytes,assets}=await openForestBuild(entry.role,(_,p)=>open(p));
  checkParent(job,{entry,site,artifact:a});
  // The stock historical role verifier has already checked the submitted proof.
  // Require the same archived bytes as the pinned historical reader as well.
  for(const p of [job.plot.sourceVersion,...Object.values(job.pins)])same(await open(p),job.readArtifact(p));
  const owner=checkAOwner(job,review);
  same(direct,{schema:directSchema,runSha256:tag.runSha256,accepted:true,canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,
    site:job.scope.site,archivedReportSha256:job.pins.report,images:run.captures.flatMap(v=>[v.capture.imageSha256,v.screenSha256]),
    pixelSha256:run.captures.map(v=>v.readbackSha256),configSha256:run.configSha256,dispatchSha256:run.dispatchSha256,owner},'Different owner review');
  same(a.visualImages,direct.images);
  const unique=[...direct.images,...run.captures.map(v=>v.readbackSha256),tag.runSha256,review.reviewSha256,run.visit.profileId,
    run.visit.documentHistory.sha256,run.visit.sessions[0].sha256];
  assert(new Set(unique).size===unique.length&&unique.every(p=>!used.has(p)),'Reused profile, image or visual proof');
  const actualDispatch=JSON.parse(await open(run.dispatchSha256)),approval=exactActualAClosure[entry.role],historical=new Map();
  assert(approval&&approval.runSha256===tag.runSha256&&approval.dispatchSha256===run.dispatchSha256,'Unreviewed exact A dispatch migration');
  for(const [path,change] of Object.entries(approval.changes)){assert.equal(actualDispatch.pins[path],change.old);await open(change.old);historical.set(path,change);}
  checkVisualDispatch(actualDispatch,assets,historical);
  const expected=await forestGeometry(job);
  checkObservation(job,run,owner,assets,expected,await open(run.before.ledgerSha256));
  same(await open(run.before.geometrySha256),Buffer.from(JSON.stringify(expected)),'Different live readback');
  const checked=await planForestA(job.input,manifestBytes);
  same(await open(run.planSha256),Buffer.from(JSON.stringify(checked.plan)));
  same(run.preflightSha256,checked.preflightSha256??null);
  if(checked.broad)same(await open(run.preflightSha256),Buffer.from(JSON.stringify(checked.broad)));
  assert.equal(run.captures.length,2);
  for(const [i,row] of run.captures.entries()){
    const [view]=checked.plan.views.slice(i,i+1),single={...checked,plan:{...checked.plan,views:[view]},...(checked.broad&&{broad:{...checked.broad,cameraCohorts:[[view]]}})};
    checkScreens(job,single,row,await open(direct.images[2*i]),await open(direct.images[2*i+1]));
  }
  const union=qualifyVisualViews(checked.rows,run.captures.map(row=>({...row.capture,review:direct})),{coverageMode:'strict'});
  assert(union.ok&&!union.uncovered.length);same(union.owners,checked.owners);
  for(const key of unique)used.add(key);
  return [...pins];
}
