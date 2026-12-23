import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareResidentialReceiving,compareResidentialPair} from './residential-receiving-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x));
// The already-opened residential prefab receipt authenticates exact original geometry and native rooms.
// Rebind the room count to each independent placed house rather than accepting a caller-supplied number.
export async function reviewedResidentialCapacity({entry,prefab,sites,readArtifact}){
 assert(entry.role==='residence'&&sites.length===2&&new Set(sites.map(s=>s.scope.site)).size===2&&new Set(sites.map(s=>s.scope.seed)).size===2&&typeof readArtifact==='function','residential capacity requires two exact site proofs');
 const open=async pin=>{assert.match(pin,/^[a-f0-9]{64}$/);const bytes=Buffer.from(await readArtifact(pin));assert.equal(sha(bytes),pin);return JSON.parse(bytes)};
 const authored=await open(prefab.evidence.structure.artifactSha256),native=await open(authored.archivedPhysicalSha256),blueprint=await open(entry.sourceVersion);
 assert.deepEqual(authored.subject,prefab.subject);assert.equal(native.scopeMode,'--selected-houses');assert(native.results.length===1&&native.passed===1);
 const row=native.results[0];assert.equal(row.canonicalId,entry.canonicalId);assert.equal(row.sourceVersion,entry.sourceVersion);assert.deepEqual(row.placement,{...entry.placement,orientations:[0]});
 const tested=[...new Set([0,...sites.map(s=>s.scope.turns)])].sort();assert.deepEqual(entry.placement.orientations,tested);
 const receiving=await prepareResidentialReceiving({blueprint,result:row,fixtureSha256:hash(row.fixtureOverrides),contractSha256:hash(row.placement),orientations:tested});
 assert(receiving.capacity>0&&receiving.capacity<=64);
 for(const site of sites){const pair=await open(site.evidence.bearing.artifactSha256),plan=JSON.parse(pair.planBytes);assert.equal(hash(plan.original),hash({canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion}));assert.equal(sha(pair.planBytes),site.scope.prestigePlanSha256);
  const fitted=compareResidentialPair(receiving,pair,{scope:pair.scope,plot:{...plan.original,...plan.pose},beforeSha256:site.scope.baselineSha256});
  const report=await open(site.evidence.gameplay.artifactSha256);assert(report.ok&&report.settingsSave==='World edits verified and saved'&&report.originClosed==='ECONNREFUSED');assert.equal(report.pairPin,site.evidence.bearing.artifactSha256);assert.deepEqual(report.plot,{...plan.original,...plan.pose});assert(fitted.rooms.some(r=>JSON.stringify(r.bed)===JSON.stringify(report.bed?.anchor)&&r.bedVariant===report.bed.variant));
  const routeProofs=await Promise.all((authored.groundedRoleWitness??[]).slice(2).map(open));const proof=routeProofs.find(rows=>Array.isArray(rows)&&rows.length===fitted.rooms.length&&fitted.rooms.every(room=>rows.some(r=>r.room===room.room&&JSON.stringify(r.bed)===JSON.stringify(room.bed))));assert(proof,'missing exact site resident route witness');
  for(const room of fitted.rooms){const r=proof.find(r=>r.room===room.room);assert(r.variant===room.bedVariant&&r.forward.ok&&r.reverse.ok&&r.forward.grounded&&r.reverse.grounded&&r.forward.reached===room.route.length&&r.reverse.reached===room.route.length,'resident route not proven');for(const [actual,expected] of [[r.forward.position,room.route.at(-1)],[r.reverse.position,room.route[0]]])assert(Math.hypot(...actual.map((v,i)=>v-expected[i]))<.25,'resident endpoint mismatch');}
 }
 return receiving.capacity;
}

