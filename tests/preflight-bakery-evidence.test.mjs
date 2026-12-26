// Run in the game root. Set BAKERY_ARCHIVES to the #557 evidence/2026-12-26 directory for a historical checkout.
import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtempSync,readFileSync as read,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {digest} from '../tools/civilization/prestige-owner-claims.mjs';
import {bakeryPreflight} from '../tools/civilization/preflight-bakery-evidence.mjs';
import {verifyReviewedVillageBakery} from '../tools/civilization/reviewed-village-bakery.mjs';

const base=process.env.BAKERY_ARCHIVES??'docs/developer-checkpoints/evidence/2026-12-26';
const historical=digest(read('src/civilization/original-shop-wares.mjs'))==='1f7f3ddf430595b3d8604e6452716e68108fe6c1d799622c355446f44e6ac325';
const dirs=['honeybrook-bakery-catalog-547','dunemillet-bakery-catalog-538'];
const reviews=['b9cecfb57407311586cdbc082d676ff03a447938a5a07282214866f9ae4029cd','30fe6665879acf99bfd6da9674a5a2c9bd6eab431081196b54a1fc7d10fc9f61'];
for(const [i,name] of dirs.entries())test(name+' both authentic sites and typed owner intake',async()=>{
  const dir=join(base,name),j=JSON.parse(read(join(dir,'review.json')));
  const verify=()=>verifyReviewedVillageBakery({...j,readArtifact:h=>read(join(dir,'artifacts',h))});
  if(historical)assert.deepEqual(await verify(),j.pins);
  else await assert.rejects(verify(),/Changed sealed dependency src\/civilization\/original-shop-wares/);
  for(const index of [0,1]){
    const ownerSha256=digest(read(join(dir,['first','second'][index]+'-root-owner.json')));
    const r=await bakeryPreflight({dir,reviewSha256:reviews[i],index,ownerSha256});
    assert.deepEqual(r.missing.map(x=>x.type),historical?[]:['sealed-dependency']);
    assert.equal(r.action,historical?'no-launch':'resolve-sealed-dependency-with-owner');
  }
});

test('flat site preserves custody, role photos and independent exterior checks',async t=>{
  const dir=join(base,dirs[0]),j=JSON.parse(read(join(dir,'review.json'))),a=j.artifacts[0],s=j.sites[0];
  const f=h=>join(dir,'artifacts',h),owner=join(dir,'first-root-owner.json'),v=JSON.parse(read(f(a.visualReport)));
  const temp=mkdtempSync(join(tmpdir(),'bakery-control-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  const put=(n,x)=>{const p=join(temp,n);writeFileSync(p,JSON.stringify(x));return p;};
  const files={'contract.json':put('contract',j.entry.placement),'original-source.json':f(j.entry.sourceVersion),
    'current-owner.json':owner,'pair.json':f(a.pair),'native-report.json':f(s.evidence.bearing.artifactSha256),
    'report.json':f(s.evidence.gameplay.artifactSha256),'private-manifest.json':f(s.scope.runtimeDependenciesSha256),
    'ledger.json':f(a.ledger),'workday.json':f(a.workday),'cold-ledger.json':f(a.coldLedger),
    'cold-workday.json':f(a.coldWorkday),'visit-audit.json':f(a.visitAudit),'far-exterior-visual-replay.json':f(a.visualReport),
    ...Object.fromEntries(Object.entries(a.screenshots).map(([n,h])=>[n,f(h)])),
    ...Object.fromEntries(v.captured.map(c=>[c.imageName,f(c.imageSha256)]))};
  const check=(changes={},proof=owner)=>bakeryPreflight({dir:temp,id:j.entry.canonicalId,version:j.entry.sourceVersion,
    pairSha256:a.pair,ownerSha256:digest(read(proof)),files:{...files,'current-owner.json':proof,...changes}});
  const absent=join(temp,'absent');
  const gaps=await check({'visit-audit.json':absent,'saved.png':absent,'far-exterior-visual-replay.json':absent});
  assert.deepEqual(gaps.missing.map(x=>x.artifact).sort(),['far-exterior-visual-replay.json','original-closed-profile-for-far-exterior','saved.png','visit-audit.json']);
  assert.equal(gaps.action,'restore-original-audit-or-matching-closed-profile');
  const bad=await check({'visit-audit.json':f(j.artifacts[1].visitAudit),'far-exterior-0.png':absent},join(dir,'second-root-owner.json'));
  assert(bad.missing.some(x=>x.type==='custody')&&bad.missing.some(x=>x.type==='owner')&&bad.missing.some(x=>x.artifact==='far-exterior-0.png'));
  const noViews=await check({'far-exterior-visual-replay.json':absent});
  assert.equal(noViews.action,historical?'restore-profile-or-use-installed-exterior-only':'resolve-sealed-dependency-with-owner');
  const wrongSeal=await check({'visual-manifest.json':f(a.pair)});
  assert(wrongSeal.missing.some(x=>x.artifact==='visual-manifest.json'&&x.type==='invalid'));
  const missingReport=await check({'report.json':absent,'original-source.json':f(a.pair)});
  assert(missingReport.missing.some(x=>x.artifact==='report.json')&&missingReport.missing.some(x=>x.artifact==='original-source.json'));
  v.captured[0].frame.drawn=[];
  const broken=await check({'far-exterior-visual-replay.json':put('changed-frame',v)});
  assert(broken.missing.some(x=>x.type==='exterior'));
});
