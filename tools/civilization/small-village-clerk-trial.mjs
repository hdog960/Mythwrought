import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {settlementLandmarkId,settlementClassForSite} from '../../src/civilization/settlement-identity.mjs';
import {villageCivicHallSources} from '../../src/civilization/original-civic-hall.mjs';
import {villagePlacementStageScope,openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),hash=x=>sha(JSON.stringify(x));
export function verifySmallVillageClerkTrial({pairBytes,reportBytes,journalBytes,routeEvidence,manifestSha256,visuals,coldAudit}){
 const pair=JSON.parse(pairBytes),r=JSON.parse(reportBytes),journal=JSON.parse(journalBytes),scope=villagePlacementStageScope(pair.placement);
 assert.equal(settlementClassForSite(scope.site),'village');assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
 const P=openVillagePlacementStage(pair.placement,scope).stage,R=openVillagePlacementStage(pair.paving,scope).stage,plot=P.plots[0],source=villageCivicHallSources.find(s=>s.canonicalId===plot.canonicalId&&s.sourceVersion===plot.sourceVersion);assert(source&&plot.turns===0);
 assert.deepEqual(P.plots,R.plots);assert.deepEqual([r.scope,r.plot,r.source,r.pairSha256,r.expected,r.manifestPin,r.candidateOnly,r.admitted,r.verified,r.errors],
 [scope,plot,source,sha(pairBytes),[sha(pair.placement),sha(pair.paving)],manifestSha256,true,false,true,[]]);
 const {route,records,council,fixtures}=routeEvidence.result.route;assert.equal(routeEvidence.result.road,true);
 assert.deepEqual([routeEvidence.scope,routeEvidence.plot,routeEvidence.pairSha256],[scope,plot,r.pairSha256]);assert.deepEqual([r.route,r.records,r.councilVisit.visit.point,r.forward,r.reverse,r.started,r.council],[route,records,council,route.length,route.length,1,2]);
 const receipt={placementSha256:r.expected[0],pavedStageSha256:r.expected[1],plots:[plot]},banks=Object.fromEntries(Object.entries(R.staged).map(([k,v])=>[k,hash(v)]));
 const retained={receipt,banks,roads:R.road.map(()=>71),fixtures};
 assert.deepEqual([r.before,r.saved,r.cold],[retained,retained,retained]);assert.equal(r.settingsSave,'World edits verified and saved');assert.equal(r.originClosed,'ECONNREFUSED');
 const recordsId=settlementLandmarkId(scope.site,'municipal-records'),councilId=settlementLandmarkId(scope.site,'council-hall');
 function visit(v,intent,point,target,id){
  assert.deepEqual([v.clerk.id,v.clerk.registrationRevision,v.clerk.placementRevision,v.clerk.intent,v.clerk.actor.grounded,v.visit.id,v.visit.point],
   [scope.site+':civic-hall:clerk',1,1,intent,true,id,point]);
  assert(Math.hypot(...v.clerk.actor.position.map((n,i)=>n-target[i]))<=.18);
  assert(v.pose.seed===scope.seed&&v.pose.onGround&&!v.pose.creative&&Math.floor(v.pose.x)===point[0]&&Math.floor(v.pose.z)===point[2]&&Math.abs(v.pose.feet-point[1])<=.025);
 }
 for(const p of [r.recordsVisit,r.returnVisit,r.coldClerk])visit(p,'staff-municipal-records',records,route[0],recordsId);
 visit(r.councilVisit,'attend-council',council,route.at(-1),councilId);assert.equal(r.coldClerk.clerk.restored,true);
 assert.equal(sha(journalBytes),r.journalSha256);assert.equal(r.coldJournalSha256,r.journalSha256);
 assert.deepEqual(JSON.parse(journal.scope),['world:'+scope.seed,scope.generator,'civ-study:'+recordsId]);
 assert.deepEqual(journal.receipts,r.journalReceipts);
 assert.deepEqual(journal.receipts.map(x=>x.request.source),['adventure:quest:accept','adventure:civic:register','adventure:quest:complete']);
 const state=JSON.parse(journal.state);assert.equal(state.run.status,'completed');assert.equal(state.placement,r.expected[0]);
 for(const [v,id,point] of [[state.classroom,recordsId,records],[state.observation,councilId,council],[state.review,recordsId,records]])assert.deepEqual([v.id,v.point],[id,point]);
 for(const [name,pin] of [['front',r.front],['council',r.councilImage],['journal',r.journalImage]])assert.equal(sha(visuals[name]),pin);
 if(coldAudit.relocation){
  const {originalProfile,archiveProfile,originalProfileAbsent,archiveObservedSessions}=coldAudit.relocation;
  assert(originalProfileAbsent===true&&typeof originalProfile==='string'&&typeof archiveProfile==='string'&&originalProfile!==archiveProfile);
  const withoutBirth=({createdMs,...rest})=>rest;
  assert.deepEqual(archiveObservedSessions.map(withoutBirth),coldAudit.sessions.map(withoutBirth));
 }
 checkColdCustody(r.browserCustody,coldAudit);return {scope,plot,source,reportSha256:sha(reportBytes),journalSha256:sha(journalBytes),pairSha256:r.pairSha256,manifestSha256,verified:true,admitted:false};
}
