// Read-only command. Redirect stdout outside the checkout. A successful check
// still requires the live writer to compare its revision and reserve atomically.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {nativeOwnerGeometry,ownerFileOptions,readPinnedOwnerFile,validateOwnerSnapshot}
  from './prestige-owner-claims.mjs';

const [command,...args]=process.argv.slice(2);
if(command==='collect'){
  assert(args.length===3&&/^\d+$/.test(args[0]),'collect REVISION SNAPSHOT SHA256');
  const queueRevision=Number(args[0]), [,path,snapshotSha256]=args;
  const snapshot=readPinnedOwnerFile(path,snapshotSha256);
  validateOwnerSnapshot(snapshot,queueRevision);
  const commit=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  assert.equal(snapshot.registry.commit,commit(),'Use the snapshot registry checkout');
  const {collectOwnerPairs}=await import('./collect-prestige-owner-pairs.mjs');
  const {rows,stats}=await collectOwnerPairs(snapshot);
  assert.equal(snapshot.registry.approvedCount,stats.approvals);
  assert.equal(snapshot.registry.commit,commit());
  readPinnedOwnerFile(path,snapshotSha256);
  console.log(JSON.stringify({schema:'mythwrought.owner-pairs.v1',commit:snapshot.registry.commit,
    queueRevision,snapshotSha256,stats,rows}));
}else{
  assert(command==='check','Expected collect or check');
  const inputs=ownerFileOptions(args);
  assert(inputs&&(args.length===4||args.length===6),
    'check PAIR PAIR_SHA256 CONTRACT CONTRACT_SHA256 [PREVIOUS_CHECK SHA256] plus pinned owner inputs');
  const [path,pairSha256,contractPath,contractSha256,previous,priorPin]=args;
  const pair=readPinnedOwnerFile(path,pairSha256);
  const contract=readPinnedOwnerFile(contractPath,contractSha256);
  const candidate=nativeOwnerGeometry(pair,contract);
  const prior=previous===undefined?undefined:readPinnedOwnerFile(previous,priorPin);
  if(prior){
    assert.equal(prior.pairSha256,pairSha256);
    assert.equal(prior.contractSha256,contractSha256);
    assert.equal(prior.state,'pending-root-reservation','Previous check never reached intake');
  }
  const check=inputs.forSeed(candidate.seed).review(candidate,prior);
  inputs.checkCurrent();
  console.log(JSON.stringify({...check,candidate,pairSha256,contractSha256},null,2));
  if(check.state!=='pending-root-reservation')process.exitCode=2;
}
