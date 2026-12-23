import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {originalRegionalStableShelters} from '../../src/civilization/original-stable-shelters.mjs';
import {PACK3_RUNTIME_CHUNK_VERTEX_LIMIT} from '../../src/builder-assets/pack3-runtime.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v));
export const hoarcurveId='r1:stable:snow:small:002';
const version='6e3ad71bfdbce5e24871a64866328bdfac0b7deb1f734e1a6b3d14e2baed645f',contract='1f7cd4610aa199fbe2ef75d64146c05d20ba11a9190f530aa0d7f72f785af886',nativePin='0a3c29fc8bc5e60e4902da9dd092094ed731958f7a14dcc7de14c47a87366184';
const source={path:'src/building-pool/roadmap-1b/m2s-regional-stables.mjs',blob:'47c8f4d22a6fff29001c326e7af56937dfb2dbbf'};
const pairs=new Map([
 ['civ:surface-v1:180:1:-6',['d2392a55635fdee5e7dc396b80309231d883463282e6f489bf0486f45108f2f9','e88f9a92b0df46e2063beee521e65f4d8c45e9b1c29e9fe8bfc21a676758d3e6']],
 ['civ:surface-v1:1775983142:5:-6',['c4ee12706856935060bf241c5d7a5ee4d8140f2fe6acf35115e6812643f4fa5c','fa1f74c7debdd29f09fc14358ae50352bedfa65a9be51880789696b212cd7a13']]]);
export async function verifyReviewedHoarcurve({entry,prefab,sites,readArtifact}){
 assert.deepEqual([entry.canonicalId,entry.sourceVersion,entry.biome,entry.role,entry.classes,hash(entry.placement),entry.source],[hoarcurveId,version,'snow','owned animal shelter',['village'],contract,source]);
 assert.deepEqual([prefab.subject.role,prefab.evidence.authoredRole.artifactSha256],[entry.role,version]);
 assert.deepEqual(sites.map(s=>s.scope.site).sort(),[...pairs.keys()].sort());
 const read=async pin=>{const b=Buffer.from(await readArtifact(pin));assert.equal(sha(b),pin);return b};
 const proof=JSON.parse(await read(nativePin)),native=proof.results.find(r=>r.canonicalId===hoarcurveId),policy=originalRegionalStableShelters.find(r=>r.canonicalId===hoarcurveId);
 assert.equal(sha(JSON.stringify(native.placement)),contract);assert.deepEqual([native.state,native.sourceVersion,native.turns,native.producer,native.shelter.animal,native.shelter.liveCoverage,native.fixtureOverrides],['native-compatible',version,0,source,'cow',true,[]]);
 assert(native.nativeAccess.walkableCellsChecked>0&&native.roofAlignment.peak<=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
 assert.deepEqual(native.shelter.pens.map(p=>p.room),policy.penNames);assert.equal(native.shelter.pens.flatMap(p=>p.certified).length,policy.columns.length);
 assert.deepEqual(proof.routeChecks.map(r=>r.species),['cow','horse']);assert(proof.routeChecks.every(r=>r.routes.length===4));
 const pins=[nativePin];
 for(const {scope,evidence} of sites){
  const [pairPin,nativeSitePin]=pairs.get(scope.site),pair=JSON.parse(gunzipSync(await read(pairPin))),s=villagePlacementStageScope(pair.placement);
  const {stage:P}=openVillagePlacementStage(pair.placement,s),{stage:R}=openVillagePlacementStage(pair.paving,s);
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,s)&&P.plots.length===1&&R.road.length);
  const plot=P.plots[0];assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.turns],[hoarcurveId,version,0]);
  const physical=JSON.parse(await read(nativeSitePin)),row=physical.results.find(r=>r.canonicalId===hoarcurveId);
  assert.deepEqual([physical.seed,physical.generator,physical.site.id,physical.site.biome,physical.site.classification,physical.saveUnchanged,row.state,row.sourceVersion,row.accepted.origin,row.accepted.turns,row.accepted.stageSha256,row.accepted.pavedStageSha256,row.accepted.interiors],[s.seed,s.generator,s.site,'snow','village',true,'native-placement',version,plot.origin,0,sha(pair.placement),sha(pair.paving),{shelter:'cow',exactColdShelter:true}]);
  assert(row.accepted.foundations>0&&row.accepted.mountedEntrances.length===1);
  assert.deepEqual([scope.seed,scope.generator,scope.classification,scope.biome,scope.origin,scope.turns,scope.placementAuthority,scope.servicePath,scope.baselineSha256,scope.placementSha256,scope.pavingSha256,evidence.bearing.artifactSha256,evidence.road.artifactSha256],[s.seed,s.generator,'village','snow',plot.origin,0,'ordinary','ordinary',hash(P.before),sha(pair.placement),sha(pair.paving),pairPin,pairPin]);
  const reportPin=evidence.gameplay.artifactSha256;assert.equal(evidence.settingsSave.artifactSha256,reportPin);assert.equal(evidence.offlineRecovery.artifactSha256,reportPin);
  const a=JSON.parse(await read(reportPin));assert.deepEqual([a.scope,a.plot,a.pairSha256,a.manifestSha256,a.expected,a.schema,a.animalOrigin,a.installed,a.errors,a.settingsSave,a.originClosed],[s,plot,pairPin,scope.runtimeDependenciesSha256,[sha(pair.placement),sha(pair.paving)],'mythwrought.installed-regional-stable-controlled-receipt.v1','stock-controlled-acceptance-fixture-not-natural',true,[],'World edits verified and saved','ECONNREFUSED']);
  const label='Cow sheltered at '+policy.label;assert(a.warmStatus.includes(label)&&a.coldStatus.includes(label));assert(a.animalInPen.insideAuthoredPen&&a.coldAnimal.insideAuthoredPen&&a.warmRoster.stayingTames.includes(a.animal.id)&&a.warmRoster.tamed.some(([id,owner])=>id===a.animal.id&&owner==='player'));
  assert.deepEqual(a.cold,a.saved);assert(a.cold.verified&&a.cold.faults.length===0);assert.deepEqual(a.browserCustody.launches.map(l=>l.label),['warm','cold']);assert(a.browserCustody.launches[1].responses.some(r=>r.serviceWorker===true));
  pins.push(pairPin,nativeSitePin,reportPin);
 }
 return pins;
}
