import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openStockMountedStableShelter} from '../src/civilization/sealed-mounted-stable-shelter.mjs';
import {openStockCoppermarketShelter} from '../src/civilization/ordinary-coppermarket-shelter.mjs';
test('caller digest matching its own stock manifest cannot mint authority',async()=>{
 const manifestText=JSON.stringify({kind:'mythwrought.stock-coppermarket-shelter.v1'});
 const expectedManifestSha256=createHash('sha256').update(manifestText).digest('hex');
 let ownerReads=0, leaseReads=0;
 const unopened=new Proxy({}, {get(){ownerReads++; throw Error('unexpected live owner read');}});
 const result=await openStockMountedStableShelter({manifestText,expectedManifestSha256,
  world:unopened,location:unopened,indexedDB:unopened,storage:unopened,catalog:unopened,
  isCurrent:()=>{leaseReads++;return true;}});
 assert.equal(result,null);
 assert.equal(ownerReads,0,'an unpinned manifest cannot read or modify any owner or index');
 assert.ok(leaseReads<=1,'at most one read-only liveness check');
});

test('the default stock host does not fetch or read caller options as approval',async()=>{
 const prior=globalThis.fetch;
 let touched=0;
 try {
  globalThis.fetch=()=>{touched++;throw Error('unapproved fetch');};
  const options={isCurrent:()=>{touched++;return true;},
   get expectedManifestSha256(){touched++;return 'a'.repeat(64);},
   readManifest:()=>{touched++;return '{}';}};
  assert.equal(await openStockCoppermarketShelter(options),null);
  assert.equal(touched,0);
 } finally { globalThis.fetch=prior; }
});
