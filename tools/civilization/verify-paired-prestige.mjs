import {checkGeneratedTreeBearing} from './generated-tree-bearing-repair.mjs';
import {checkCaveBearing} from './cave-bearing-repair.mjs';
/** Pure extraction of the Frostmug owner-review input validation loop.
 * Does not open typed receipts, decide admission, sign, or write. */
import {createHash} from 'node:crypto';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {settlementClassForSite} from '../../src/civilization/settlement-identity.mjs';

const schema='mythwrought.prestige-paired-manifest.v1';
const maxArtifactBytes=8*1024*1024;
const digest=/^[a-f0-9]{64}$/;
const sha = v=>createHash('sha256').update(v).digest('hex');
const hashJson=v=>sha(JSON.stringify(v));
const scopeOf=x=>({seed:x?.seed,generator:x?.generator,site:x?.site});
const sameScope=(a,b)=>a?.seed===b?.seed&&a?.generator===b?.generator&&a?.site===b?.site;
const sameArray=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((value,i)=>value===b[i]);
const sameJson=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const position=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);
const assert=(ok,code,detail)=>{if(!ok){const error=new Error(code+': '+detail);error.code=code;throw error;}};
const ident = /^[a-z0-9:-]{1,128}$/;
const biomeNames = new Set(['desert','enchanted-forest','mountain','snow','temperate']);
const fields=['plan','stagePair','nativeCold','browserWarm','browserCold'];

/** Caller must supply trusted manifest pins; this verifies bytes and explicit assertions against the pins.
 * readArtifact receives a digest only and returns bytes. No filepaths or authority ports enter this helper. */
export async function verifyPairedPrestigeEvidence(manifest, {readArtifact,placementContract}={}) {
  assert(manifest?.schema===schema&&typeof readArtifact==='function','manifest','expected v1 and a byte reader');
  const {subject, sites}=manifest;
  assert(ident.test(subject?.canonicalId??'')&&[subject?.sourceVersion,subject?.placementContractSha256].every(x=>digest.test(x??''))&&
    typeof subject.role==='string'&&subject.role.length>0&&subject.role.length<49,'subject','missing exact source, contract or role');
  assert(digest.test(manifest.sealSha256??''),'manifest','missing shared installed seal');
  assert(Array.isArray(sites)&&sites.length===2,'manifest','two independently described sites required');
  assert(new Set(sites.map(row=>row?.scope?.site)).size===2&&new Set(sites.map(row=>row?.scope?.seed)).size===2,
    'independent-sites','site and seed must differ');
  const cached=new Map();
  async function read(pin, name, label) {
    assert(digest.test(pin??''),'missing-pin',label+' '+name);
    if(cached.has(pin))return cached.get(pin);
    const bytes=await readArtifact(pin);
    assert(bytes!==undefined&&bytes!==null,'artifact-missing',label+' '+name);
    assert(bytes instanceof Uint8Array&&bytes.byteLength>0&&bytes.byteLength<=maxArtifactBytes,'artifact-size',label+' '+name);
    assert(sha(bytes)===pin,'artifact-hash',label+' '+name);
    let value;
    try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{}
    assert(value&&typeof value==='object'&&!Array.isArray(value),'artifact-format',label+' '+name);
    cached.set(pin,value);return value;
  }
  const seal=await read(manifest.sealSha256,'seal','shared');
  assert(digest.test(seal.assets?.['./']??''),'seal','missing exact shell hash');
  const results=[];
  for (const [i,row] of sites.entries()) {
    const label='site '+(i+1), expected=row?.scope, witness=row?.gameplay;
    const {origin,turns,classification,biome}=expected??{};
    assert(typeof expected?.site==='string'&&expected.site.split(':')[2]===String(expected.seed)&&
      typeof expected.generator==='string'&&expected.generator.length>0&&
      settlementClassForSite(expected.site)===classification&&biomeNames.has(biome)&&
      Array.isArray(origin)&&origin.length===3&&origin.every(Number.isSafeInteger)&&[0,1,2,3].includes(turns)&&
      expected.placementAuthority==='prestige'&&expected.servicePath==='ordinary'&&
      [expected.prestigeBeforeSha256,expected.prestigePlanSha256,expected.placementSha256,expected.pavingSha256].every(x=>digest.test(x??'')),
    'site-scope',label);
    assert(witness?.protocol==='grounded-worker-v1'&&typeof witness.citizenId==='string'&&
      witness.citizenId.startsWith(expected.site+':')&&witness.citizenId.endsWith(':'+subject.role)&&
      (witness.stationEndpoint===undefined||['first','last'].includes(witness.stationEndpoint))&&
      typeof witness.intent==='string'&&witness.intent.length>0&&typeof witness.markerLabel==='string'&&
      witness.markerLabel.length>0,'gameplay-protocol',label);
    const pins=row.artifactPins;
    for (const key of fields) assert(digest.test(pins?.[key]??''),'missing-pin',label+' '+key);
    assert(new Set(fields.map(key=>pins[key])).size===fields.length,'duplicate-artifact',label);
    const [plan,pair,native,warm,cold]=await Promise.all(fields.map(key=>read(pins[key],key,label)));
    const liveScope=scopeOf(expected);
    assert(sameScope(plan.scope,liveScope)&&sameScope(native.scope,liveScope)&&sameScope(warm.scope,liveScope)&&sameScope(cold.scope,liveScope),
      'report-scope',label);
    assert(plan.kind==='mythwrought.settlement-prestige.v1'&&plan.original?.canonicalId===subject.canonicalId&&
      plan.original.sourceVersion===subject.sourceVersion&&sameArray(plan.pose?.origin,origin)&&plan.pose.turns===turns&&
      sameArray(native.pose,origin),'placed-original',label);
    assert(pins.plan===expected.prestigePlanSha256&&native.planSha256===pins.plan&&
      plan.beforeSha256===expected.prestigeBeforeSha256&&native.beforeSha256===plan.beforeSha256&&
      (expected.baselineSha256===undefined||expected.baselineSha256===plan.beforeSha256),'plan-before',label);
    assert(digest.test(plan.volumeSha256??'')&&Number.isSafeInteger(plan.volumeCells)&&plan.volumeCells>0&&
      Array.isArray(plan.foundation)&&plan.foundation.length>0&&plan.foundation.every(row=>
        [row?.x,row?.z,row?.fromY,row?.toYExclusive].every(Number.isSafeInteger)&&row.toYExclusive>row.fromY)&&
      Array.isArray(plan.approaches)&&plan.approaches.length>0&&
      plan.approaches.every(lane=>Array.isArray(lane)&&lane.length>1&&lane.every(position)),'native-plan-evidence',label);
    const {placement,paving}=pair;
    assert(typeof placement==='string'&&typeof paving==='string'&&consecutiveVillageRoadStages(placement,paving,liveScope),
      'stage-chain',label);
    const placed=openVillagePlacementStage(placement,liveScope).stage;
    const paved=openVillagePlacementStage(paving,liveScope).stage;
    if(plan.caveBearing){assert(placementContract&&hashJson(placementContract)===subject.placementContractSha256,"cave-contract",label);checkCaveBearing(plan,placed,paved,placementContract,biome);}
    if(plan.forestTrees||plan.snowTrees){assert(placementContract&&hashJson(placementContract)===subject.placementContractSha256,"tree-contract",label);checkGeneratedTreeBearing(plan,pair.proposal,placed,paved,placementContract,biome);}
    const exact=placed.plots.filter(plot=>plot.canonicalId===subject.canonicalId);
    assert(exact.length===1&&exact[0].sourceVersion===subject.sourceVersion&&sameArray(exact[0].origin,origin)&&exact[0].turns===turns&&
      hashJson(placed.before)===plan.beforeSha256,'placed-original',label+' staged');
    const pl=sha(placement),pa=sha(paving);
    assert(pl===expected.placementSha256&&pa===expected.pavingSha256&&
      pl===native.placementSha256&&pa===native.pavedStageSha256,'stage-hashes',label);
    assert(paved.road.length>0&&native.pavers===paved.road.length&&sameJson(plan.road?.cells,paved.road)&&
      Array.isArray(plan.road?.route)&&plan.road.route.length>=2&&plan.road.route.every(position)&&
      native.coldTypedFixtureAuthorization===true&&Array.isArray(native.route)&&native.route.length>1&&native.route.every(position),
      'native-road-role',label);
    const station=witness.stationEndpoint==='first'?native.route[0]:native.route.at(-1);
    assert(sameArray(station,warm.checks?.staffed?.actor?.position)||
      (position(warm.checks?.staffed?.actor?.position)&&Math.abs(warm.checks.staffed.actor.position[1]-station[1])<=.025&&
       Math.hypot(warm.checks.staffed.actor.position[0]-station[0],warm.checks.staffed.actor.position[2]-station[2])<=.18),
      'role-station',label);
    assert(warm.mode==='live'&&typeof cold.mode==='string'&&cold.mode.startsWith('reopen')&&
      warm.origin===cold.origin&&/^http:\/\/127\.0\.0\.1:\d+\/$/.test(warm.origin??''),'browser-pair',label);
    for(const x of [warm,cold]){
      const {checks}=x;
      assert(x.stageSha256===pins.stagePair&&x.sealSha256===manifest.sealSha256&&x.shellSha256===seal.assets['./']&&
        sameArray(x.errors,[])&&checks?.fromServiceWorker===true&&checks.profile?.seed===expected.seed&&
        checks.profile?.generator===expected.generator&&sameScope(checks.settlement?.site,liveScope),
        'browser-binding',label+' '+x.mode);
      const loader=checks.stockLoader;
      assert(loader?.id===subject.canonicalId&&loader.sourceVersion===subject.sourceVersion&&
        loader.normalization?.sourceSha256===subject.sourceVersion&&
        [loader.normalization.indexSha256,loader.normalization.approvalSha256].every(x=>digest.test(x??''))&&loader.normalizedContractSha256===subject.placementContractSha256&&
        loader.biome===biome&&Array.isArray(loader.classes)&&loader.classes.includes(classification),'stock-loader',label+' '+x.mode);
      assert(sameArray(checks.receipts,[pl,pa,1,2]),'browser-receipts',label+' '+x.mode);
      assert(checks.staffed?.id===witness.citizenId&&checks.staffed.intent===witness.intent&&
        checks.staffed.actor?.grounded===true&&position(checks.staffed.actor.position)&&checks.grounded?.onGround===true&&
        Number.isSafeInteger(checks.staffed.registrationRevision)&&checks.staffed.registrationRevision>0&&
        checks.staffed.placementRevision===1,'installed-gameplay',label+' '+x.mode);
    }
    const w=warm.checks,c=cold.checks;
    assert(w.received===true&&w.save==='World edits verified and saved','settings-save',label);
    assert(c.originClosed==='ECONNREFUSED'&&c.staffed.restored===true&&c.staffed.id===w.staffed.id&&
      c.staffed.registrationRevision===w.staffed.registrationRevision&&c.staffed.placementRevision===w.staffed.placementRevision&&
      sameArray(c.staffed.actor.position,w.staffed.actor.position)&&c.landmarkBeforeApproach?.label===witness.markerLabel&&
      typeof c.landmarkBeforeApproach.id==='string'&&c.landmarkBeforeApproach.id.length>0&&
      sameJson(w.stockLoader.normalization,c.stockLoader.normalization),'offline-recovery',label);
    results.push({site:expected.site,seed:expected.seed,placementAuthority:'prestige',servicePath:'ordinary',
      planSha256:pins.plan,placementSha256:pl,pavingSha256:pa,pavers:paved.road.length,
      routePositions:native.route.length,checks:['bearing','road','gameplay','settingsSave','offlineRecovery']});
  }
  return {schema:'mythwrought.prestige-paired-verification.v1',state:'verified-artifacts-only',
    subject:{canonicalId:subject.canonicalId,sourceVersion:subject.sourceVersion,role:subject.role},
    uniqueArtifacts:cached.size,sites:results};
}
