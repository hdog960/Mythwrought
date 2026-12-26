// Read-only, one exact site per call. No approval, placement authority or browser launch.
// node tools/civilization/preflight-bakery-evidence.mjs PLAN.json
// Flat plan {dir,id,version,pairSha256,ownerSha256,files?}. files maps logical filenames to actual paths.
// Map 'current-owner.json', 'original-source.json', 'profile', 'far-exterior-visual-replay.json',
// 'visual-manifest.json' and capture names in files when split. The installed visualUnion format
// needs its own seal. Input owner pins come from the owner, never from the untrusted directory.
// Missing visit audit takes priority. Preserve the closed profile before any supplemental view.
// Catalog plan {dir,reviewSha256,index:0|1,ownerSha256}. Paths are relative to the working directory.
import assert from 'node:assert/strict';
import {readFileSync as read,existsSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {villageBakeries} from '../../src/civilization/original-village-bakeries.mjs';
import {checkColdCustody,readDocumentHistory,readSessions} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import {sourceOwnerKeys,MAX_VIEWS} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {digest as sha,nativeOwnerGeometry} from './prestige-owner-claims.mjs';
import {verifyVillageBakerySite} from './reviewed-village-bakery-job.mjs';

const pin=/^[a-f0-9]{64}$/,hash=x=>sha(JSON.stringify(x));
const names={native:'native-report.json',pair:'pair.json',manifest:'private-manifest.json',report:'report.json',
  ledger:'ledger.json',workday:'workday.json',coldLedger:'cold-ledger.json',coldWorkday:'cold-workday.json',visitAudit:'visit-audit.json'};
const shots=['front','counter','buy-quote','sell-quote','trade','restocked','saved','cold-counter'].map(n=>n+'.png');
const visual='far-exterior-visual-replay.json';

function exactOwner(o,pair,contract,native) {
  const road=JSON.parse(native).results.find(r=>r.canonicalId===contract.canonicalId&&r.sourceVersion===contract.sourceVersion).accepted.institutionRoad;
  const g=nativeOwnerGeometry(JSON.parse(pair),contract,o.self?(road?.network?.flat()??road?.course):undefined);
  assert(o.state==='pending-root-reservation' && o.grantsPlacementAuthority===false && !o.conflicts.length && !o.unresolved.length);
  assert(Number.isSafeInteger(o.queueRevision)&&pin.test(o.snapshotSha256)&&pin.test(o.archiveSha256));
  assert(o.geometry||o.candidate);
  for(const x of [o.geometry,o.candidate])if(x)assert.deepEqual(x,g);
  assert.equal(o.geometrySha256,hash([JSON.stringify([g.owner,g.version,g.seed,g.origin]),g.site,g.dimensions,g.turns,
    g.road,g.placementSha256,g.pavingSha256]));
  if(o.pairSha256)assert.equal(o.pairSha256,sha(pair));
  if(o.contractSha256)assert.equal(o.contractSha256,hash(contract));
  if(o.self)assert(o.self.pairSha256===sha(pair)&&o.self.nativeReportSha256===sha(native)&&pin.test(o.self.claimSha256));
  assert.equal(o.existing.length,o.self?1:0);
}

function coverage(bp,run,v,raw,manifest) {
  const union=v.visualUnion,views=(union??v).captured;
  assert(JSON.parse(manifest).assets['./']);
  if(union){
    assert(v.installed&&!v.verified&&!v.jobReady&&!v.failure&&union.ok);
    assert.deepEqual([v.canonicalId,v.sourceVersion,v.scope,v.pairSha256,v.manifestSha256],
      [run.canonicalId,run.sourceVersion,run.scope,sha(raw.pair),sha(manifest)]);
  }else{
    assert(v.coldServiceWorker && !v.uncovered.length && manifest.equals(raw.manifest));
    assert.deepEqual([v.id,v.sourceVersion,v.originalReportSha256,v.manifest],
      [run.canonicalId,run.sourceVersion,sha(raw.report),sha(manifest)]);
  }
  const [x,y,z]=run.plot.origin,rows=bp.voxels.map(p=>({at:[x+p.x,y+p.y,z+p.z]}));
  const owners=sourceOwnerKeys(rows),covered=new Set();
  assert(views.length && views.length<=MAX_VIEWS && new Set(views.map(c=>c.label)).size===views.length);
  for(const c of views){
    const [a,,b]=c.seat;
    assert(c.ready&&c.label&&c.seat.length===3&&c.seat.every(Number.isSafeInteger));
    assert(a<x||a>=x+bp.extents.x||b<z||b>=z+bp.extents.z);
    // Recompute from real frames. A plan, stored witness or image digest cannot grant review.
    const w=visualFrameHandoff(rows,c.frame,{target:c.target,priorFrame:c.priorFrame});
    assert(w.ready||(w.reason==='camera-selection'&&w.legal&&w.aimed&&w.fresh&&w.healthy&&w.expected.length&&
      !w.missing.length&&!w.pending.length&&!w.notDrawn.length));
    for(const k of w.expected)covered.add(k);
  }
  assert.deepEqual([...covered].sort(),owners);
}

export async function bakeryPreflight(plan) {
  const {dir,files={},index,ownerSha256,reviewSha256}=plan;
  const path=n=>files[n]??join(dir,n),missing=[];
  const need=(type,artifact,expected)=>{missing.push({type,artifact,...(expected&&{sha256:expected})});};
  function load(n,expected,store=false){
    try{
      if(store)assert(pin.test(expected));
      const b=read(store?join(dir,'artifacts',expected):path(n));
      assert(b.length&&(!expected||sha(b)===expected));return b;
    }catch(e){need(e.code==='ENOENT'?'missing':'invalid',n,expected);}
  }
  let {id,version,pairSha256}=plan,contract,a,s;
  if(reviewSha256){
    const j=JSON.parse(load('review.json',reviewSha256));
    assert(index===0||index===1);
    s=j.sites[index];a=j.artifacts.find(x=>x.site===s.scope.site);
    contract=j.entry.placement;id=j.entry.canonicalId;version=j.entry.sourceVersion;pairSha256=a.pair;
    assert.equal(new Set(j.sites.map(x=>x.scope.seed)).size,2);
    for(const k of ['settingsSave','offlineRecovery'])assert.equal(s.evidence[k].artifactSha256,s.evidence.gameplay.artifactSha256);
    assert.equal(s.evidence.bearing.artifactSha256,s.evidence.road.artifactSha256);
  }
  const row=villageBakeries.find(r=>r.canonicalId===id&&r.sourceVersion===version);
  assert(row&&pin.test(pairSha256),'Exact source and site pins required');
  const get=(n,h)=>load(n,h,!!s),raw={screenshots:{}};
  const source=get('original-source.json',version);
  const owner=pin.test(ownerSha256)?load(s?['first','second'][index]+'-root-owner.json':'current-owner.json',ownerSha256):
    need('owner','ownerSha256');
  const placement=s?Buffer.from(JSON.stringify(contract)):load('contract.json',row.placementContractSha256);
  const pins={...a,pair:pairSha256,native:s?.evidence.bearing.artifactSha256,report:s?.evidence.gameplay.artifactSha256,
    manifest:s?.scope.runtimeDependenciesSha256};
  for(const [k,n] of Object.entries(names))raw[k]=get(n,pins[k]);
  let run;
  if(raw.report)try{
    run=JSON.parse(raw.report);
    assert(run.verified&&run.installed&&run.jobReady&&run.canonicalId===id&&run.sourceVersion===version&&run.pairSha256===pairSha256);
    assert(run.saved==='World edits verified and saved'&&run.cold.origin==='ECONNREFUSED'&&run.cold.exactOwners&&run.cold.fromServiceWorker);
    if(s){
      const pair=JSON.parse(raw.pair);
      assert.deepEqual([run.scope.site,run.scope.seed,run.scope.generator,run.plot.origin,sha(pair.placement),sha(pair.paving)],
        [s.scope.site,s.scope.seed,s.scope.generator,s.scope.origin,s.scope.placementSha256,s.scope.pavingSha256]);
    }
  }catch{need('installed-job','report.json');}
  for(const n of shots)raw.screenshots[n]=get(n,a?.screenshots[n]??run?.screenshots?.[n]);
  if(owner&&placement&&raw.pair&&raw.native)try{
    assert.equal(sha(placement),row.placementContractSha256);
    exactOwner(JSON.parse(owner),raw.pair,JSON.parse(placement),raw.native);
  }catch{need('owner','exact-geometry');}
  const profile=path('profile'),vb=get(visual,a?.visualReport);
  async function checkProfile(){
    const sessions=await readSessions(profile),documentHistory=await readDocumentHistory(profile,run.custody);
    checkColdCustody(run.custody,{sessions,documentHistory,launcherSha256:run.custody.launcherSha256});
  }
  let recoverable=false;
  if(run)try{
    if(raw.visitAudit)checkColdCustody(run.custody,JSON.parse(raw.visitAudit));
    else if(existsSync(profile)){
      await checkProfile();
      recoverable=true; // Never write an audit or substitute it for missing receipt bytes.
    }
  }catch{need('custody','visit-audit.json');}
  if(Object.keys(names).every(k=>raw[k])&&shots.every(n=>raw.screenshots[n]))try{
    const receipt=verifyVillageBakerySite(raw);
    if(!s&&existsSync(path('job-ready-receipt.json')))load('job-ready-receipt.json',sha(JSON.stringify(receipt,null,2)+'\n'));
  }catch(e){
    const dep=/Changed sealed dependency (\S+)/.exec(e.message);
    if(dep)need('sealed-dependency',dep[1]);else need('raw-site','verifyVillageBakerySite');
  }
  const storedManifest=s?get('visual-manifest.json',a.visualManifest):undefined;
  if(vb)try{
    const v=JSON.parse(vb),views=(v.visualUnion??v).captured,seal=v.visualUnion?v.manifestSha256:v.manifest;
    assert(pin.test(seal));
    const m=s?storedManifest:files['visual-manifest.json']||seal!==run?.manifestSha256?
      load('visual-manifest.json',seal):raw.manifest;
    if(a)assert.deepEqual(a.visualImages.toSorted(),views.map(c=>c.imageSha256).sort());
    for(const c of views){
      assert(/^[\w.-]+\.png$/.test(c.imageName)&&pin.test(c.imageSha256));
      const image=get(c.imageName,c.imageSha256);
      if(image&&!(image.length>1000&&image.subarray(0,8).toString('hex')==='89504e470d0a1a0a'))need('invalid',c.imageName);
    }
    if(m&&run&&source&&raw.manifest&&raw.pair)coverage(JSON.parse(source),run,v,raw,m);
  }catch{need('exterior','complete-owner-union');}
  if(!s&&(!vb||missing.some(m=>m.type==='exterior'))&&!recoverable){
    try{await checkProfile();}catch{need('profile','original-closed-profile-for-far-exterior');}
  }
  if(!vb&&s)for(const h of a.visualImages)get('visual-image',h);
  const has=t=>missing.some(m=>m.type===t),audit=missing.some(m=>m.artifact==='visit-audit.json');
  const action=audit?(recoverable?'extract-verified-closed-audit-before-reopen':'restore-original-audit-or-matching-closed-profile'):
    has('sealed-dependency')?'resolve-sealed-dependency-with-owner':
    has('owner')||missing.some(m=>m.artifact.endsWith('owner.json'))?'obtain-exact-owner-proof':
    !missing.length?'no-launch':has('profile')&&missing.length===2?'restore-profile-or-use-installed-exterior-only':
    missing.length===1&&(has('exterior')||missing[0].artifact===visual)&&!s?'capture-far-exterior-only':
    'restore-exact-artifacts-and-recheck';
  return {missing,action};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let result;
  try{result=await bakeryPreflight(JSON.parse(read(process.argv[2])));}
  catch{result={missing:[{type:'binding',artifact:'plan-or-review'}],action:'restore-exact-input-pins'};}
  console.log(JSON.stringify(result));if(result.missing.length)process.exitCode=2;
}
