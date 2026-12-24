import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {ordinaryCivicHallSource} from '../../src/civilization/original-civic-hall.mjs';
import {originalInstitutionPlacement} from '../../src/civilization/original-institution.mjs';
import {housePositions,resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {verifySmallVillageClerkTrial} from './small-village-clerk-trial.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),pin=/^[a-f0-9]{64}$/;
/** Read real site and receipt pins, never grant an owner from a category or candidate row. */
export async function verifyReviewedVillageCivicClerk({entry,prefab,sites,artifacts,readArtifact}){
 const classification=entry.classes?.[0];assert(['village','town'].includes(classification));const source=ordinaryCivicHallSource({...entry,turns:0},classification);
 assert(source);assert.deepEqual([entry.biome,entry.role,entry.classes],[source.biome,'municipal-clerk',[classification]]);assert.equal(sha(JSON.stringify(entry.placement)),source.placementSha256);
 assert.equal(prefab.subject.role,'municipal-clerk');assert.equal(prefab.evidence.authoredRole.artifactSha256,source.sourceVersion);
 assert.equal(sites.length,2);assert.equal(new Set(sites.map(s=>s.scope.seed)).size,2);assert.equal(artifacts?.length,2);
 const read=async k=>{assert.match(k??'',pin);const b=await readArtifact(k);assert(b&&sha(b)===k,'wrong actual artifact '+k);return Buffer.from(b);},open=async k=>JSON.parse(await read(k));
 const original=await open(source.sourceVersion),{overlay,materials}=originalInstitutionPlacement(original,source.sourceVersion);
 const first=original.spaces.find(s=>s.kind==='administration')?.access,destination=original.spaces.find(s=>s.kind==='meeting')?.access,nav=new Set(original.navigation.map(n=>n.at.join(',')));
 assert(first&&destination);
 const result=[];
 for(const site of sites){
  const {scope:s,evidence:e}=site,a=artifacts.find(x=>x.site===s.site);assert(a);
  assert.deepEqual([s.classification,s.biome,s.turns,s.placementAuthority,s.servicePath],[classification,source.biome,0,'ordinary','ordinary']);
  const native=await open(e.bearing.artifactSha256);assert.equal(e.road.artifactSha256,e.bearing.artifactSha256);
  const proved=native.results.find(x=>x.canonicalId===source.canonicalId);assert.equal(proved.sourceVersion,source.sourceVersion);assert.equal(native.site.id,s.site);assert.equal(native.seed,s.seed);assert.equal(native.generator,s.generator);assert.equal(native.productionQualified,false);assert.equal(native.saveUnchanged,true);
  assert.deepEqual([proved.accepted.origin,proved.accepted.turns,proved.accepted.stageSha256,proved.accepted.pavedStageSha256],[s.origin,s.turns,s.placementSha256,s.pavingSha256]);
  const routes=await open(a.routeEvidenceSha256);assert(routes.passed&&routes.rows.length===2);assert.deepEqual(routes.spec,source);
  const routeEvidence=routes.rows.find(r=>r.scope.site===s.site);assert(routeEvidence);
  const q=routeEvidence.result.route;assert.deepEqual([q.first,q.destination,q.local[0],q.local.at(-1)],[first,destination,first,destination]);
  assert(q.local.every(p=>nav.has(p.join(','))));
  const {at,playerAt}=housePositions(overlay,{...routeEvidence.plot,entrances:[{facing:'north'}]});
  assert.deepEqual(q.route,q.local.map(([x,y,z])=>playerAt([x+.5,y,z+.5])));
  const byMaterial=new Map(materials.map(({ref,numericId})=>[ref,numericId]));
  assert.deepEqual(q.fixtures,overlay.staticPlacements.filter(c=>byMaterial.has(c.asset)).map(c=>({at:at(c.at),numericId:byMaterial.get(c.asset),orientation:resolveHearthCell(c).orientation})));
  const reportBytes=await read(e.gameplay.artifactSha256),report=JSON.parse(reportBytes);assert.deepEqual([e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],[e.gameplay.artifactSha256,e.gameplay.artifactSha256]);
  const visuals=Object.fromEntries(await Promise.all([['front',report.front],['council',report.councilImage],['journal',report.journalImage]].map(async ([n,k])=>[n,await read(k)])));
  const verified=verifySmallVillageClerkTrial({pairBytes:await read(a.pairSha256),reportBytes,journalBytes:await read(report.journalSha256),routeEvidence,manifestSha256:s.runtimeDependenciesSha256,visuals,coldAudit:await open(a.coldAuditSha256)});
  assert.deepEqual([verified.scope.site,verified.scope.seed,verified.scope.generator,verified.plot.origin],[s.site,s.seed,s.generator,s.origin]);
  assert.deepEqual(report.expected,[s.placementSha256,s.pavingSha256]);result.push(verified.reportSha256,verified.journalSha256);
 }
 assert.equal(new Set(result).size,4);return result;
}
