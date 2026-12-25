import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {openTheaterUnsignedOwnerPacket} from './theater-unsigned-owner-packet.mjs';
import {reviewedTheaterClosedPocket} from './reviewed-theater-circulation.mjs';
import {verifyOrdinaryTheaterDispatch,verifyOrdinaryTheaterNative,verifyOrdinaryTheaterInstalled} from './ordinary-theater-admission-ticket.mjs';
import {openPinnedBuilderSources} from './pinned-builder-sources.mjs';
import {bindPendingWriterSources} from './prestige-qualification-flow.mjs';
import {preparePrefabReviewPacket,prefabChecks} from './prepare-prefab-review-packet.mjs';
import {openProductionQualificationReceipt,assessOriginalProductionIntake} from './production-qualification-receipts.mjs';
import {checkColdCustody,readSessions,readDocumentHistory} from '../../tests/helpers/civ-prestige-cold-custody.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex'),json=o=>Buffer.from(JSON.stringify(o)),hash=o=>sha(json(o));
export async function reviewOrdinaryTheaterAdmission({builder,ticketFile,ticketSha256,plan,out}){
const [[req1,native1,live1],[req2,native2,live2]]=plan.sites.map(({request,native,live})=>[request,native,live]);
const ticketBytes=await readFile(ticketFile),ticket=JSON.parse(ticketBytes);
const root=process.cwd(),frozen=await openPinnedBuilderSources(builder);
const keep=new Map(),store=b=>{const bytes=Buffer.isBuffer(b)?b:json(b),pin=sha(bytes);keep.set(pin,bytes);return pin;};
const stockLauncher=await readFile('tests/civ-prestige-initial-road-browser.mjs');
const actualLauncher=await readFile('tests/civ-ordinary-theater-admission-browser.mjs');
const expectedLauncher=store(actualLauncher);
const closurePaths=[
 'src/civilization/trade-materializer.mjs','src/civilization/original-trade-shop-fixtures.mjs','src/civilization/settlement-materializer.mjs',
 'src/civilization/village-plot.mjs','src/civilization/settlement-survey.mjs','src/civilization/placement-stage.mjs','src/civilization/village-connection.mjs',
 'src/civilization/village-road.mjs','src/civilization/road-placement.mjs','src/civilization/site-discovery.mjs',
 'src/civilization/terrain-preparation-protection.mjs','src/voxel.mjs','src/world-height.mjs','src/builder-assets/manual-five-pack.mjs',
 'src/builder-assets/pack2.mjs','src/main.mjs','src/indexed-terrain-geometry.mjs','src/terrain-mesh-composition.mjs',
 'src/indexed-transparent-stream.mjs','src/world-height-stream.mjs','src/world-height-budget.mjs','src/builder-assets/manual14-mesh.mjs',
 'tools/civilization/paired-theater-frontage.mjs','tools/civilization/reviewed-theater-circulation.mjs','tools/civilization/plan-initial-prestige-frontage.mjs',
 'tools/civilization/prepare-initial-prestige-worker.mjs','tools/civilization/ordinary-theater-admission-ticket.mjs',
 'tests/helpers/civ-ordinary-theater-install.mjs','tests/civ-ordinary-theater-admission-browser.mjs',
 ...(ticket.obligations.movementPolicy?['src/civilization/authored-stage-stair-receiving.mjs','src/physics.mjs','tools/civilization/authored-stage-stairs.mjs','tools/civilization/theater-fast-route-complement.mjs','tools/civilization/native-lighthouse-route-replay.mjs','tests/helpers/civ-fast-representative.mjs','tests/helpers/aetherwilds-stock-walk.mjs']:[])
].sort();
const seal=JSON.parse(await readFile('nonblock-stage-assets.json'));
const closure=await Promise.all(closurePaths.map(async path=>{
 const pin=sha(await readFile(path));
 if(path.startsWith('src/'))assert.equal(seal.assets['./'+path],pin,'Changed installed dependency '+path);
 return [path,pin];
}));
const rows=[];
let authored;
for(const [slotIndex,[requestFile,native,live]] of [[req1,native1,live1],[req2,native2,live2]].entries()){
 const request=await readFile(requestFile);
 const binding=await verifyOrdinaryTheaterDispatch({builder,ticketBytes,ticketSha256,requestBytes:request,requestSha256:sha(request),slotIndex});
 authored??=binding.source;
 const [pair,summary,reportBytes]=await Promise.all([readFile(join(native,'ordinary-theater.json')),readFile(join(native,'summary.json')),readFile(join(live,'report.json'))]);
 const deposit=verifyOrdinaryTheaterNative(binding,pair,summary);
 const depositBytes=await readFile(join(native,'ordinary-theater-native-deposit.json'));
 assert.deepEqual(JSON.parse(depositBytes),deposit);
 const images=Object.fromEntries(await Promise.all(['front','inside','returned'].map(async name=>[name,await readFile(join(live,name+'.png'))])));
 const installed=verifyOrdinaryTheaterInstalled(binding,deposit,reportBytes,images);
 const observationBytes=await readFile(join(live,'ordinary-theater-installed-observation.json'));
 assert.deepEqual(JSON.parse(observationBytes),installed);
 const report=JSON.parse(reportBytes);
 assert.equal(report.executedLauncherSha256,expectedLauncher);
 const profile=join(live,'profile'),sessions=await readSessions(profile),documentHistory=await readDocumentHistory(profile,report.browserCustody);
 const custody={documentHistory,sessions,launcherSha256:sha(stockLauncher),executedLauncherSha256:expectedLauncher,reportSha256:sha(reportBytes)};
 checkColdCustody(report.browserCustody,custody);
 const visuals=Object.fromEntries(Object.entries(images).map(([k,b])=>[k,store(b)]));
 rows.push({scope:{...deposit.scope,biome:ticket.subject.biome,classification:ticket.subject.classification,origin:deposit.plot.origin,turns:deposit.plot.turns,
  placementAuthority:'ordinary',servicePath:'ordinary',placementSha256:deposit.stages[0],pavingSha256:deposit.stages[1],
  baselineSha256:binding.slot.beforeSha256,runtimeDependenciesSha256:ticket.build.seal},visuals,audience:installed.audience,
  pair:store(pair),summary:store(summary),report:store(reportBytes),cold:store(custody),request:store(request),capturedDeposit:store(depositBytes),capturedObservation:store(observationBytes)});
}
const {canonicalId,sourceVersion,placementContractSha256}=ticket.subject;
const subject={canonicalId,sourceVersion,role:'passive-public-access',placementContractSha256,prefabDependenciesSha256:hash(closure)};
const entry={...subject,biome:ticket.subject.biome,classes:[ticket.subject.classification],placement:authored.placement};
const bound=await bindPendingWriterSources({root,builder,entries:[entry]});
assert.equal(bound.approvalsSha256,ticket.build.approvals);
const original=frozen.sources.get(canonicalId),sourcePayload=store(json(authored.blueprint));
assert.equal(sourcePayload,sourceVersion);
const artifactSha256=store({subject,source:{commit:frozen.builderHead,tree:frozen.builderTree,path:original.sourcePath,
 blob:original.sourceBlob,payloadSha256:sourceVersion},closure,isoClaims:prefabChecks,materials:{native:authored.blueprint.voxels.length},
 contacts:entry.placement.foundations.length,doors:entry.placement.entrances.length,archivedPhysicalSha256:rows[0].summary,
 rendererScope:{seal:ticket.build.seal,reports:rows.map(r=>r.report)},exportedVisuals:{sha256:store(rows.map(r=>r.visuals)),views:6},
 reservedWitness:{reviewedClosedPocket:reviewedTheaterClosedPocket(authored.blueprint),audience:authored.audience,inactiveFixtures:authored.props,actualAudiences:rows.map(r=>r.audience)}});
const artifacts=resolve(out,'artifacts');await mkdir(out);await mkdir(artifacts);
for(const [pin,bytes] of keep)await writeFile(join(artifacts,pin),bytes,{flag:'wx'});
const {results:[review]}=await preparePrefabReviewPacket({root,builderEvidence:artifacts,pendingBuilder:builder,
 manifest:{schema:'mythwrought.prefab-review-manifest.v1',candidates:[{...subject,placement:entry.placement,
  payload:join(artifacts,sourceVersion),artifact:join(artifacts,artifactSha256),artifactSha256,closure:closurePaths}]}});
assert.equal(review.status,'ready-for-owner-review',JSON.stringify(review.missing));
const byVerdict=new Map();
async function open(bytes){
 const expectedSha256=sha(bytes),expected=JSON.parse(bytes);
 byVerdict.set(expectedSha256,expected.evidence);
 return openProductionQualificationReceipt({bytes,expectedSha256,readArtifact:pin=>keep.get(pin),
  verifyAssertion:({receipt,check,reference,bytes})=>hash(byVerdict.get(receipt.sha256)?.[check])===hash(reference)&&sha(bytes)===reference.artifactSha256});
}
const prefabBytes=Buffer.from(review.unsignedReceipt),prefab=await open(prefabBytes),siteBytes=rows.map(r=>json({
 schema:'mythwrought.production-qualification-receipt.v1',kind:'site',subject,scope:r.scope,
 evidence:Object.fromEntries(Object.entries({bearing:r.pair,road:r.pair,gameplay:r.report,settingsSave:r.report,offlineRecovery:r.cold})
  .map(([check,artifactSha256])=>[check,{assertion:check,artifactSha256}]))
}));
const sites=await Promise.all(siteBytes.map(open)),expectedScopes=rows.map(r=>r.scope);
const assessment=assessOriginalProductionIntake({entry,prefab,sites,expectedScopes});
assert.equal(assessment.state,'ready-for-owner-write',JSON.stringify(assessment));
const write=(file,bytes)=>writeFile(join(out,file),bytes,{flag:'wx'});
await write('entry.unsigned.json',json(entry));await write('prefab.unsigned.json',prefabBytes);
for(const [i,bytes] of siteBytes.entries())await write('site'+(i+1)+'.unsigned.json',bytes);
const result={schema:'mythwrought.ordinary-theater-unsigned-owner-packet.v1',state:'ready-for-independent-owner-review',ticketSha256,
 frozenBuild:ticket.build,entrySha256:sha(json(entry)),prefabArtifactSha256:artifactSha256,prefabReceiptSha256:sha(prefabBytes),
 siteReceiptSha256:siteBytes.map(sha),expectedScopes,siteEvidence:rows.map(({audience,...r})=>r),
 ownerReviewReadyAt:new Date().toISOString(),authority:false,writerInvoked:false};
 await openTheaterUnsignedOwnerPacket(out,result,ticketSha256);
await write('review.json',json(result));
return result;
}
