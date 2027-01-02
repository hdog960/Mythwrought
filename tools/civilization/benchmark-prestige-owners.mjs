// Offline comparison only. Use a trusted, unmodified previous checkout.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createPrestigeOwnerIndex,readPinnedOwnerBytes,readPinnedOwnerFile} from './prestige-owner-claims.mjs';

const [baseline,revision,snapshot,snapshotSha256,archive,archiveSha256]=process.argv.slice(2);
assert(baseline&&/^\d+$/.test(revision)&&snapshot&&snapshotSha256&&archive&&archiveSha256,
  'Expected PREVIOUS_CHECKOUT REVISION CLAIMS CLAIMS_SHA256 PAIRS PAIRS_SHA256');
const queueRevision=Number(revision),ownerSnapshot=readPinnedOwnerFile(snapshot,snapshotSha256);
const pairs=readPinnedOwnerFile(archive,archiveSha256);
assert.equal(pairs.schema,'mythwrought.owner-pairs.v1');
assert.deepEqual([pairs.queueRevision,pairs.snapshotSha256,pairs.commit],
  [queueRevision,snapshotSha256,ownerSnapshot.registry.commit]);
const args={ownerSnapshot,ownerPairs:pairs.rows,queueRevision,snapshotSha256,archiveSha256};
const {createPrestigeOwnerIndex:old}=await import(pathToFileURL(
  resolve(baseline,'tools/civilization/prestige-owner-claims.mjs')));
assert.notEqual(old,createPrestigeOwnerIndex,'Choose the unmodified baseline checkout');
const counts=new Map();
for(const r of pairs.rows)counts.set(r.seed,(counts.get(r.seed)??0)+1);
assert(counts.size>0,'Owner archive is empty');
const [seed,count]=[...counts].sort((a,b)=>b[1]-a[1])[0];
const selected=pairs.rows.filter(r=>r.seed===seed);
const windows=25000,candidates=200,measurements=[];
let reference;
for(const build of [old,createPrestigeOwnerIndex,createPrestigeOwnerIndex,old,old,createPrestigeOwnerIndex]){
  const start=performance.now(),index=build(args),opened=performance.now(),
    mask=index.forSeed(seed),compiled=performance.now();
  const boxes=[],reports=[];
  for(let j=0;j<windows;j++){
    const [x,,z]=selected[j%count].origin,u=x+(j*23%256)-128,v=z+(j*619%201)-100;
    boxes.push(mask.intersects(u,v,u+20,v+25));
  }
  const probed=performance.now();
  for(let j=0;j<candidates;j++){
    const row=selected[j%count],[x,y,z]=row.origin;
    reports.push(mask.review({...row,origin:[x+j%60,y,z-j%17]}));
  }
  const done=performance.now();
  if(!reference)reference=[boxes,reports];
  else assert.deepEqual([boxes,reports],reference,'Owner decisions differ between builds');
  measurements.push({version:build===old?'baseline':'current',indexMs:opened-start,
    seedMs:compiled-opened,windowsMs:probed-compiled,reviewsMs:done-probed,totalMs:done-start});
}
const median=name=>measurements.filter(m=>m.version===name).map(m=>m.totalMs).sort((a,b)=>a-b)[1];
readPinnedOwnerBytes(snapshot,snapshotSha256);
readPinnedOwnerBytes(archive,archiveSha256);
console.log(JSON.stringify({queueRevision,claims:ownerSnapshot.claims.length,pairs:pairs.rows.length,
  selectedSeed:seed,selectedPairs:count,windows,candidates,decisionsMatch:true,measurements,
  medianBaselineMs:median('baseline'),medianCurrentMs:median('current'),
  speedup:median('baseline')/median('current'),authority:false},null,2));
