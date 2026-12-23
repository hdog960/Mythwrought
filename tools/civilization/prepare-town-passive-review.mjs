// Collects one passive Town original after its two installed runs, for the stock passive-catalog-handoff and the owner's writer.
// It files evidence that already exists. It opens no browser, approves nothing and changes no file outside its new folder.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {desertTownPassiveOriginals,authoredPassiveTownDeclaration} from './desert-town-passive-receiver.mjs';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {prefabChecks} from './prepare-prefab-review-packet.mjs';
import {stockRunner,townRunnerBytes} from './town-first-road-runner.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),json=value=>Buffer.from(JSON.stringify(value)),hash=value=>sha(json(value));
const schema='mythwrought.production-qualification-receipt.v1',role='passive-public-access';
const pictures={front:'front.png',inside:'inside.png',returnView:'returned.png'};

/** Files the bytes of one native report and two finished runs. `runner` is the Town copy that ran them. `seen` is the sentence of
 * whoever looked at the pictures. */
export async function assembleTownPassivePacket({frozen,nativeBytes,runner,runs,seen,approvals}){
  const native=JSON.parse(nativeBytes),[row]=native.results,{canonicalId,sourceVersion,placement,turns}=row,original={canonicalId,sourceVersion};
  const policy=desertTownPassiveOriginals.find(o=>o.canonicalId===canonicalId&&o.sourceVersion===sourceVersion);
  assert(policy?.turns===0&&turns===0&&policy.placementContractSha256===hash(placement),'not a reviewed passive Town original at turn zero');
  assert(native.scopeMode==='--selected-hearth-services'&&native.results.length===1&&row.state==='native-compatible'&&
    !Object.hasOwn(row,'workday')&&!row.fixtureOverrides.length,'needs one native original without a worker or a fixture change');
  assert.deepEqual([native.builderHead,native.builderTree],[frozen.builderHead,frozen.builderTree],'native report from another Builder');
  assert(runs.length===2&&typeof seen==='string'&&/\S/.test(seen),'needs two runs and a sentence from whoever looked at the pictures');
  const record=frozen.sources.get(canonicalId),{blueprint}=await readPinnedBlueprint(frozen.inherited,record),payload=json(blueprint);
  assert.equal(sha(payload),sourceVersion);assert(authoredPassiveTownDeclaration(policy,blueprint));
  const files=new Map(),store=bytes=>{files.set(sha(bytes),bytes);return sha(bytes)};
  store(payload);
  const report=store(nativeBytes),executed=store(runner),sites=[];
  for(const run of runs){
    const pair=JSON.parse(run.pair),result=JSON.parse(run.report),{identity,plot:{origin:[x,y,z]}}=result;
    assert(result.ok&&result.pairPin===sha(run.pair),'an unfinished run, or a run of another pair');
    assert.deepEqual([identity.classification,identity.biome],['town',policy.biome],'a run in another kind of settlement');
    assert.equal(JSON.parse(run.launch).executedLauncherSha256,executed,'a run by another runner');
    // Public floor is the whole service here, so both ways of the walk must have stood in every authored room.
    for(const {id,min,max} of blueprint.rooms)for(const trip of [result.inward,result.outward])
      assert(trip.completed.some(({point:at})=>[at[0]-x,at[1]-y,at[2]-z].every((v,i)=>v>=min[i]&&v<max[i]+1)),'the walk never stood in '+id);
    for(const key of Object.keys(pictures))assert.equal(store(run.pictures[key]),result[key]);
    sites.push({pair,result,pins:{pair:store(run.pair),report:store(run.report),launch:store(run.launch)}});
  }
  const [{result,pins}]=sites,owners=result.ownerCoverage.keys;
  const closure=[...new Map([...native.harness.files,...native.dependencies.files])].sort(([a],[b])=>a<b?-1:1);
  const subject={...original,role,placementContractSha256:hash(placement),prefabDependenciesSha256:hash(closure)};
  const views=store(json({schema:'mythwrought.prestige-original-visual-review.v1',capture:false,sourceVersion,report:pins.report,
    images:Object.keys(pictures).map(key=>({key,sha256:result[key]})),ownerKeys:owners,description:seen}));
  const authored=store(json({schema:'mythwrought.prefab-intrinsic-owner-review.v1',subject,
    source:{commit:frozen.builderHead,tree:frozen.builderTree,path:record.sourcePath,blob:record.sourceBlob,payloadSha256:sourceVersion,record},
    closure,isoClaims:prefabChecks,materials:{native:blueprint.placements.length},contacts:placement.foundations.length,doors:placement.entrances.length,
    archivedPhysicalSha256:report,rendererScope:{nativeSnapshot:row.nativeSnapshot,observedInstalledOwners:owners,sourceReport:pins.report},
    exportedVisuals:{sha256:views,views:Object.keys(pictures).length},installedPaintAndSilhouette:pins.report,
    groundedRoleWitness:[report,...sites.map(site=>site.pins.report)],
    reservedWitness:{service:role,work:'none',authoredProgram:blueprint.architecturalIdentity.program,authoredPortals:blueprint.portals,
      switchedOff:Object.fromEntries(policy.inert.map(name=>[name,blueprint.architecturalIdentity[name]])),...(policy.passiveProgram&&{sourceProgram:policy.passiveProgram,liveIntegration:blueprint.liveIntegration}),roomsWalked:blueprint.rooms.map(room=>room.id)},
    currentRun:{reportSha256:report,mode:native.scopeMode,turns,nativeSnapshot:row.nativeSnapshot}}));
  const documents={'entry.unsigned.json':json({...original,role,biome:blueprint.biome,classes:['town'],placement,
    prefabDependenciesSha256:subject.prefabDependenciesSha256}),
  'prefab.unsigned.json':json({schema,kind:'prefab',subject,evidence:Object.fromEntries(prefabChecks.map(check=>[check,{artifactSha256:authored,assertion:check}]))})};
  sites.forEach(({pair,result:run,pins:own},i)=>{
    const {identity:{biome,classification},plot:{origin}}=run,before=run.beforeSha256;
    const scope={...pair.scope,biome,classification,origin,turns,baselineSha256:before,runtimeDependenciesSha256:run.manifestPin,
      placementSha256:sha(pair.placement),pavingSha256:sha(pair.paving),placementAuthority:'prestige',servicePath:'ordinary',
      prestigePlanSha256:run.planSha256,prestigeBeforeSha256:before};
    const from={bearing:own.pair,road:own.pair,gameplay:own.report,settingsSave:own.report,offlineRecovery:own.report};
    documents['site'+(i+1)+'.unsigned.json']=json({schema,kind:'site',subject,scope,
      evidence:Object.fromEntries(Object.entries(from).map(([assertion,artifactSha256])=>[assertion,{assertion,artifactSha256}]))});
  });
  const named=file=>({file,sha256:sha(documents[file])});
  const index={schema:'prestige-sealed-review-v1',directory:'review',approvals,entry:named('entry.unsigned.json'),prefab:named('prefab.unsigned.json'),
    sites:sites.map(({result:run,pins:own},i)=>({...named('site'+(i+1)+'.unsigned.json'),seal:run.manifestPin,launch:own.launch}))};
  return {files,documents,index,grantsAuthority:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [builder,nativeFile,nativePin,out,seen,...pairs]=process.argv.slice(2);
  assert(pairs.length===4,'BUILDER NATIVE_REPORT NATIVE_REPORT_SHA256 NEW_FOLDER "WHO LOOKED AT THE PICTURES AND WHAT THEY SHOW" PAIR_1 RUN_FOLDER_1 PAIR_2 RUN_FOLDER_2');
  const nativeBytes=await readFile(nativeFile);assert.equal(sha(nativeBytes),nativePin);
  const runs=[];
  for(const [pair,run] of [pairs.slice(0,2),pairs.slice(2)])runs.push({pair:await readFile(pair),report:await readFile(join(run,'report.json')),
    launch:await readFile(join(run,'launch.json')),
    pictures:Object.fromEntries(await Promise.all(Object.entries(pictures).map(async([key,file])=>[key,await readFile(join(run,file))])))});
  const approvals=sha(gunzipSync(await readFile('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
  const {files,documents,index}=await assembleTownPassivePacket({frozen:await openPinnedBuilderSources(builder),nativeBytes,
    runner:townRunnerBytes(await readFile(stockRunner)),runs,seen,approvals});
  await mkdir(out);await mkdir(join(out,'review/artifacts'),{recursive:true});
  const write=(name,bytes)=>writeFile(join(out,name),bytes,{flag:'wx'});
  await Promise.all([...[...files].map(([name,bytes])=>write('review/artifacts/'+name,bytes)),
    ...Object.entries(documents).map(([name,bytes])=>write('review/'+name,bytes)),write('index.json',json(index))]);
  console.log(JSON.stringify({index:join(out,'index.json'),sha256:hash(index),artifacts:files.size,grantsAuthority:false}));
}
