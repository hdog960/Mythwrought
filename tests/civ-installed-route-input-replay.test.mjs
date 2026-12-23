import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import test from 'node:test';import assert from'node:assert/strict';import {readFileSync}from'node:fs';import{createHash}from'node:crypto';
import{verifyInstalledRouteInputs}from'./helpers/installed-route-input-preflight.mjs';
const forestEvidence=process.env.MW_FOREST_CIVIC_PREFLIGHT_EVIDENCE,hearthReport=process.env.MW_HEARTH_PREFLIGHT_REPORT,hearthSpec=process.env.MW_HEARTH_PREFLIGHT_SPEC;
const realEnabled=[forestEvidence,hearthReport,hearthSpec].every(Boolean);
const privateHearthCandidates=realEnabled?(await import(pathToFileURL(hearthSpec))).privateHearthCandidates:[];
const archived=realEnabled?{}:{skip:'Set MW_FOREST_CIVIC_PREFLIGHT_EVIDENCE, MW_HEARTH_PREFLIGHT_REPORT and MW_HEARTH_PREFLIGHT_SPEC to the exact #334 archived files'};
const read=f=>readFileSync(f),open=f=>JSON.parse(read(f)),sha=x=>createHash('sha256').update(x).digest('hex');
function forest(slot){
 const dir=join(forestEvidence,slot===2?'second':'')+'/',d=open(dir+'inputs.json'),w=open(dir+'installed-route-witness-334.json'),n=open(dir+'forest-civic-native'),a=n.results.find(x=>x.canonicalId===d.id&&x.sourceVersion===d.version).accepted;
 const pairBytes=read(dir+'forest-civic-native.'+d.id.replaceAll(':','-')+'.institution.json'),fs=w.result.route.fixtures;
 assert.deepEqual(fs.map(x=>[x.at,x.numericId]),a.interiors.fixtures.map(x=>[x.at,x.id]));
 return {pairBytes,expectedPairSha256:slot===1?'a3b0927e984a5ca5ffc264b9d335b62b4d0d474e9097cdbeaf309b56a421d73d':'15e2ed9b326aed7dd02ec1f4bcc9b490cd405fa3c1fc47dc3f4b70e2d9e9e372',expectedStages:[a.stageSha256,a.pavedStageSha256],scope:w.scope,plot:w.plot,expectedRole:'municipal-clerk',source:{canonicalId:d.id,sourceVersion:d.version,role:'municipal-clerk',fixtureSignature:fs},route:w.result.route.route,fixtures:fs,routeSurface:'interior-non-paved'};
}
function hearth(){
 const h=privateHearthCandidates[0],f=hearthReport,n=open(f),pairBytes=read(f+'.pair.json');
 assert.equal(sha(read(f)),h.reportHash);assert.deepEqual([n.scope,n.source.canonicalId,n.source.successorSha256],[h.scope,h.plot.canonicalId,h.plot.sourceVersion]);
 const [x,y,z]=h.course.at(-2);
 return {pairBytes,expectedPairSha256:h.pairHash,expectedStages:[h.placementSha256,h.pavedStageSha256],scope:h.scope,plot:h.plot,expectedRole:'self-service-hearth',source:{canonicalId:n.source.canonicalId,sourceVersion:n.source.successorSha256,role:'self-service-hearth',fixtureSignature:[]},route:h.course.map(([x,y,z])=>[x+.5,y,z+.5]),fixtures:[],paverClaims:[{nominal:[x+.5,y,z+.5],mounted:[x+.5,6.93,z+.5]}]};
}
test('both actual Forest pairs bind exact roles and 3 fixtures without opening browser',archived,()=>{for(const slot of [1,2]){const q=verifyInstalledRouteInputs(forest(slot));assert.equal(q.routePoints,14);assert.equal(q.fixtureCount,3);assert(q.paverCenters.every(p=>String(p[1]).endsWith('.93')));}});
test('actual Hearth paver confirms swept-body 6.93; integer or unsupported claim refused',archived,()=>{const d=hearth();assert(verifyInstalledRouteInputs(d).paverCenters.length);const c=d.paverClaims[0];assert.throws(()=>verifyInstalledRouteInputs({...d,paverClaims:[{...c,mounted:[c.mounted[0],7,c.mounted[2]]}]}),/feet disagree/);assert.throws(()=>verifyInstalledRouteInputs({...d,paverClaims:[{...c,nominal:[1,10,1]}]}),/outside the signed road/);});
test('foreign pair, wrong role, nonfinite, duplicate, misassembled fixture refused',archived,()=>{const a=forest(1),b=forest(2);assert.throws(()=>verifyInstalledRouteInputs({...a,pairBytes:b.pairBytes}),/Foreign route/);assert.throws(()=>verifyInstalledRouteInputs({...a,expectedRole:'teacher'}),/Foreign role/);assert.throws(()=>verifyInstalledRouteInputs({...a,route:[[NaN,0,0],...a.route]}),/Bad installed waypoint/);assert.throws(()=>verifyInstalledRouteInputs({...a,route:[a.route[0],...a.route]}),/Duplicate consecutive/);assert.throws(()=>verifyInstalledRouteInputs({...a,fixtures:a.fixtures.slice(1)}),/Wrong exact fixtures/);const p=verifyInstalledRouteInputs(a).paverCenters[0];assert.throws(()=>verifyInstalledRouteInputs({...a,route:[p,...a.route]}),/Interior route point lands on signed paver/);});
