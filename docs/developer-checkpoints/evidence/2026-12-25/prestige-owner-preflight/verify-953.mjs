// From the patched checkout, supply the unchanged export and its generated pair archive.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {createPrestigeOwnerIndex,digest,nativeOwnerGeometry,readPinnedOwnerFile}=await import(
  pathToFileURL(resolve('tools/civilization/prestige-owner-claims.mjs')));
const here=p=>new URL(p,import.meta.url), get=p=>JSON.parse(read(here(p)));
const sealed=get('moonmoss/review953.json'), {queueRevision,snapshotSha256,archiveSha256}=sealed;
const ownerSnapshot=readPinnedOwnerFile(process.argv[2],snapshotSha256);
const archive=readPinnedOwnerFile(process.argv[3],archiveSha256);
assert.equal(archive.snapshotSha256,snapshotSha256);
assert.equal(archive.commit,ownerSnapshot.registry.commit);
assert.equal(archive.queueRevision,queueRevision);
const idx=createPrestigeOwnerIndex({ownerSnapshot,queueRevision,ownerPairs:archive.rows,snapshotSha256,archiveSha256});
const {sources,comparisons}=get('collision-fixtures/geometry.json');
const checks=[];
for(const {candidate,reference,aboveFloorSharedCells} of comparisons){
  const a=sources[candidate], b=sources[reference];
  const pair=readPinnedOwnerFile(a.pairFile,a.pairSha256);
  const g=nativeOwnerGeometry(pair,{...a,orientations:[a.turns]},a.roadCourse??undefined);
  const r=idx.forSeed(g.seed).review(g);
  const hits=r.conflicts.filter(c=>c.owner===b.canonicalId&&c.version===b.sourceVersion&&String(c.origin)===String(b.origin));
  assert.equal(hits.length>0,aboveFloorSharedCells>0);
  const match=archive.rows.find(row=>row.owner===b.canonicalId&&row.placementSha256===b.placementSha256&&row.pavingSha256===b.pavingSha256);
  assert(match);
  checks.push({candidate,reference,site:g.site,owner:b.canonicalId,origin:b.origin,turns:b.turns,
    reasons:hits.map(h=>h.reason),aboveFloorSharedCells,placement:match.placementSha256,paving:match.pavingSha256});
}
const handoff=get('moonmoss/moonmoss-handoff.json');
for(const [path,sha] of Object.entries(handoff.sha256))assert.equal(digest(read(here('moonmoss/'+path))),sha,path);
const pair=readPinnedOwnerFile(here('moonmoss/lot05/result/plan/pair.json'),sealed.pairSha256);
const contract=readPinnedOwnerFile(here('moonmoss/contract.json'),sealed.contractSha256);
const g=nativeOwnerGeometry(pair,contract);
assert.deepEqual(g,sealed.candidate);
const result=idx.forSeed(g.seed).review(g);
assert.deepEqual({...result,candidate:g,pairSha256:sealed.pairSha256,contractSha256:sealed.contractSha256},sealed);
assert.equal(result.state,'pending-root-reservation');
assert.equal(g.owner,handoff.native.source);
assert.equal(g.version,handoff.native.version);
assert.notEqual(g.seed,Number(handoff.firstSite.split(':')[2]));
assert.equal(g.placementSha256,handoff.native.placement);
assert.equal(g.pavingSha256,handoff.native.paving);
assert(handoff.lotWallAndScoutMs<90000);
console.log(JSON.stringify({queueRevision,snapshotSha256,archiveSha256,stats:archive.stats,checks,moonmoss:result},null,2));
