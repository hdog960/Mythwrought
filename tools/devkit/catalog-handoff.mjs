import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';

const sha=(bytes,algorithm='sha256')=>createHash(algorithm).update(bytes).digest('hex');
const hashBlob=bytes=>sha(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1');
const safe=path=>typeof path==='string' && /^[a-zA-Z0-9_./-]+$/.test(path) && !path.startsWith('/') &&
  !path.split('/').some(part=>!part||part==='.'||part==='..');
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));

function gitView(root,tree=null) {
  const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:32<<20});
  const mode=git('rev-parse','--show-object-format').toString().trim();
  assert.equal(mode,'sha1','Unknown Git object format for Mythwrought handoff');
  const records=git(...(tree?['ls-tree','-rz',tree]:['ls-files','--stage','-z'])).toString().split('\0').filter(Boolean);
  const blobs=new Map();
  for(const row of records){
    const [header,path]=row.split('\t'), data=header.split(' ');
    if(!tree)assert.equal(data[2],'0','Unmerged Git index');
    if((tree?data[1]==='blob':data[0]==='100644'||data[0]==='100755')&&safe(path))
      blobs.set(path,tree?data[2]:data[1]);
  }
  function exact(path) {
    assert(safe(path)&&blobs.has(path),'Missing Git-tracked handoff path: '+path);
    const bytes=readFileSync(resolve(root,path));
    if(hashBlob(bytes)===blobs.get(path))return bytes;
    // Diagnose only. Never rewrite or hash a normalized variant as accepted proof.
    const lf=Buffer.from(bytes.toString('utf8').replaceAll('\r\n','\n'));
    if(!bytes.includes(0) && hashBlob(lf)===blobs.get(path))
      throw Error('CRLF-only checkout drift: '+path+'; use an exact LF detached checkout, not a new evidence pin');
    throw Error('Working bytes differ from '+(tree?'selected commit':'Git index')+': '+path);
  }
  return {git,exact};
}

export function inspectOwnerPrefabCheckout({root=process.cwd(),manifest}) {
  const {exact}=gitView(root);
  const rows=manifest?.candidates;
  assert(Array.isArray(rows)&&rows.length>0&&rows.every(r=>Array.isArray(r.closure)&&r.closure.length>0),'Expected real prefab dependency closures');
  const paths=[...new Set(rows.flatMap(r=>r.closure))];
  assert(paths.every(safe),'Prefab closure must use Git-relative paths');
  for(const path of paths)exact(path);
  return {exactDependencyFiles:paths.length,workingBytesMatchGitIndex:true};
}

export function auditCatalogRelease({root=process.cwd(),base,commit,promptUtc,proofCompleteUtc,writerAcceptedUtc,remoteVerifiedUtc,remoteCommit,unchangedCatalog=false}) {
  const started=performance.now();
  assert(/^[a-f0-9]{40}$/.test(base??''),'Expected exact prior development commit');
  if(commit!==undefined)assert(/^[a-f0-9]{40}$/.test(commit),'Expected exact release commit');
  for(const time of [promptUtc,proofCompleteUtc,writerAcceptedUtc,remoteVerifiedUtc])if(time!==undefined)
    assert(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(time)&&Number.isFinite(Date.parse(time)),'Expected observed UTC phase timestamp');
  if(remoteVerifiedUtc!==undefined||remoteCommit!==undefined)
    assert(commit&&remoteCommit===commit&&remoteVerifiedUtc,'Remote observation must name the exact committed release');
  const {git,exact}=gitView(root,commit), show=(ref,path)=>git('show',ref+':'+path);
  assert.equal(git('rev-parse',commit?commit+'^':'HEAD').toString().trim(),base,'Release does not directly follow the pinned baseline');
  const area='assets/civilization/ordinary-desert-production/';
  const zip=bytes=>JSON.parse(gunzipSync(bytes));
  const old=zip(show(base,area+'production-approvals.json.gz'));
  const ledgerBytes=exact(area+'production-approvals.json.gz'), latest=zip(ledgerBytes);
  const oldCatalog=zip(show(base,area+'catalog.json.gz')), index=exact(area+'catalog.json.gz'), catalog=zip(index);
  const unchanged=old.admissions.length;
  const added=latest.admissions.slice(unchanged);
  same(latest.admissions.slice(0,unchanged),old.admissions);
  same({...latest,admissions:old.admissions,indexSha256:old.indexSha256}, old);
  same(catalog.sources.slice(0,oldCatalog.sources.length),oldCatalog.sources);
  same(catalog.geometry.records.slice(0,oldCatalog.geometry.records.length),oldCatalog.geometry.records);
  same({...catalog,sources:oldCatalog.sources,geometry:{...catalog.geometry,records:oldCatalog.geometry.records}},oldCatalog);
  const decisionBytes=exact(area+'decision.json'), decision=JSON.parse(decisionBytes);
  const pairs=rows=>rows.map(({canonicalId,sourceVersion,version})=>[canonicalId,sourceVersion??version]);
  if(unchangedCatalog){
    assert.equal(added.length,0,'No-addition claim conflicts with the actual ledger');
    for(const name of ['catalog.json.gz','production-approvals.json.gz','catalog-pins.mjs','decision.json'])
      assert.deepEqual(exact(area+name),show(base,area+name),'No-addition release changed catalog bytes: '+name);
    assert([promptUtc,proofCompleteUtc,writerAcceptedUtc,remoteVerifiedUtc,remoteCommit].every(x=>x===undefined),'No-admission release cannot carry admission clocks');
  } else {
    assert(added.length>0,'No actual catalog addition');
    assert.equal(decision.priorProductionVersions,unchanged);
    assert.equal(decision.newlyAdmitted,added.length);
    same(pairs(decision.entries),pairs(added));same(pairs(catalog.sources.slice(oldCatalog.sources.length)),pairs(added));
    same(pairs(catalog.geometry.records.slice(oldCatalog.geometry.records.length)),pairs(added));
  }
  const pins=JSON.parse(/^export const pins = ([\s\S]*);\s*$/.exec(exact(area+'catalog-pins.mjs').toString())?.[1]??'null');
  assert(pins,'Invalid catalog pin module');
  assert.equal(sha(gunzipSync(index)),pins.expectedIndexSha256);
  assert.equal(sha(gunzipSync(ledgerBytes)),pins.expectedApprovalSha256);
  const m=exact('nonblock-stage-assets.json'),{version,assets}=JSON.parse(m);
  assert(/^\d{8}-v\d+$/.test(version)&&Object.hasOwn(assets,'./'),'Invalid release manifest');
  const expectedWorker=exact('sw-nonblock-stage.js').toString().match(/^const STAGE_VERSION='([^']+)';$/m)?.[1];
  assert.equal(version,expectedWorker,'Worker / manifest stage version drift');
  for(const [url,digest]of Object.entries(assets)){
    assert(url.startsWith('./')&&/^[a-f0-9]{64}$/.test(digest),'Invalid manifest asset');
    const path=url==='./'?'index.html':url.slice(2);
    assert.equal(sha(exact(path)),digest,'Offline manifest bytes differ: '+url);
  }
  for(const row of added){
    const directory=pins.geometry[row.sourceVersion], path='assets/civilization/'+directory+'/'+row.sourceVersion+'.json.gz';
    assert(safe(directory)&&Object.hasOwn(assets,'./'+path),'New catalog geometry not included in offline manifest');
    const payload=gunzipSync(exact(path)),source=catalog.sources.find(s=>s.canonicalId===row.canonicalId&&s.version===row.sourceVersion),record=catalog.geometry.records.find(s=>s.canonicalId===row.canonicalId&&s.version===row.sourceVersion);
    assert(source&&record,'Missing exact new source / geometry record');
    if(source.versionBasis==='compiled-cells-and-source'){
      assert.equal(record.sourceBlob,source.sourceBlob,'Compiled original source blob differs');
      assert.equal(record.sourcePath,source.sourcePath,'Compiled original source path differs');
      assert(/^[a-f0-9]{64}$/.test(record.payloadSha256??''),'Missing certified compiled payload SHA');
      assert.equal(sha(payload),record.payloadSha256,'New compiled geometry payload does not match certified original');
      const blueprint=JSON.parse(payload),cells=blueprint.cells??blueprint.voxels??blueprint.placements;
      assert.equal(blueprint.id,source.producerId??row.canonicalId);assert(Array.isArray(cells),'Missing compiled original cells');
      const signature=sha(JSON.stringify(cells));assert.equal(signature,source.signature,'Compiled cell signature differs');
      assert.equal(sha(source.sourceBlob+'\n'+signature),row.sourceVersion,'Compiled source version differs');
    }else assert.equal(sha(payload),row.sourceVersion,'New geometry payload does not match certified original');
  }
  const localAdmissionCommitUtc=commit&&!unchangedCatalog?new Date(git('show','-s','--format=%cI',commit).toString().trim()).toISOString():null;
  const promptToLocalAdmissionMs=promptUtc&&localAdmissionCommitUtc?Date.parse(localAdmissionCommitUtc)-Date.parse(promptUtc):null;
  const observed=[promptUtc,proofCompleteUtc,writerAcceptedUtc,localAdmissionCommitUtc,remoteVerifiedUtc].filter(Boolean).map(Date.parse);
  assert(observed.every((ms,i)=>i===0||ms>=observed[i-1]),'Catalog phase timestamp order is inconsistent');
  return {base,commit:commit??null,version,manifestSha256:sha(m),exactAssets:Object.keys(assets).length,unchangedApprovals:unchanged,
    admissions:latest.admissions.length,verifiedAdditions:pairs(added),decisionSha256:sha(decisionBytes),promptUtc:promptUtc??null,localAdmissionCommitUtc,
    proofCompleteUtc:proofCompleteUtc??null,writerAcceptedUtc:writerAcceptedUtc??null,remoteVerifiedUtc:remoteVerifiedUtc??null,
    remoteObservedCommit:remoteCommit??null,promptToLocalAdmissionMs,
    promptToRemoteObservationMs:promptUtc&&remoteVerifiedUtc?Date.parse(remoteVerifiedUtc)-Date.parse(promptUtc):null,
    remotePublicationVerifiedByTool:false,auditMilliseconds:Math.round(performance.now()-started)};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [kind,arg,...flags]=process.argv.slice(2);
  if(kind==='prefab-checkout'&&arg&&!flags.length){
    console.log(JSON.stringify(inspectOwnerPrefabCheckout({manifest:JSON.parse(readFileSync(arg))})));
  }else if(kind==='release'&&arg&&flags.every(f=>f==='--unchanged-catalog'||/^--(?:commit|prompt-utc|proof-complete-utc|writer-accepted-utc|remote-verified-utc|remote-commit)=.+$/.test(f))&&
    new Set(flags.map(f=>f.split('=')[0])).size===flags.length){
    const get=key=>flags.find(f=>f.startsWith('--'+key+'='))?.slice(key.length+3);
    console.log(JSON.stringify(auditCatalogRelease({base:arg,commit:get('commit'),promptUtc:get('prompt-utc'),proofCompleteUtc:get('proof-complete-utc'),
      writerAcceptedUtc:get('writer-accepted-utc'),remoteVerifiedUtc:get('remote-verified-utc'),remoteCommit:get('remote-commit'),unchangedCatalog:flags.includes('--unchanged-catalog')})));
  }else throw Error('Usage: catalog-handoff prefab-checkout MANIFEST | release EXACT_BASE [--commit=EXACT_RELEASE] [--prompt-utc=OBSERVED_UTC]');
}
