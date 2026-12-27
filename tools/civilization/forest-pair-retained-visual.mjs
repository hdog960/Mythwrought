// Read only supplemental exterior evidence. The caller independently opens the
// retained paid workday, Save and cold recovery before invoking this check.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originalModuleStaticPlacements} from '../../src/civilization/settlement-materializer.mjs';
import {qualifyVisualViews,sourceOwnerKeys,MAX_VIEWS} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {verifyBroadForgeDispatch,verifyFreshBroadForgeActual} from './require-broad-forge-preflight.mjs';
import {assertShopWarmVisualEngine} from './shop-warm-exterior-plan.mjs';
import {forestRows} from './shop-cohort-native.mjs';

const same=assert.deepStrictEqual, hex=/^[a-f0-9]{64}$/;
const noReplay=r=>{
  same([r.visualOnly,r.workdayReplayed,r.tradeInvoked,r.saveInvoked],[true,false,false,false],
    'Separate visual-only run required without workday, trade or Save');
  assert(!r.jobReady && !r.admitted && !r.trades?.length && !r.saved && !r.cold && !r.errors?.length && !r.failure,
    'Conflicting run evidence');
};

async function checkShop(v,source,images,open) {
  same([v.schema,v.sourceVersion,v.sourcePayloadSha256,v.verified,v.imageReviewPending,v.offlineRecoveryVerified],
    ['mythwrought.shop-warm-exterior-candidate.v1',v.plot.sourceVersion,v.plot.sourceVersion,false,true,false]);
  noReplay(v);
  assertShopWarmVisualEngine(v.engine,v);
  const [x,y,z]=v.plot.origin, rows=source.voxels.map(q=>({at:[x+q.x,y+q.y,z+q.z]}));
  const {captured,...union}=v.visualUnion;
  assert.equal(captured.length,images.length,'Missing actual Mosscleaver views');
  const views=[];
  for(const [i,c] of captured.entries()) {
    same([c.imageSha256,c.ready,c.faults],[images[i],true,[]]);
    assert(Number.isSafeInteger(c.priorFrame) && c.priorFrame>=0);
    const [a,b,d]=c.seat,{pose,camera}=c.frame;
    assert(a<x || a>=x+source.extents.x || d<z || d>=z+source.extents.z,'Expected exterior seat');
    assert(Math.floor(pose.x)===a && Math.floor(pose.z)===d && Math.abs(pose.feet-b)<.025,'Changed actual seat');
    const png=await open(images[i]);
    assert(png.length>1000 && png.subarray(0,8).toString('hex')==='89504e470d0a1a0a');
    const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
    assert(w>=16 && h>=16 && w<=8192 && h<=8192 && camera.aspect===596/459 &&
      Math.abs(w/h-camera.aspect)<=1/w+1/h,'Actual image aspect differs');
    same(c.witness,visualFrameHandoff(rows,c.frame,{target:c.target,priorFrame:c.priorFrame}));
    // The separate direct review of these exact image pins has already passed.
    views.push({...c,review:{accepted:true}});
  }
  const actual=qualifyVisualViews(rows,views,{coverageMode:'complete-union'});
  assert(actual.ok && !actual.uncovered.length,'Incomplete actual Mosscleaver source coverage');
  same(actual,union,'Recomputed visual union differs');
}

export async function verifyForestRetainedVisual({entry,site,artifact:a,readArtifact,used=new Set()}) {
  const {canonicalId,sourceVersion,role}=entry, forge=role==='blacksmith', row=forestRows[forge?0:1];
  same([canonicalId,sourceVersion,role],[row.canonicalId,row.sourceVersion,row.occupation]);
  const pins=new Set();
  async function open(pin) {
    assert.match(pin??'',hex,'Missing retained visual artifact pin');
    const b=Buffer.from(await readArtifact(pin));
    assert.equal(createHash('sha256').update(b).digest('hex'),pin,'Changed retained visual bytes');
    pins.add(pin);
    return b;
  }
  const doc=async pin=>JSON.parse(await open(pin));
  const {scope:s,evidence:e}=site, report=e.gameplay.artifactSha256, native=e.bearing.artifactSha256;
  const pair=forge?a.pair:a.pairSha256,images=a.visualImages;
  same([a.site,forge?a.report:a.reportSha256,forge?a.native:a.nativeSha256],[s.site,report,native]);
  const prior=await doc(report),{scope,plot}=prior;
  same([scope,plot,prior.pairSha256,prior.manifestSha256],[{site:s.site,seed:s.seed,generator:s.generator},
    {canonicalId,sourceVersion,origin:s.origin,turns:0},pair,s.runtimeDependenciesSha256]);
  const archived=forge?[a.front,a.anvil,a.coldAnvil]:[a.frontSha256,a.counterSha256,a.coldCounterSha256];
  assert(Array.isArray(images) && images.length>0 && images.length<=MAX_VIEWS &&
    new Set(images).size===images.length && images.every(p=>!used.has(p)&&!archived.includes(p)),
    'Expected separate retained exterior images');
  const docs=[report,a.visualRunReportSha256,a.visualReportSha256,a.directVisualReviewSha256];
  assert.equal(new Set(docs).size,docs.length,'Reused job or visual receipt');
  const run=await doc(a.visualRunReportSha256);
  noReplay(run);
  same([run.jobReportSha256,run.visualReportSha256],[report,a.visualReportSha256],'Wrong historical visual parent');
  const direct=await doc(a.directVisualReviewSha256);
  same([direct.canonicalId,direct.sourceVersion,direct.site,direct.archivedReportSha256,direct.accepted,direct.images],
    [canonicalId,sourceVersion,s.site,report,true,images],'Direct review must bind the retained job and supplemental images');
  const v=await doc(a.visualReportSha256),manifestBytes=await open(a.visualManifestSha256);
  same([v.scope,v.plot,v.pairSha256,forge?v.nativeSha256:v.nativeReportSha256,v.manifestSha256,v.installed,v.candidateOnly,v.admitted],
    [scope,plot,pair,native,a.visualManifestSha256,true,true,false],'Wrong installed visual scope');
  const asset='./assets/civilization/ordinary-desert-production/services/'+sourceVersion+'.json.gz';
  const original=(await doc(prior.manifestSha256)).assets[asset];
  assert.match(original,hex);
  assert.equal(JSON.parse(manifestBytes).assets[asset],original,'Changed retained source archive');
  const sourceBytes=await open(sourceVersion),source=JSON.parse(sourceBytes);
  assert.equal(source.id,row.producerId??canonicalId);
  if (!forge) await checkShop(v,source,images,open);
  else {
    noReplay(v);
    const preflightBytes=await open(a.preflightSha256);
    const actual=verifyBroadForgeDispatch({sourceBytes,preflightBytes,expectedPreflightSha256:a.preflightSha256,
      nativeBytes:await open(native),pairBytes:await open(pair),manifestBytes,expectedManifestSha256:a.visualManifestSha256});
    const rows=originalModuleStaticPlacements(source,sourceVersion).map(q=>({at:q.at.map((n,i)=>n+s.origin[i])}));
    same(actual.ownerKeys,sourceOwnerKeys(rows),'Wrong broad source owners');
    const front=verifyFreshBroadForgeActual(JSON.parse(preflightBytes),v,await open(images[0]),sourceBytes);
    same(images,[front.frontSha256]);
    const f=visualFrameHandoff(rows,v.frontage.views[0].frame,{target:front.target});
    assert(f.ready && !f.offscreen.length);
    same(f.expected,actual.ownerKeys);
  }
  return [...pins];
}
