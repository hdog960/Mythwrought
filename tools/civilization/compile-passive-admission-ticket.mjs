import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {requireNewAlphaBuilding} from '../../src/civilization/alpha-building-scope.mjs';
import {isSettlementSizeEligible} from '../../src/civilization/settlement-catalog-offer.mjs';
import {gunzipSync} from 'node:zlib';
import {openPinnedBuilderSources,readPinnedBlueprint,readPinnedHearthDoors} from './pinned-builder-sources.mjs';
import {assessIntrinsicReuse,builderIdentity} from './prefab-intrinsic-reuse.mjs';
import {passiveEvidenceProfile,preflightPassiveStops,verifyLighthouseTicketIntrinsic} from './passive-evidence-profile.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hash=value=>sha(JSON.stringify(value));
const hex=/^[a-f0-9]{64}$/;
const root=fileURLToPath(new URL('../../',import.meta.url));
const role=Object.freeze({kind:'passive-public-access',priceCoins:null,worker:false});
export async function exactCurrentBuild(){
 const git=(...args)=>execFileSync('git',args,{cwd:root,timeout:3000,maxBuffer:16*1024**2});
 const commit=git('rev-parse','HEAD').toString().trim(),area='assets/civilization/ordinary-desert-production/';
 const seal=sha(git('show',commit+':nonblock-stage-assets.json'));
 const pinFile=git('show',commit+':'+area+'catalog-pins.mjs');
 const approvals=/"expectedApprovalSha256": "([a-f0-9]{64})"/.exec(pinFile.toString())?.[1];
 assert(hex.test(approvals)&&sha(await readFile(resolve(root,'nonblock-stage-assets.json')))===seal);
 assert.deepEqual(await readFile(resolve(root,area+'catalog-pins.mjs')),pinFile);
 assert.equal(sha(gunzipSync(await readFile(resolve(root,area+'production-approvals.json.gz')))),approvals);
 return {commit,seal,approvals};
}


/** The two existing stock descriptor captures are custody for prospective attempts,
 * not placement assertions. No terrain, browser, owner access, or publishing. */
export async function compilePassiveAdmissionTicket({builder,intrinsic,intrinsicSha256,requests,stops=[]}){
 assert(Array.isArray(requests)&&requests.length===2&&hex.test(intrinsicSha256));
 const [a,b]=requests.map(({bytes,sha256})=>{
  assert(hex.test(sha256)&&sha(bytes)===sha256,'Changed prospective site request bytes');
  return {request:JSON.parse(bytes),requestSha256:sha256};
 });
 const first=a.request;
 const {canonicalId,sourceVersion,placementContractSha256}=first.source;
 requireNewAlphaBuilding({canonicalId,sourceVersion});
 assert(first.source.turns===0&&hex.test(sourceVersion)&&hex.test(placementContractSha256),'Only the scoped turn-zero passive receiver is supported');
 assert.equal(first.producer,'frozen-builder');
 const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(canonicalId);
 assert.equal(original?.version,sourceVersion,'Foreign frozen original');
 assert(isSettlementSizeEligible('village',frozen.inherited.get(canonicalId)?.size),'Frozen size does not qualify for a Village ticket');
 const {blueprint}=await readPinnedBlueprint(frozen.inherited,original);
 assert.equal(hash(blueprint),sourceVersion);
 const build=await exactCurrentBuild();
 const measured=await assessIntrinsicReuse({root,builder:await builderIdentity(builder),approvedBuilderHead:frozen.builderHead,
  reportBytes:intrinsic,reportSha256:intrinsicSha256,request:{canonicalId,sourceVersion,placementContractSha256,turns:0,mode:'--selected-hearth-services'}});
 assert.equal(measured.decision,'reuse',JSON.stringify(measured.reasons));
 const profile=passiveEvidenceProfile(blueprint,first.producer);
 const obligations=preflightPassiveStops(blueprint,profile,stops);
 if(profile.lighthouse){
  const paired=await readPinnedHearthDoors(original,blueprint,name=>import(pathToFileURL(resolve(builder,name))));
  verifyLighthouseTicketIntrinsic(blueprint,obligations,measured.row,paired);
 }
 const biome=blueprint.biome,classification='village';
 const siteSlots=[a,b].map(({request,requestSha256})=>{
  const {site,seed,before,beforeSha256,siteSha256}=request;
  assert.deepEqual([request.source,request.producer],[first.source,first.producer]);
  assert(site?.classification===classification&&site.biome===biome&&Number.isSafeInteger(seed)&&
    site.id.startsWith('civ:surface-v1:'+seed+':'),'Wrong candidate site scope');
  assert.equal(hash(site),siteSha256);assert.equal(hash(before),beforeSha256);
  assert.deepEqual(Object.keys(before).sort(),['base','manual14','pack2','pack3','pack5','profile']);
  assert.deepEqual(JSON.parse(before.base[0]),{schema:1,seed,edits:[]});
  assert(['manual14','pack2','pack3','pack5'].every(key=>before[key]?.length&&before[key].every(value=>value===null)),'Not pristine owner banks');
  const world=JSON.parse(JSON.parse(before.profile[0]).raw);
  assert.deepEqual([world.seed,world.generator],[seed,'mythwrought-world-ascension-v120']);
  return {site:site.id,seed,generator:world.generator,beforeSha256,siteSha256,requestSha256};
 });
 assert(siteSlots[0].seed!==siteSlots[1].seed,'Independent settlement seeds required');
 return {schema:'mythwrought.admission-ticket.v1',subject:{canonicalId,sourceVersion,placementContractSha256,classification,biome,turns:0,role},
  build,obligations,siteSlots};
}

/** Opt-in normal native dispatch validates the frozen ticket before starting its worker. */
export async function checkPassiveTicketDispatch({ticketFile,ticketSha256,slot,requestFile,requestSha256}){
 const bytes=await readFile(ticketFile);
 assert(hex.test(ticketSha256)&&sha(bytes)===ticketSha256,'Changed Admission Ticket bytes');
 const ticket=JSON.parse(bytes);
 assert(ticket.schema==='mythwrought.admission-ticket.v1'&&Array.isArray(ticket.siteSlots)&&ticket.siteSlots.length===2&&
    ticket.siteSlots[0].seed!==ticket.siteSlots[1].seed&&[0,1].includes(slot),'Invalid independent Admission Ticket slots');
 assert.deepEqual(ticket.subject.role,role);
 requireNewAlphaBuilding(ticket.subject);
 const build=await exactCurrentBuild();
 assert.deepEqual(ticket.build,build,'Admission Ticket is frozen to a different runtime');
 const raw=await readFile(requestFile),selected=ticket.siteSlots[slot];
 assert.equal(sha(raw),requestSha256);
 assert.equal(requestSha256,selected.requestSha256,'Request is not bound to this Admission Ticket slot');
 const request=JSON.parse(raw),{subject}=ticket;
 assert.deepEqual([request.site.id,request.site.classification,request.site.biome,request.seed,request.beforeSha256,request.siteSha256],
 [selected.site,subject.classification,subject.biome,selected.seed,selected.beforeSha256,selected.siteSha256]);
 assert.deepEqual(request.source,{canonicalId:subject.canonicalId,sourceVersion:subject.sourceVersion,
    placementContractSha256:subject.placementContractSha256,turns:subject.turns});
 return {ticketSha256,slot,requestSha256};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [builder,report,reportSha,first,firstSha,second,secondSha,stops,output,...extra]=process.argv.slice(2);
 assert(output&&!extra.length,'BUILDER NATIVE_REPORT REPORT_SHA REQUEST_1 REQUEST_1_SHA REQUEST_2 REQUEST_2_SHA INTERIOR_STOPS_JSON NEW_TICKET');
 const ticket=await compilePassiveAdmissionTicket({builder,intrinsic:await readFile(report),intrinsicSha256:reportSha,
  requests:[{bytes:await readFile(first),sha256:firstSha},{bytes:await readFile(second),sha256:secondSha}],stops:JSON.parse(stops)});
 const bytes=Buffer.from(JSON.stringify(ticket)+'\n');
 await writeFile(output,bytes,{flag:'wx'});
 console.log(JSON.stringify({ticketSha256:sha(bytes),admissionsGranted:0}));
}
