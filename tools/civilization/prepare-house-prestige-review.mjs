// Collects one original house after its two installed runs, for the stock prepublish review and the owner's writer.
// It walks a resident to every bed and back in both staged saves, then files evidence that already exists.
// It opens no browser, approves nothing and changes no file outside its new folder.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {createM7MobCollisionReader} from '../../src/mobs/ecosystem-world-geometry.mjs';
import {createWorldQuery} from '../../src/mobs/world-query.mjs';
import {ELDERWOOD_WORKERS} from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import {runtimeSectionForY} from '../../src/world-height.mjs';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {prefabChecks} from './prepare-prefab-review-packet.mjs';
import {compareResidentialPair,prepareResidentialReceiving} from './residential-receiving-input.mjs';
import {walkResidentRoute} from './resident-route-traversal.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),json=value=>Buffer.from(JSON.stringify(value)),hash=value=>sha(json(value));
const schema='mythwrought.production-qualification-receipt.v1',pictures={front:'front.png',inside:'inside.png',returnView:'returned.png'};
const {species}=ELDERWOOD_WORKERS.find(worker=>worker.id==='aw:seed-trader');
// The same body as the native house check: it cannot climb a step that a resident cannot.
const resident={...species,movement:{...species.movement,stepHeight:0}};

/** The rows that reviewedResidentialCapacity() asks for. The stock comparison must first find every bed in this exact save. */
export async function proveResidentBedRoutes({pair,receiving,original}){
  const plan=JSON.parse(pair.planBytes);
  const {rooms}=compareResidentialPair(receiving,pair,{scope:pair.scope,plot:{...original,...plan.pose},beforeSha256:plan.beforeSha256});
  const rows=await inspectSavedVillageStage(pair.paving,world=>{
    const query=createWorldQuery(createM7MobCollisionReader(world),{resident:()=>true,sectionAt:runtimeSectionForY,observe:()=>({hazard:false})});
    const walk=route=>walkResidentRoute(query,route,world.seed,resident);
    return rooms.map(({room,bed,bedVariant,route})=>({room,bed,variant:bedVariant,forward:walk(route),reverse:walk(route.toReversed())}));
  },{allowCompactPack1:true});
  assert(rows.every(row=>row.forward.ok&&row.reverse.ok),'a resident cannot walk to every bed and back');
  return rows;
}

/** Files the bytes of one native report and two finished runs. `seen` is the sentence of the person who looked at the pictures. */
export async function assembleHousePacket({frozen,nativeBytes,runs,seen,approvals}){
  const native=JSON.parse(nativeBytes),[row]=native.results,{canonicalId,sourceVersion,placement:basePlacement,turns}=row,original={canonicalId,sourceVersion};
  assert(native.scopeMode==='--selected-houses'&&native.results.length===1&&row.state==='native-compatible'&&turns===0,'needs one native house at turn zero');
  assert.deepEqual([native.builderHead,native.builderTree],[frozen.builderHead,frozen.builderTree],'native report from another Builder');
  assert(runs.length===2&&typeof seen==='string'&&/\S/.test(seen),'needs two runs and a sentence from the person who looked at the pictures');
  const record=frozen.sources.get(canonicalId),{blueprint}=await readPinnedBlueprint(frozen.inherited,record),payload=json(blueprint);
  assert.equal(sha(payload),sourceVersion);
  const orientations=[...new Set([0,...runs.map(run=>JSON.parse(run.report).plot.turns)])].sort();
  const placement={...basePlacement,orientations};
  const receiving=await prepareResidentialReceiving({blueprint,result:row,fixtureSha256:hash(row.fixtureOverrides),contractSha256:hash(basePlacement),orientations});
  const files=new Map(),store=bytes=>{files.set(sha(bytes),bytes);return sha(bytes)};
  store(payload);
  const report=store(nativeBytes),sites=[];
  for(const run of runs){
    const pair=JSON.parse(run.pair),result=JSON.parse(run.report);
    assert(result.ok&&result.pairPin===sha(run.pair),'an unfinished run, or a run of another pair');
    // The stock review refuses this too, but without saying why. The record keeps the time at which the runner file was written.
    const {launcherModifiedMs,sessions:[warm]}=JSON.parse(run.launch);
    assert(launcherModifiedMs<=warm.createdMs,'this checkout wrote the runner file after the run: use the checkout that ran it, or save launch.json there first');
    for(const key of Object.keys(pictures))assert.equal(store(run.pictures[key]),result[key]);
    sites.push({pair,result,pins:{pair:store(run.pair),report:store(run.report),launch:store(run.launch),
      beds:store(json(await proveResidentBedRoutes({pair,receiving,original})))}});
  }
  const [{result,pins}]=sites,owners=result.ownerCoverage.keys;
  const closure=[...new Map([...native.harness.files,...native.dependencies.files])].sort(([a],[b])=>a<b?-1:1);
  const subject={...original,role:'residence',placementContractSha256:hash(placement),prefabDependenciesSha256:hash(closure)};
  const {doors,staticPlacements}=buildReviewedHearthOverlay(blueprint,sourceVersion,{},buildHearthsDoorSuccessor);
  const views=store(json({schema:'mythwrought.prestige-original-visual-review.v1',capture:false,sourceVersion,report:pins.report,
    images:Object.keys(pictures).map(key=>({key,sha256:result[key]})),ownerKeys:owners,description:seen}));
  const authored=store(json({schema:'mythwrought.prefab-intrinsic-owner-review.v1',subject,
    source:{commit:frozen.builderHead,tree:frozen.builderTree,path:record.sourcePath,blob:record.sourceBlob,payloadSha256:sourceVersion,record},
    closure,isoClaims:prefabChecks,materials:{native:staticPlacements.length},contacts:placement.foundations.length,doors:doors.length,
    archivedPhysicalSha256:report,rendererScope:{nativeSnapshot:row.nativeSnapshot,observedInstalledOwners:owners,sourceReport:pins.report},
    exportedVisuals:{sha256:views,views:Object.keys(pictures).length},installedPaintAndSilhouette:pins.report,
    groundedRoleWitness:[report,pins.report,...sites.map(site=>site.pins.beds)],
    reservedWitness:{authoredPortals:blueprint.portals,work:'residence-no-worker',rooms:row.rooms,sourceLiveIntegration:blueprint.liveIntegration},
    currentRun:{reportSha256:report,mode:native.scopeMode,turns,nativeSnapshot:row.nativeSnapshot}}));
  const documents={'entry.unsigned.json':json({...original,role:'residence',biome:blueprint.biome,classes:[result.identity.classification],placement,
    prefabDependenciesSha256:subject.prefabDependenciesSha256}),
  'prefab.unsigned.json':json({schema,kind:'prefab',subject,evidence:Object.fromEntries(prefabChecks.map(check=>[check,{artifactSha256:authored,assertion:check}]))})};
  sites.forEach(({pair,result:run,pins:own},i)=>{
    const {identity:{biome,classification},plot:{origin,turns}}=run,before=run.beforeSha256;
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
  return {files,documents,index,receiving,grantsAuthority:false};
}

// The record saved after the run, or else what the stock reader finds in the closed browser profile now.
async function launchRecord(run){
  try{return await readFile(join(run,'launch.json'));}catch(error){if(error.code!=='ENOENT')throw error;}
  return execFileSync(process.execPath,['tests/helpers/civ-prestige-session-evidence.mjs',run],{maxBuffer:1<<26});
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [builder,nativeFile,nativePin,out,seen,...pairs]=process.argv.slice(2);
  assert(pairs.length===4,'BUILDER NATIVE_REPORT NATIVE_REPORT_SHA256 NEW_FOLDER "WHO LOOKED AT THE PICTURES AND WHAT THEY SHOW" PAIR_1 RUN_FOLDER_1 PAIR_2 RUN_FOLDER_2');
  const nativeBytes=await readFile(nativeFile);assert.equal(sha(nativeBytes),nativePin);
  const runs=[];
  for(const [pair,run] of [pairs.slice(0,2),pairs.slice(2)])runs.push({pair:await readFile(pair),report:await readFile(join(run,'report.json')),
    launch:await launchRecord(run),
    pictures:Object.fromEntries(await Promise.all(Object.entries(pictures).map(async([key,file])=>[key,await readFile(join(run,file))])))});
  const approvals=sha(gunzipSync(await readFile('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
  const {files,documents,index,receiving}=await assembleHousePacket({frozen:await openPinnedBuilderSources(builder),nativeBytes,runs,seen,approvals});
  await mkdir(out);await mkdir(join(out,'review/artifacts'),{recursive:true});
  const write=(name,bytes)=>writeFile(join(out,name),bytes,{flag:'wx'});
  await Promise.all([...[...files].map(([name,bytes])=>write('review/artifacts/'+name,bytes)),
    ...Object.entries(documents).map(([name,bytes])=>write('review/'+name,bytes)),
    write('index.json',json(index)),write('residential-receiving.mjs',receiving.module)]);
  console.log(JSON.stringify({index:join(out,'index.json'),sha256:hash(index),homes:receiving.capacity,rooms:receiving.state,grantsAuthority:false}));
}
