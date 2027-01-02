// Read-only batch front end. The official writer and installed runner retain their original authority.
import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,join,dirname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {assertSealedStageShell} from '../../scripts/ci/build-stage-cache-manifest.mjs';
import {alphaBuildingScope} from '../../assets/civilization/alpha-1515-scope.mjs';
import {pins} from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import {allowsNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {ordinaryQualificationHealthSource} from '../../src/civilization/ordinary-single-shop-health.mjs';
import {verifyHealthNativePair,inspectOrdinaryHealthBinding} from './prestige-player-health-preflight.mjs';
import {villagePlacementStageScope,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {digest,ownerFileOptions,readPinnedOwnerBytes} from './prestige-owner-claims.mjs';
import {screenPrestigeOwnerBatch} from './prestige-owner-batch.mjs';
import {currentAlphaVersion} from './prestige-alpha-versions.mjs';
import {screenSource,sourceIdentity} from './prestige-source-check.mjs';
import {assertCatalogSiteSeedPlan} from './prestige-catalog-seed-plan.mjs';
import {resolveOriginalManual14Construction} from '../../src/civilization/manual14-expanded-world.mjs';

const base=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'../..'));
const pin=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const load=name=>readFileSync(join(base,name));
const manifestPath='nonblock-stage-assets.json';
const pro='assets/civilization/ordinary-desert-production/';
const ledger=pro+'production-approvals.json.gz';
const groupCount=keys=>Object.fromEntries([...new Set(keys)].sort().map(k=>[k,keys.filter(x=>x===k).length]));

export function inspectStock({full=false}={}){
  const raw=load(manifestPath), manifest=JSON.parse(raw);
  const read=p=>{
    const name=p==='./'?'index.html':p.slice(2);
    const file=realpathSync(join(base,name));
    assert(file.startsWith(base+sep),'Asset escapes the game directory');
    return readFileSync(file);
  };
  const shell=assertSealedStageShell(manifest,read);
  const verify=p=>{
    const b=read(p);
    assert.equal(digest(b),manifest.assets[p],'Offline asset changed '+p);
    return b;
  };
  if(full) for(const path of Object.keys(manifest.assets))verify(path);
  for(const path of ['assets/civilization/alpha-1515-scope.mjs',pro+'catalog-pins.mjs'])verify('./'+path);
  const data=verify('./'+ledger), approvalBytes=gunzipSync(data);
  assert.equal(digest(approvalBytes),pins.expectedApprovalSha256,'Approval pins changed');
  const {admissions,builderHead,indexSha256}=JSON.parse(approvalBytes);
  const catalog=gunzipSync(verify('./'+pro+'catalog.json.gz'));
  assert.equal(digest(catalog),pins.expectedIndexSha256,'Catalog pins changed');
  assert.equal(indexSha256,pins.expectedIndexSha256);
  assert.equal(builderHead,alphaBuildingScope.builderHead);
  const alpha=new Map(alphaBuildingScope.originals.filter(r=>r[2]==='alpha').map(([id,v])=>[id,v]));
  const current=new Map();
  for(const {canonicalId:id,sourceVersion:version} of admissions){
    assert(alpha.has(id)&&!current.has(id)&&pin(version),'Unexpected or duplicated admission '+id);
    current.set(id,version);
  }
  const selector=verify('./src/civilization/alpha-building-scope.mjs').toString();
  const individuals=[...new Set(selector.match(/\b[0-9a-f]{64}\b/g)??[])];
  const remaining=[...alpha].filter(([id])=>!current.has(id)).map(([id,frozenVersion])=>{
    const sourceVersion=currentAlphaVersion(id,frozenVersion,individuals);
    return {id,frozenVersion,sourceVersion,requiresSuccessor:sourceVersion!==frozenVersion};
  });
  const pending=new Map(remaining.map(r=>[r.id,r]));
  const manifestSha256=digest(raw),approvalsSha256=digest(data);
  const summary={manifestSha256,approvalsSha256,shell,fullAssetCheck:full,assetCount:Object.keys(manifest.assets).length,
    countBasis:'local-catalog-only',catalogEntries:current.size,
    target:alpha.size,remaining:remaining.length,byType:groupCount(remaining.map(r=>r.id.split(':')[1])),
    unresolvedVersions:remaining.filter(r=>!r.sourceVersion).length,
    requiresSuccessor:remaining.filter(r=>r.requiresSuccessor).length};
  const checkCurrent=()=>{
    assert.equal(digest(load(manifestPath)),manifestSha256,'Game changed during screening');
    assert.equal(digest(load(ledger)),approvalsSha256,'Catalog changed during screening');
  };
  return {summary,remaining,current,pending,checkCurrent};
}

// Camera plans may be supplied only as exact current nominations. A stale plan
// gets a camera-only repair instruction. It must not invalidate good site work.
export function checkCamera(camera,{plot,scope,manifestSha256,pairSha256,nativeSha256},mask){
  assert.deepEqual(camera.plot,plot,'camera plot');
  assert.deepEqual(camera.scope,scope,'camera world');
  assert.deepEqual([camera.manifestSha256,camera.pairSha256,camera.nativeReportSha256],
    [manifestSha256,pairSha256,nativeSha256],'camera build or evidence');
  assert(Array.isArray(camera.owners)&&camera.owners.length,'missing source owners');
  assert.deepEqual(camera.uncovered,[],'uncovered source owners');
  const views=camera.views??camera.broad;
  assert(Array.isArray(views)&&views.length,'missing exterior views');
  const seats=[...views,...(camera.strictSupplement??[]),...(camera.weatherRoofOptic?[camera.weatherRoofOptic]:[])];
  for(const v of seats){
    const [x,y,z]=v.seat;
    assert(v.seat.length===3&&[x,z].every(Number.isSafeInteger)&&Number.isFinite(y)&&Number.isSafeInteger(y*2),
      'off-grid camera');
    assert(!mask.occupied(x,z),'camera overlaps a claimed column');
  }
  return {state:'metadata-only',seats:seats.length,visualCredit:false};
}

export async function prepareBatch(request,inputs,stock){
  assert(request?.schema==='mythwrought.prestige-prepare.v1'&&Array.isArray(request.groups)&&
    request.groups.length>0&&request.groups.length<=256,'Expected 1–256 source groups');
  assert.equal(request.manifestSha256,stock.summary.manifestSha256,'Different installed stage');
  assert.deepEqual(request.owners,inputs.stamp,'Different ownership revision or bytes');
  const sources=new Map(),checked=new Map(),groups=[],nonCandidates=new Map(),keys=new Set();
  const started=performance.now();
  for(const group of request.groups){
    const {key,source,sourceSha256:filePin}=group;
    assert(typeof key==='string'&&key.trim()&&!keys.has(key),'Duplicate group key');keys.add(key);
    assert(pin(filePin),'Missing exact source pin');
    const payload=JSON.parse(readPinnedOwnerBytes(source,filePin));
    const {id,version,payloadSha256}=sourceIdentity(payload,group.original);
    if(group.sourceVersion!==undefined)assert.equal(group.sourceVersion,version,'Wrong frozen source version');
    assert(typeof id==='string'&&id&&!sources.has(id),'Missing or duplicate original');
    sources.set(id,{payload,version,path:source,filePin,group});
    const stop=(state,reason,details)=>nonCandidates.set(key,{key,id,state,reason,details,selected:[]});
    if(stock.current.has(id)&&(request.compiledStage!==true||stock.current.get(id)!==version)){
      stop('skipped',stock.current.get(id)===version?'already-admitted':'other-version-admitted');continue;
    }
    if(!allowsNewAlphaBuilding({canonicalId:id,sourceVersion:version})){
      stop('hold','requires-current-alpha-source',{expected:stock.pending?.get(id)?.sourceVersion??null,received:version});continue;
    }
    const integrity=screenSource(payload,payloadSha256);
    if(integrity.hold){stop('hold',integrity.hold,integrity);continue;}
    checked.set(id,integrity);
    for(const {alternatives} of group.sites)for(const ref of alternatives){
      const c=JSON.parse(readPinnedOwnerBytes(ref.contract,ref.contractSha256));
      assert.deepEqual([c.canonicalId,c.sourceVersion],[id,version],'Mixed source/contract');
      if(payload.envelope){
        const {width,height,depth}=payload.envelope;
        if([width,height,depth].every(Number.isSafeInteger))
          assert.deepEqual(c.dimensions,[width,height,depth],'Footprint dimensions changed');
      }
    }
    groups.push(group);
  }
  async function resolveSource(ref){
    const item=sources.get(ref.canonicalId);
    assert(item&&item.version===ref.sourceVersion,'Missing expanded source for this staged plot');
    const g=item.group;
    const r=g.sites[0].alternatives[0],placement=JSON.parse(readPinnedOwnerBytes(r.contract,r.contractSha256));
    const settlement=JSON.parse(readPinnedOwnerBytes(r.native,r.nativeSha256)).site.classification;
    assert(['village','town','city'].includes(settlement),'Unknown native settlement');
    return resolveOriginalManual14Construction({
      get:id=>id===ref.canonicalId?{canonicalId:id,sourceVersion:item.version,placement,settlements:[settlement]}:null,
      loadBlueprint:(id,opts)=>id===ref.canonicalId&&opts.version===item.version?item.payload:null
    },ref);
  }
  function inspectCandidate({ref,record,read}){
    const {id,version,contractSha256}=record.source;
    const pair=JSON.parse(read(ref.pair,ref.pairSha256)),native=JSON.parse(read(ref.native,ref.nativeSha256));
    const scope=villagePlacementStageScope(pair.placement);
    const [plot]=openVillagePlacementStage(pair.placement,scope).stage.plots;
    const registration=ordinaryQualificationHealthSource(plot);
    let health='specialist-required';
    try{
      const verified=verifyHealthNativePair({native,pair,scope,plot,pairSha256:ref.pairSha256,
        placementContractSha256:contractSha256});
      if(registration){
        const result=inspectOrdinaryHealthBinding({scope,plot,...verified,declared:{
          placementContractSha256:contractSha256,mode:registration.mode,occupation:registration.occupation}});
        if(!result.ready)return {reason:result.state,details:{message:result.detail}};
        health='binding-only';
      }else if(ref.requireCanonicalHealthPreflight===true)return {reason:'missing-canonical-health-wiring'};
      assert.deepEqual([plot.canonicalId,plot.sourceVersion],[id,version]);
    }catch(e){return {reason:'native-route-or-scope-mismatch',details:{message:e.message.slice(0,350)}};}
    let camera={state:'plan-required',visualCredit:false};
    if(ref.camera!==undefined||ref.cameraSha256!==undefined){
      const raw=read(ref.camera,ref.cameraSha256);
      try{
        const plan=JSON.parse(raw);
        if(plan.queueRevision!==undefined)assert.equal(plan.queueRevision,inputs.stamp.queueRevision,'stale camera ownership');
        camera=checkCamera(plan,{plot,scope,manifestSha256:request.manifestSha256,
        pairSha256:ref.pairSha256,nativeSha256:ref.nativeSha256},inputs.forSeed(scope.seed));}
      catch(e){return {reason:'replan-camera-only',details:{message:e.message.slice(0,240)}};}
    }
    return {summary:{source:checked.get(id),health,camera,actualHealth:false,installed:false}};
  }
  const selections=groups.length?(await screenPrestigeOwnerBatch({schema:'mythwrought.prestige-owner-batch.v1',groups},
    inputs,{resolveSource,inspectCandidate})).groups:[];
  for(const group of selections){
    if(group.selected.length){
      group.seedPlan=assertCatalogSiteSeedPlan({purpose:group.purpose,source:group.source,
        sites:group.selected.map(({site,seed,region})=>({...group.source,site,seed,region}))});
    }
    nonCandidates.set(group.key,group);
  }
  for(const item of sources.values())readPinnedOwnerBytes(item.path,item.filePin);
  stock.checkCurrent();
  inputs.checkCurrent();
  const results=request.groups.map(g=>nonCandidates.get(g.key));
  return {schema:'mythwrought.prestige-prepare-result.v1',authority:false,reserved:false,admitted:false,
    installed:false,requiresFreshWriterCheck:true,owners:inputs.stamp,manifestSha256:request.manifestSha256,
    counts:groupCount(results.map(g=>g.state)),groups:results,elapsedMs:Math.round(performance.now()-started)};
}

// Simple local jobs can be listed by directory. Exact bytes are pinned before
// checking them, then rechecked on return. This is observation, not a signature.
export function expandJob(job,root,manifestSha256){
  const at=name=>{assert(typeof name==='string'&&name.trim(),'Missing file name');return resolve(root,name);};
  const pins=new Map();
  function bind(file,expected){
    const path=at(file);
    if(!pins.has(path))pins.set(path,digest(readFileSync(path)));
    const hash=pins.get(path);
    if(expected!==undefined)assert.equal(hash,expected,'Wrong input pin for '+path);
    return [path,hash];
  }
  assert(Number.isSafeInteger(job.queueRevision)&&job.queueRevision>=0,'Missing queue revision');
  assert(Array.isArray(job.groups)&&job.groups.length>0&&job.groups.length<=256,'Expected 1–256 groups');
  if(job.manifestSha256!==undefined)assert.equal(job.manifestSha256,manifestSha256,'Different installed stage');
  const [claims,snapshotSha256]=bind(job.claims,job.snapshotSha256);
  const [pairs,archiveSha256]=bind(job.pairs,job.archiveSha256);
  const owners={queueRevision:job.queueRevision,snapshotSha256,archiveSha256};
  const groups=job.groups.map(g=>{
    const [source,sourceSha256]=bind(g.source,g.sourceSha256);
    assert(Array.isArray(g.sites)&&[1,2].includes(g.sites.length),'Expected one job site or two catalog sites');
    const sites=g.sites.map(options=>{
      assert(Array.isArray(options)&&options.length,'Expected at least one alternative');
      return {alternatives:options.map(opt=>{
        const fields=typeof opt==='string'?{directory:opt}:opt;
        const ref={requireCanonicalHealthPreflight:fields.requireCanonicalHealthPreflight??g.requireCanonicalHealthPreflight??false};
        assert.equal(typeof ref.requireCanonicalHealthPreflight,'boolean');
        if(fields.claimSha256!==undefined)ref.claimSha256=fields.claimSha256;
        const dir=fields.directory===undefined?null:at(fields.directory);
        for(const name of ['pair','native','contract','previous','camera']){
          const input=fields[name]??(name==='contract'?g.contract:
            dir&&name==='pair'?join(dir,'native-pair.json'):dir&&name==='native'?join(dir,'native-report.json'):undefined);
          const key=name+'Sha256', expected=fields[key]??(name==='contract'?g.contractSha256:undefined);
          if(input===undefined&&expected===undefined&&['previous','camera'].includes(name))continue;
          [ref[name],ref[key]]=bind(input,expected);
        }
        return ref;
      })};
    });
    return {key:g.key,source,sourceSha256,sourceVersion:g.sourceVersion,original:g.original,sites};
  });
  const request={schema:'mythwrought.prestige-prepare.v1',manifestSha256,owners,compiledStage:job.compiledStage===true,groups};
  const options=['--queue-revision='+job.queueRevision,'--owner-snapshot='+claims,'--owner-sha256='+snapshotSha256,
    '--owner-pairs='+pairs,'--owner-pairs-sha256='+archiveSha256];
  return {request,options};
}

async function main([mode,...args]){
  if(mode==='screen'){
    assert(args.length===1||args.length===2,'screen JOB.json [SHA256]');
    const bytes=readFileSync(args[0]), hash=digest(bytes);
    if(args.length===2)assert.equal(hash,args[1],'Wrong job file');
    const stock=inspectStock({full:true});
    const {request,options}=expandJob(JSON.parse(bytes),dirname(resolve(args[0])),stock.summary.manifestSha256);
    const result=await prepareBatch(request,ownerFileOptions(options),stock);
    readPinnedOwnerBytes(args[0],hash);
    if(result.counts.hold)process.exitCode=2;
    return {...result,jobSha256:hash};
  }
  if(mode==='doctor'||mode==='inventory'){
    assert(!args.length,'Unexpected arguments');
    const {summary,remaining}=inspectStock({full:mode==='doctor'});
    return {authority:false,...summary,...(mode==='inventory'?{pending:remaining}:{})};
  }
  if(mode==='prepare'){
    const inputs=ownerFileOptions(args);
    assert(args.length===2&&inputs&&pin(args[1]),'prepare MANIFEST SHA256 plus the five pinned owner options');
    const request=JSON.parse(readPinnedOwnerBytes(...args));
    const result=await prepareBatch(request,inputs,inspectStock({full:true}));
    readPinnedOwnerBytes(...args);
    if(result.counts.hold)process.exitCode=2;
    return result;
  }
  throw Error('Use prestige.mjs doctor | inventory | screen JOB.json [SHA256] | prepare MANIFEST SHA256 [owner options]');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{console.log(JSON.stringify(await main(process.argv.slice(2)),null,2));}
  catch(e){console.error(JSON.stringify({authority:false,state:'invalid-input',message:e.message.slice(0,900)}));process.exitCode=1;}
}
