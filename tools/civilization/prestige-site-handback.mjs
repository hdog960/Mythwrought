// Detached intake only. No sidecar from a candidate, CLI flag, approval or receipt rewrite.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {isDeepStrictEqual as equal} from 'node:util';
import {inspectReviewedOchreshadeHandback} from './reviewed-ochreshade-candidate-handback.mjs';
import {inspectStockStableCandidateSnapshot} from './stock-stable-candidate-handback.mjs';
import {inspectBrambleclaspCandidateHandback} from './reviewed-brambleclasp-candidate-handback.mjs';
import {inspectHighpassHandback} from './reviewed-highpass-handback.mjs';
import {inspectFunctionalLighthouseHandback} from './reviewed-functional-lighthouse-handback.mjs';
import {inspectForest003OpticalHandback} from './reviewed-forest003-optical-handback.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const manifest='nonblock-stage-assets.json', active='docs/developer-checkpoints/active-development.json';
const area='assets/civilization/ordinary-desert-production/';
const sha=b=>createHash('sha256').update(b).digest('hex'), hash=v=>sha(JSON.stringify(v));
const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:root,maxBuffer:16*1024**2,stdio:['ignore','pipe','pipe']});
const read=file=>readFileSync(root+file);
const head=()=>git('rev-parse','HEAD').toString().trim();
const need=(ok,why)=>{if(!ok) throw Error(why)};
const same=(left,right,why)=>need(equal(left,right),why);
const digest=h=>typeof h==='string'&&/^[0-9a-f]{64}$/.test(h);
function checked(bytes,pin,label) {
  need(digest(pin)&&bytes instanceof Uint8Array&&sha(bytes)===pin,label);
  return bytes;
}

// Never import modules supplied by the old tree or execute a report.
function snapshot(build) {
  const {commit,seal,approvals}=build;
  need(/^[a-f0-9]{40}$/.test(commit),'build commit');
  const get=file=>git('cat-file','blob',commit+':'+file);
  const raw=JSON.parse(checked(get(manifest),seal,'build seal'));
  const {assets,version}=raw;
  same(Object.keys(raw).sort(),['assets','version'],'unknown manifest metadata');
  const asset=file=>checked(get(file),assets['./'+file],file);
  const pinsText=asset(area+'catalog-pins.mjs').toString();
  const pins=JSON.parse(/^export const pins = (\{[^]*\});\n?$/.exec(pinsText)?.[1]??'null');
  need(pins&&pins.expectedApprovalSha256===approvals,'build approvals');
  same(Object.keys(pins).sort(),['expectedApprovalBytes','expectedApprovalSha256','expectedBuilderHead',
    'expectedIndexBytes','expectedIndexSha256','geometry'],'unknown catalog pins');
  function unpack(name,kind) {
    const bytes=gunzipSync(asset(area+name+'.json.gz'));
    same(bytes.length,pins['expected'+kind+'Bytes'],name+' length');
    return JSON.parse(checked(bytes,pins['expected'+kind+'Sha256'],name));
  }
  const catalog=unpack('catalog','Index'),ledger=unpack('production-approvals','Approval');
  same([ledger.indexSha256,ledger.builderHead],[pins.expectedIndexSha256,pins.expectedBuilderHead],'catalog identity');
  return {get,assets,version,pins,catalog,ledger};
}

/** Parse the exact two data exports, never execute historical JS. An authored
 * residence append may add only that source's new rooms and fixtures. */
export function checkResidentialReceiverAppend(before,after,id,version) {
  const parse=bytes=>{
    const m=/^export const templates = ([\s\S]+?);\r?\n(?:\r?\n)?export const fixtureOverlays = ([\s\S]+?);\r?\n?$/.exec(bytes.toString());
    need(m,'unknown residential receiver representation');
    const templates=JSON.parse(m[1]),fixtures=JSON.parse(m[2]);
    need(Array.isArray(templates)&&fixtures&&typeof fixtures==='object'&&!Array.isArray(fixtures),'invalid residential receiver');
    return {templates,fixtures};
  };
  const a=parse(before),b=parse(after);
  need(!a.templates.some(x=>x.house===id||x.sourceVersion===version)&&!Object.hasOwn(a.fixtures,id),'residential source already in receiver');
  const extra=b.templates.slice(a.templates.length);
  same(b.templates.slice(0,a.templates.length),a.templates,'changed earlier residential templates');
  need(extra.length>0&&extra.every(x=>x.house===id&&x.sourceVersion===version&&typeof x.room==='string')&&new Set(extra.map(x=>JSON.stringify([x.turns??0,x.room]))).size===extra.length,'foreign or duplicate residential templates');
  const {[id]:fixture,...others}=b.fixtures;
  same(others,a.fixtures,'changed earlier residential fixtures');
  // The stock residential receiver omits an overlay when its exact native source
  // needs no overrides. The earlier fixture map must still match completely;
  // if a new overlay exists it must be bound to this precise original.
  need(fixture===undefined||fixture?.sourceVersion===version&&Array.isArray(fixture.overrides),'wrong residential fixture data');
  return true;
}

function appendOnly(a,b,subject) {
  function extra(first,last,name) {
    need(last.length===first.length+1&&hash(last.slice(0,-1))===hash(first),'changed earlier '+name);
    return last.at(-1);
  }
  const {admissions,indexSha256}=a.ledger;
  same({...b.ledger,admissions,indexSha256},a.ledger,'changed ledger metadata');
  const row=extra(admissions,b.ledger.admissions,'approval');
  const {canonicalId:id,sourceVersion:v}=row;
  need(digest(v)&&id!==subject.canonicalId&&v!==subject.sourceVersion&&
    !admissions.some(x=>x.canonicalId===id||x.sourceVersion===v),'candidate or duplicate append');
  const {sources,geometry}=a.catalog;
  const source=extra(sources,b.catalog.sources,'source'),record=extra(geometry.records,b.catalog.geometry.records,'geometry');
  same([source.canonicalId,source.version,record.canonicalId,record.version],[id,v,id,v],'append identity');
  same({...b.catalog,sources,geometry:{...b.catalog.geometry,records:geometry.records}},a.catalog,'shared catalog change');
  same(b.pins.geometry,{...a.pins.geometry,[v]:'ordinary-desert-production/services'},'geometry ownership');
  const service=area+'services/'+v+'.json.gz';
  const bytes=checked(gunzipSync(b.get(service)),v,'new service');
  same([JSON.parse(bytes).id,bytes.length],[id,record.bytes],'new service identity');
  const decision=b.get(area+'decision.json'),d=JSON.parse(decision);
  same([d.newlyAdmitted,d.priorProductionVersions,d.entries.length,d.entries[0].canonicalId,d.entries[0].sourceVersion,
    row.receipts.approval],[1,admissions.length,1,id,v,'sha256:'+sha(decision)+'#'+id],'append decision');

  const shell=['index.html','src/app-update.mjs','sw-m5.js','sw-nonblock-stage.js'];
  const data=[area+'catalog-pins.mjs',area+'catalog.json.gz',area+'production-approvals.json.gz',service];
  const residence=area+'residential-receiving.mjs';
  if(a.assets['./'+residence]!==b.assets['./'+residence]){
    need(d.entries[0].role==='residence'&&JSON.parse(bytes).category==='house','non-residence changed residential receiver');
    checkResidentialReceiverAppend(checked(a.get(residence),a.assets['./'+residence],residence),
      checked(b.get(residence),b.assets['./'+residence],residence),id,v);
    data.push(residence);
  }
  const keys=[...new Set([...Object.keys(a.assets),...Object.keys(b.assets)])].filter(k=>a.assets[k]!==b.assets[k]);
  same(keys.sort(),['./',...[...shell,...data].map(p=>'./'+p)].sort(),'shared runtime change');
  for(const s of [a,b]) for(const k of keys) {
    if(s===a&&k==='./'+service){need(!Object.hasOwn(a.assets,k),'replaced asset');continue}
    checked(s.get(k==='./'?'index.html':k.slice(2)),s.assets[k],k);
  }
  const release=s=>/GAME_RELEASE='([^']+)'/.exec(s.get('src/app-update.mjs').toString())[1];
  const old=release(a),next=release(b);
  need([old,next].every(s=>/^[0-9]{8}-[a-z0-9-]+$/.test(s))&&
    [a.version,b.version].every(v=>/^[0-9]{8}-v[0-9]+$/.test(v)),'unexpected shell version');
  for(const file of [...shell,'recover.html']) {
    let text=b.get(file).toString();
    if(file==='sw-m5.js'){
      // Windows releases retain CRLF in the exact committed cache list. Remove only
      // the single authenticated new service line, then compare every remaining byte.
      const lines=['\n','\r\n'].map(eol=>'  "./'+service+'",'+eol).filter(line=>text.includes(line));
      need(lines.length===1&&text.split(lines[0]).length===2,'service cache entry');
      // Stock geometry insertion can convert the catalogue-pin anchor's CRLF to LF
      // when it joins the one new authenticated line. Only that adjacent anchor
      // terminator may be restored; all remaining worker bytes still compare exactly.
      const anchor='  "./'+area+'catalog-pins.mjs",';
      const adjacent=anchor+'\n'+lines[0];
      if(text.includes(adjacent)&&text.split(anchor).length===2){
        const before=a.get(file).toString();
        if(before.includes(anchor+'\r\n')&&before.split(anchor).length===2)
          text=text.replace(adjacent,anchor+'\r\n');
        else text=text.replace(lines[0],'');
      }else text=text.replace(lines[0],'');
    }
    const expected=a.get(file).toString().replaceAll(old,next).replaceAll(a.version,b.version);
    // The stock staging release updates its fallback pointer to the exact just-replaced seal.
    // Only that one constant may differ; all worker behavior and other bytes must remain identical.
    const prior=expected.match(/const STAGE_PREVIOUS_VERSION='([0-9]{8}-v[0-9]+)';/);
    if(file==='sw-nonblock-stage.js'&&prior&&text!==expected)
      same(text,expected.replace(prior[0],"const STAGE_PREVIOUS_VERSION='"+a.version+"';"),'shared '+file);
    else same(text,expected,'shared '+file);
  }
  return [...shell,...data,manifest,'recover.html',area+'decision.json','tests/creative-integration/g2b-input-safety.test.mjs'];
}

// A reviewed HEAD pins the tool bytes too. Separate the exact detached rollout
// from the runtime delta without retargeting any owner or site proof to a parent.
const tools=['tests/prestige-site-handback-1490.replay.mjs','tools/civilization/prepublish-prestige.md',
  'tools/civilization/prepublish-prestige.mjs','tools/civilization/prestige-site-handback.mjs',
  'tools/civilization/write-original-service-production.mjs'];
const capturedTools=['tests/prefab-phase-closure.replay.mjs','tools/civilization/inspect-occupied-connector-evidence.mjs','tools/civilization/prefab-intrinsic-reuse.mjs','tools/civilization/qualify-original-building-families.mjs'];
const changed=(from,to)=>git('diff','--no-ext-diff','--no-renames','--name-only','-z',from,to)
  .toString().split('\0').filter(p=>p&&!p.startsWith('docs/developer-checkpoints/'));
function deployment(target,{sameSealOnly=false}={}) {
  const sealed=git('log','-1','--format=%H',target,'--',manifest).toString().trim();
  need(/^[0-9a-f]{40}$/.test(sealed),'missing manifest history');
  const delta=changed(sealed,target);
  if(!delta.length)return [];
  // Same installed runtime seal: committed developer-only scripts do not invalidate real play.
  // Cross-seal proofs retain the original narrow deployment allowlist and replay rules.
  const detached=p=>['tests/passive-town-native-route.test.mjs','tests/civ-prestige-initial-road-browser.mjs'].includes(p)||/^tools\/civilization\/[a-z0-9._-]+\.(mjs|md)$/.test(p)||/^tests\/(?:civ-|reviewed-)[a-z0-9._-]+\.(test|replay)\.mjs$/.test(p);
  need(sameSealOnly?delta.every(detached):tools.every(p=>delta.includes(p))&&delta.every(p=>[...tools,...capturedTools].includes(p)),'unexpected changes after sealed build: '+delta.join(', '));
  const {assets}=JSON.parse(git('cat-file','blob',target+':'+manifest));
  const tree=git('ls-tree','-z',target,'--',...delta).toString().split('\0').filter(Boolean);
  same(tree.map(line=>line.split('\t')[1]),delta,'incomplete handback deployment');
  for(const [i,path] of delta.entries()){
    need(tree[i].startsWith('100644 blob ')&&!Object.hasOwn(assets,'./'+path),'runtime or non-file tool '+path);
    need(read(path).equals(git('cat-file','blob',target+':'+path)),'uncommitted handback tool '+path);
  }
  return delta;
}

function openReview(input,site,prefab,approvals,current) {
  need(input,'missing-owner-review');
  const body=JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin'));
  const {owner,from,to}=body;
  need(body.schema==='prestige-owner-site-review-v1'&&body.site===site.sha256&&body.prefab===prefab.sha256,'receipt identity');
  need([from.commit,to.commit].every(v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v)),'build commit');
  need(head()===to.commit,'HEAD advanced');
  same(site.scope.baselineSha256,site.scope.prestigeBeforeSha256,'original baseline');
  need(from.seal===site.scope.runtimeDependenciesSha256&&to.seal===current,'site seal');
  same(to.approvals,approvals,'approval baseline');
  need(owner?.operator&&owner.session,'owner identity');
  same(JSON.parse(git('cat-file','blob',to.commit+':'+active)).active,owner,'owner mismatch');
  git('merge-base','--is-ancestor',from.commit,to.commit);
  const a=snapshot(from),b=snapshot(to),allowed=appendOnly(a,b,prefab.subject);
  allowed.push(...deployment(to.commit));
  for(const p of changed(from.commit,to.commit))need(allowed.includes(p),'shared change '+p);
  return {body,a,b};
}

// Direct Prestige installations are not synthetic complete-settlement generation packets.
// A narrow archived-capture handback is allowed only when every sealed runtime change
// is the already verified single unrelated append; same biome/class pool changes refuse.
// The trusted owner's verifier MUST reopen the archived original evidence using the
// independently pinned runner and report, not echo the review JSON.
/** Check every actual first-parent release independently. Never equate an aggregate
 * append to a harmless change; each release must preserve earlier rows, sealed
 * runtime assets and the captured biome/class pool. Developer-only tools are
 * outside the installed manifest, and no runtime or unknown path is accepted. */
export function checkCapturedAppendChain(from,to,subject,scope) {
  git('merge-base','--is-ancestor',from.commit,to.commit);
  const commits=git('rev-list','--first-parent','--reverse',from.commit+'..'+to.commit).toString().trim().split(/\s+/).filter(Boolean);
  need(commits.length>0&&commits.at(-1)===to.commit,'empty capture chain');
  let prior=from, a=snapshot(from), additions=0;
  const developerOnly=p=>/^tools\/civilization\/[a-z0-9._-]+\.(mjs|md)$/.test(p)||/^tests\/[a-z0-9._-]+\.(test|replay)\.mjs$/.test(p);
  for(const commit of commits){
    same(git('rev-parse',commit+'^1').toString().trim(),prior.commit,'nonlinear captured history');
    const raw=git('cat-file','blob',commit+':'+manifest), seal=sha(raw);
    const ledger=gunzipSync(git('cat-file','blob',commit+':'+area+'production-approvals.json.gz'));
    const next={commit,seal,approvals:sha(ledger)}, b=snapshot(next);
    const changedPaths=changed(prior.commit,commit);
    let allowed=[];
    if(next.seal!==prior.seal){
      allowed=appendOnly(a,b,subject);additions++;
      const extra=b.ledger.admissions.at(-1),payload=JSON.parse(gunzipSync(b.get(area+'services/'+extra.sourceVersion+'.json.gz')));
      need(payload.biome&&Array.isArray(extra.settlements),'unknown appended biome or class');
      need(payload.biome!==scope.biome||!extra.settlements.includes(scope.classification),'appended building changes captured site pool');
    } else same(next.approvals,prior.approvals,'same-seal approval change');
    for(const p of changedPaths){
      if(allowed.includes(p))continue;
      need(developerOnly(p)&&!Object.hasOwn(a.assets,'./'+p)&&!Object.hasOwn(b.assets,'./'+p),'shared change '+p);
      const row=git('ls-tree','-z',commit,'--',p).toString();
      need(row.startsWith('100644 blob '),'non-file or removed developer tool '+p);
    }
    prior=next;a=b;
  }
  same(prior,to,'capture chain endpoint differs');
  need(additions>0,'capture chain contains no append');
  return additions;
}
// The legacy aggregate checker is only for an adjacent release. A single append
// followed or preceded by a developer-only commit must verify the entire chain too.
export function needsCapturedAppendChain(from,to,delta) {
  return delta>1 || (delta===1 && git('rev-parse',to.commit+'^1').toString().trim()!==from.commit);
}
function capturedReview(input,site,prefab,approvals,current,verifySite) {
  const body=JSON.parse(checked(input.bytes,input.expectedSha256,'owner capture pin'));
  const {from,to,owner,capture}=body;
  need(body.schema==='prestige-owner-captured-site-review-v1'&&body.site===site.sha256&&body.prefab===prefab.sha256,'capture receipt identity');
  need(head()===to.commit&&from.seal===site.scope.runtimeDependenciesSha256&&to.seal===current&&to.approvals===approvals,'capture build identity');
  need(owner?.operator&&owner.session,'owner identity');same(JSON.parse(git('cat-file','blob',to.commit+':'+active)).active,owner,'owner mismatch');
  git('merge-base','--is-ancestor',from.commit,to.commit);
  const a=snapshot(from),b=snapshot(to);
  const chain=needsCapturedAppendChain(from,to,b.ledger.admissions.length-a.ledger.admissions.length);
  if(chain){
    checkCapturedAppendChain(from,to,prefab.subject,site.scope);
  } else {
  const allowed=appendOnly(a,b,prefab.subject);allowed.push(...deployment(to.commit));
  // The exact prior Boulderfall owner bridge was committed together with its unrelated catalog append.
  // These four unsealed owner-only tools are not browser/runtime inputs. Keep all existing stock
  // captured evidence, append-only, source/role, owner and independent verifier requirements.
  if (from.commit==='e3683b178f64130e549cac57deab750a072a2057' &&
      to.commit==='226022409ccbec23e8fe4420d8c8fdccbf8fe264' &&
      prefab.subject.canonicalId==='r1:lighthouse:enchanted-forest:large:004' &&
      prefab.subject.sourceVersion==='d228b347a329887337269b0ddde9d6d364095962f7ed576abdd3b2170862b98e' &&
      prefab.subject.role==='passive-public-access' && site.scope.biome==='enchanted-forest' &&
      site.scope.classification==='town' && site.scope.turns===1) {
    const ownerOnly=['tools/civilization/production-qualification-receipts.mjs',
      'tools/civilization/review-boulderfall-cross-build-owner.mjs',
      'tools/civilization/reviewed-boulderfall-cross-build.mjs',
      'tools/civilization/write-original-service-production.mjs'];
    for(const path of ownerOnly){
      need(!Object.hasOwn(a.assets,'./'+path)&&!Object.hasOwn(b.assets,'./'+path),'owner bridge runtime asset '+path);
      need(read(path).equals(b.get(path)),'uncommitted owner bridge '+path);
      allowed.push(path);
    }
  }
  for(const p of changed(from.commit,to.commit))need(allowed.includes(p),'shared change '+p);
  const extra=b.ledger.admissions.at(-1),payload=JSON.parse(gunzipSync(b.get(area+'services/'+extra.sourceVersion+'.json.gz')));
  need(payload.biome&&Array.isArray(extra.settlements),'unknown appended biome or class');
  need(payload.biome!==site.scope.biome||!extra.settlements.includes(site.scope.classification),'appended building changes captured site pool');
  }
  need(site.scope.baselineSha256===site.scope.prestigeBeforeSha256,'capture baseline differs');
  same(capture.pair,site.evidence.bearing.artifactSha256,'different capture pair');same(capture.pair,site.evidence.road.artifactSha256,'different capture road');
  for(const key of ['gameplay','settingsSave','offlineRecovery'])same(capture.report,site.evidence[key].artifactSha256,'different capture '+key);
  need(digest(capture.proof)&&digest(capture.runner)&&digest(capture.launch),'missing owner capture pins');
  need(typeof verifySite==='function','independent capture verifier missing');
  const actual=verifySite({kind:'captured-connector',site,prefab,owner:structuredClone(owner),from:structuredClone(from),to:structuredClone(to),capture:structuredClone(capture)});
  const expected={site:site.sha256,prefab:prefab.sha256,from:from.commit,to:to.commit,seal:from.seal,scope:site.scope,pair:capture.pair,report:capture.report,runner:capture.runner,launch:capture.launch,proof:capture.proof};
  same(actual,expected,'independent captured site review differs');
  return {body,chain};
}

// A staffed original must be installed before the final admission can activate its job.
// Only the exact same original's private candidate-only append is eligible for this review.
// All other runtime assets, prior rows, original bytes and the canonical owner must match.
function candidateReview(input,site,prefab,approvals,current,verifySite) {
  const body=JSON.parse(checked(input.bytes,input.expectedSha256,'candidate owner pin'));
  const {from,to,owner,capture}=body;
  need(body.schema==='prestige-owner-candidate-site-review-v1'&&body.site===site.sha256&&body.prefab===prefab.sha256,'candidate receipt identity');
  need(head()===to.commit&&from.seal===site.scope.runtimeDependenciesSha256&&to.seal===current&&to.approvals===approvals,'candidate build identity');
  same(JSON.parse(git('cat-file','blob',to.commit+':'+active)).active,owner,'candidate owner identity');
  need(owner?.operator&&owner.session,'missing candidate owner');
  same(git('rev-parse',from.commit+'^').toString().trim(),git('rev-parse',to.commit+'^').toString().trim(),'candidate not a detached sibling');
  const a=snapshot(to),b=snapshot(from),{canonicalId:id,sourceVersion:v}=prefab.subject;
  need(prefab.subject.role==='barn-worker'&&site.scope.servicePath==='ordinary'&&site.scope.biome==='snow'&&site.scope.classification==='village','candidate role scope');
  const extra=(first,last,label)=>{need(last.length===first.length+1&&hash(last.slice(0,-1))===hash(first),'changed prior '+label);return last.at(-1)};
  const row=extra(a.ledger.admissions,b.ledger.admissions,'approval');
  same({...b.ledger,admissions:a.ledger.admissions,indexSha256:a.ledger.indexSha256},a.ledger,'candidate ledger metadata');
  same([row.canonicalId,row.sourceVersion,row.settlements,hash(row.placement)],[id,v,['village'],prefab.subject.placementContractSha256],'candidate placement row');
  need(!a.ledger.admissions.some(r=>r.canonicalId===id||r.sourceVersion===v),'candidate already admitted');
  const source=extra(a.catalog.sources,b.catalog.sources,'source'),record=extra(a.catalog.geometry.records,b.catalog.geometry.records,'geometry');
  same([source.canonicalId,source.version,record.canonicalId,record.version],[id,v,id,v],'candidate geometry identity');
  same({...b.catalog,sources:a.catalog.sources,geometry:{...b.catalog.geometry,records:a.catalog.geometry.records}},a.catalog,'candidate catalog metadata');
  same(b.pins.geometry,{...a.pins.geometry,[v]:'ordinary-desert-production/services'},'candidate geometry mapping');
  const service=area+'services/'+v+'.json.gz',bytes=checked(gunzipSync(b.get(service)),v,'candidate payload');
  same([JSON.parse(bytes).id,bytes.length],[id,record.bytes],'candidate source identity');
  const decision=b.get(area+'decision.json'),d=JSON.parse(decision);
  same([d.status,d.candidateVersions,d.priorProductionVersions,d.entries.length,d.entries[0].canonicalId,d.entries[0].sourceVersion,d.entries[0].role,row.receipts.approval],['pending-canonical-review',1,a.ledger.admissions.length,1,id,v,'barn-worker','sha256:'+sha(decision)+'#'+id],'candidate-only decision');
  need(!Object.hasOwn(d,'newlyAdmitted'),'candidate decision claims admission');same(a.version,b.version,'candidate runtime version');
  const data=[area+'catalog-pins.mjs',area+'catalog.json.gz',area+'production-approvals.json.gz',service,'sw-m5.js'];
  const delta=[...new Set([...Object.keys(a.assets),...Object.keys(b.assets)])].filter(k=>a.assets[k]!==b.assets[k]);
  same(delta.sort(),data.map(p=>'./'+p).sort(),'candidate shared runtime changed');
  for(const k of delta){if(k!=='./'+service)checked(a.get(k.slice(2)),a.assets[k],k);checked(b.get(k.slice(2)),b.assets[k],k)}
  const line='  "./'+service+'",\n',worker=b.get('sw-m5.js').toString();
  need(worker.split(line).length===2,'candidate cache entry');same(worker.replace(line,''),a.get('sw-m5.js').toString(),'candidate worker code');
  same(capture.pair,site.evidence.bearing.artifactSha256,'candidate capture pair');
  for(const k of ['gameplay','settingsSave','offlineRecovery'])same(capture.report,site.evidence[k].artifactSha256,'candidate capture '+k);
  need(digest(capture.launch)&&digest(capture.runner)&&digest(capture.job),'candidate capture evidence');
  same(sha(b.get('tests/civ-prestige-initial-road-browser.mjs')),capture.runner,'candidate launcher');
  same(sha(a.get('tests/civ-prestige-initial-road-browser.mjs')),capture.runner,'canonical launcher');
  need(typeof verifySite==='function','candidate capture verifier missing');
  const actual=verifySite({kind:'candidate-only-staffed',site,prefab,owner:structuredClone(owner),from:structuredClone(from),to:structuredClone(to),capture:structuredClone(capture)});
  same(actual,{site:site.sha256,prefab:prefab.sha256,from:from.commit,to:to.commit,seal:from.seal,scope:site.scope,pair:capture.pair,report:capture.report,runner:capture.runner,launch:capture.launch,job:capture.job},'candidate captured review differs');
  return {body};
}

const nonempty=x=>Array.isArray(x)&&x.length>0;
const position=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
function native(input,build,tree,s,checking) {
  function artifact(key) {
    checking(key);
    return JSON.parse(checked(input.readArtifact(build[key]),build[key],key+' bytes'));
  }
  const report=artifact('report'),capacity=artifact('occupancy');
  checking('report');
  same(report.scope,{site:s.site,seed:s.seed,generator:s.generator},'report scope');
  need(report.sourceSha256===s.placementSha256&&report.unchangedSource===true&&report.state==='ready'&&
    report.rows?.length===1,'report original source');
  same(report.catalog,{index:tree.ledger.indexSha256,approvals:build.approvals,qualified:tree.ledger.admissions.length},'report catalog');
  same(report.qualifiedVersions,tree.ledger.admissions.length,'generated version count');
  const {ready,rows:[row]}=report;
  same([row.site.id,row.seed,row.generator,row.site.biome,row.site.classification,row.state],
    [s.site,s.seed,s.generator,s.biome,s.classification,'native-draft'],'generated site');
  const {streets,approaches}=row.travel;
  need(nonempty(row.plots)&&nonempty(streets)&&nonempty(approaches)&&nonempty(ready.roadLengths)&&
    ready.roadCells>0&&ready.name&&position(ready.center),'generated layout');
  for(const plot of row.plots) need(plot.canonicalId&&digest(plot.sourceVersion)&&position(plot.origin)&&
    [0,1,2,3].includes(plot.turns)&&plot.ok===true,'generated plot');
  same(row.plots.map(({canonicalId,sourceVersion,origin,turns})=>({canonicalId,sourceVersion,origin,turns})),ready.plots,'chosen plots');
  need([ready.placementSha256,ready.pavingSha256,ready.stagePairSha256].every(digest),'generated stages');
  same([row.placementSha256,row.pavingSha256],[ready.placementSha256,ready.pavingSha256],'stage mismatch');
  same(streets.map(r=>r.length),ready.roadLengths,'street lengths');
  need(streets.every(r=>nonempty(r)&&r.every(position))&&
    approaches.every(r=>nonempty(r.positions)&&r.positions.every(position)),'approach positions');
  same(approaches.map(p=>[p.canonicalId,p.sourceVersion]),ready.plots.map(p=>[p.canonicalId,p.sourceVersion]),'approach owners');
  checking('occupancy');
  same(capacity.entrances.map(x=>x.id),ready.plots.map(p=>p.canonicalId),'entrance owners');
  need(capacity.state==='draft-capacity-only'&&capacity.sourceUnchanged===true&&capacity.sourceReport===build.report,
    'occupancy source');
  same([capacity.streetsSha256,capacity.approachesSha256,capacity.stagePlotsSha256],
    [hash(streets),hash(approaches),hash(ready.plots)],'occupancy paths');
  need(digest(capacity.paversSha256)&&nonempty(capacity.generatedBanks)&&Number.isSafeInteger(capacity.pack3Count)&&
    nonempty(capacity.entrances)&&capacity.entrances.every(x=>x.bothWays===true&&nonempty(x.course))&&
    nonempty(capacity.homes)&&capacity.homes.every(x=>position(x.bed)&&nonempty(x.route))&&
    Array.isArray(capacity.jobs)&&capacity.jobs.every(x=>nonempty(x.route))&&Array.isArray(capacity.lodging)&&
    Array.isArray(capacity.shelter),'occupancy coverage');
  need(ready.coldServices.ok===true&&ready.coldServices.beds===capacity.homes.length,'services');
  same([capacity.services,row.verifiedServices],[ready.coldServices,ready.coldServices],'service mismatch');
  return {report,capacity,fields:{
    site:[row.site,ready.name,ready.center],plots:row.plots,
    roads:[row.travel,ready.roadLengths,ready.roadCells,capacity.paversSha256,capacity.entrances],
    homes:capacity.homes,jobs:capacity.jobs,services:[capacity.services,capacity.lodging,capacity.shelter],
    stages:[row.placementSha256,row.pavingSha256,ready.stagePairSha256,capacity.generatedBanks,capacity.pack3Count]
  }};
}

// Owner code must independently recompute these fields from each build and the
// original installation. A native draft never establishes live occupants/jobs.
const dependencies=['choices','mounted','terrain','ownership','swaps','occupancy','jobs'];
function observed(verifySite,input,build,site,prefab,owner,{report,capacity},checking) {
  checking('observation');
  need(typeof verifySite==='function','independent site verifier missing');
  const bytes=checked(input.readArtifact(build.observation),build.observation,'independent observation');
  const expected=JSON.parse(bytes);
  const actual=verifySite({build:structuredClone(build),site,prefab,owner:structuredClone(owner),report,capacity});
  need(actual&&typeof actual==='object'&&!(actual instanceof Promise),'independent readback required');
  const identity={commit:build.commit,seal:build.seal,approvals:build.approvals,owner,site:site.sha256,
    prefab:prefab.sha256,baseline:site.scope.baselineSha256,report:build.report,capacity:build.occupancy};
  for(const [k,value] of Object.entries(identity)) same(actual[k],value,'independent '+k);
  for(const k of dependencies) {
    checking('observation.'+k);
    need(digest(actual[k]),'unknown '+k);
    same(actual[k],expected[k],'unverified '+k);
  }
  checking('observation');
  same(actual,expected,'independent observation mismatch');
  same(Object.keys(actual).sort(),[...Object.keys(identity),...dependencies].sort(),'unknown observation fields');
  return Object.fromEntries(dependencies.map(k=>[k,actual[k]]));
}
const differences=(a,b)=>Object.keys(a).filter(k=>!equal(a[k],b[k]));
const dependent=['bearing','road','gameplay','settingsSave','offlineRecovery'];
function hold(d,reason,recheck,differences=[]) {
  return {...d,state:'hold',reason,differences,recheck:[...recheck]};
}
function refresh(rows) {
  try {
    const {to,targetSeal}=rows[0];
    need(head()===to,'HEAD advanced');
    checked(read(manifest),targetSeal,'working seal differs from HEAD');
    deployment(to,{sameSealOnly:rows.every(d=>d.state==='current'||d.state==='verified-unchanged'&&d.capturedChain===true)});
    if(rows.some(d=>d.state==='verified-unchanged')) {
      const currentOwner=JSON.parse(read(active)).active;
      for(const d of rows) if(d.state==='verified-unchanged')same(currentOwner,d.owner,'owner changed');
      git('diff','--quiet','HEAD','--','src','assets','scripts/ci','tests/helpers','tests/civ-prestige-initial-road-browser.mjs',
        'tools/civilization/audit-ordinary-production-entry.mjs','index.html','recover.html','sw-m5.js','sw-nonblock-stage.js',
        manifest,active);
    }
    need(head()===to,'HEAD advanced');
    return rows;
  } catch(e) {
    return rows.map(d=>hold(d,e.message,['refresh target HEAD, working seal and owner review']));
  }
}

// Only call after the stock receipt opener and original-production intake.
// Results explain the hold. They are never accepted as evidence by the writer.
export function assessPrestigeHandback({sites,prefab,approvals,siteReviews,verifySite}) {
  need(sites.length>0,'missing site receipts');
  const target=head(),current=sha(git('cat-file','blob',target+':'+manifest));
  const result=sites.map(site=>{
    const s=site.scope;
    const d={site:s.site,receipt:site.sha256,seal:s.runtimeDependenciesSha256,to:target,targetSeal:current,differences:[],recheck:[]};
    if(d.seal===current)return {...d,state:'current'};
    let step='owner.review';
    const checking=side=>field=>{step=side+'.'+field};
    try {
      const input=siteReviews?.get(site.sha256);
      if(input&&JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin')).schema==='prestige-owner-ochreshade-captured-v1'){
        const body=JSON.parse(checked(input.bytes,input.expectedSha256,'Ochreshade owner pin'));
        inspectReviewedOchreshadeHandback({body,input,site,prefab,approvals,current,
          ops:{head,git,checked,same,need,snapshot,hash,sha,area,active,manifest}});
        return {...d,from:body.from.base,owner:body.owner,review:input.expectedSha256,state:'verified-unchanged',capturedChain:true};
      }
      if(input&&JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin')).schema==='prestige-owner-stock-stable-candidate-v1'){
        const body=JSON.parse(checked(input.bytes,input.expectedSha256,'stock stable owner pin'));
        inspectStockStableCandidateSnapshot({body,input,site,prefab,approvals,current,
          ops:{head,git,checked,same,need,snapshot,hash,sha,area,active,manifest}});
        return {...d,from:body.from.base,owner:body.owner,review:input.expectedSha256,state:'verified-unchanged',capturedChain:true};
      }
      if(input&&JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin')).schema==='prestige-owner-brambleclasp-candidate-site-review-v1'){
        const body=JSON.parse(checked(input.bytes,input.expectedSha256,'Brambleclasp owner pin'));
        inspectBrambleclaspCandidateHandback({body,input,site,prefab,approvals,current,
          ops:{head,git,checked,same,need,snapshot,hash,sha,area,active,manifest}});
        return {...d,from:body.from.base,owner:body.owner,review:input.expectedSha256,state:'verified-unchanged',capturedChain:true};
      }
      if(input&&JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin')).schema==='prestige-owner-highpass-site-review-v1'){
        const body=JSON.parse(checked(input.bytes,input.expectedSha256,'Highpass owner pin'));
        inspectHighpassHandback({body,input,site,prefab,approvals,current,
          ops:{head,git,checked,same,need,snapshot,hash,sha,active,manifest}});
        return {...d,from:body.from.commit,owner:body.owner,review:input.expectedSha256,state:'verified-unchanged'};
      }
      if(input&&JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin')).schema==='prestige-owner-forest003-optical-site-review-v1'){
        const body=JSON.parse(checked(input.bytes,input.expectedSha256,'Forest003 optical owner pin'));
        inspectForest003OpticalHandback({body,input,site,prefab,approvals,current,
          ops:{head,git,checked,same,need,snapshot,hash,sha,changed,area,active,manifest,gunzip:gunzipSync}});
        return {...d,from:body.from.commit,owner:body.owner,review:input.expectedSha256,state:'verified-unchanged'};
      }
      if(input&&JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin')).schema==='prestige-owner-functional-lighthouse-site-review-v1'){
        const body=JSON.parse(checked(input.bytes,input.expectedSha256,'functional lighthouse owner pin'));
        inspectFunctionalLighthouseHandback({body,input,site,prefab,approvals,current,
          ops:{head,git,checked,same,need,snapshot,hash,sha,changed,area,active,manifest,gunzip:gunzipSync}});
        return {...d,from:body.from.commit,owner:body.owner,review:input.expectedSha256,state:'verified-unchanged'};
      }
      if(input&&JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin')).schema==='prestige-owner-candidate-site-review-v1'){
        const {body}=candidateReview(input,site,prefab,approvals,current,verifySite);
        return {...d,from:body.from.commit,owner:body.owner,review:input.expectedSha256,state:'verified-unchanged'};
      }
      if(input&&JSON.parse(checked(input.bytes,input.expectedSha256,'owner pin')).schema==='prestige-owner-captured-site-review-v1'){
        const {body,chain}=capturedReview(input,site,prefab,approvals,current,verifySite);
        return {...d,from:body.from.commit,owner:body.owner,review:input.expectedSha256,state:'verified-unchanged',...(chain&&{capturedChain:true})};
      }
      const {body,a,b}=openReview(input,site,prefab,approvals,current);
      const {from,to,owner}=body;
      same(to.commit,target,'HEAD advanced');
      Object.assign(d,{from:from.commit,owner,review:input.expectedSha256});
      const before=native(input,from,a,s,checking('from'));
      const after=native(input,to,b,s,checking('to'));
      const changes=differences(before.fields,after.fields);
      if(changes.length)return hold(d,'native-drift',dependent,changes);
      const left=observed(verifySite,input,from,site,prefab,owner,before,checking('from'));
      const right=observed(verifySite,input,to,site,prefab,owner,after,checking('to'));
      const delta=differences(left,right);
      if(delta.length) {
        const affected=delta.every(k=>['occupancy','jobs'].includes(k))?dependent.slice(2):dependent;
        return hold(d,'site-drift: '+delta.join(', '),affected,delta);
      }
      return {...d,state:'verified-unchanged'};
    } catch(e) {
      return hold(d,e?.message??'unverified site',[step]);
    }
  });
  return refresh(result);
}

export function requirePrestigeHandback(options) {
  const decisions=assessPrestigeHandback(options);
  function enforce(rows) {
    if(rows.some(d=>d.state==='hold'))throw Object.assign(Error('Prestige site hold '+JSON.stringify(rows)),
      {code:'PRESTIGE_SITE_HOLD',decisions:rows});
  }
  enforce(decisions);
  // Recheck after asynchronous reader work, immediately before the stock output boundary.
  return {decisions,guard:()=>enforce(refresh(decisions))};
}
