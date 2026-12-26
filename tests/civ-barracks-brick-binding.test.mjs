import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {readBarracksBrickBinding} from '../src/civilization/barracks-brick-binding.mjs';
import {createPack5ConstructionLayer} from '../src/pack5-integration/construction-layer.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';

// Exact stock combined placement journals. In order: Umberbrook Desert 1
// before/after structural repairs, then Desert 2 before/after. Each was
// issued by withVillagePlacementOwner + recoverReviewedVillagePlacement
// from the corresponding native pair, before registering a citizen.
const journalBytes = gunzipSync(Buffer.from(
  'H4sIAAAAAAAAA+2Yz27jNhDG30VnG+BwyCGpN9hrD71EPpDDYVZY20pl2dsiyLsXUuI/2c02u6lTFIguBswhPw5/nOFn+Ka6b6qD' +
  '9Lu22zZVDYum2nF3J01VN9VN0zTV165f51o7CFhze6h3+75EluUBngZVrcZ5i/Fj89fw+Wvf7W8/D8tp4TLuWLaj+vIA+jyRu01q' +
  't5KX3B6Wd+vIspHtsDzAGFyNk6peDu1TWnpMa4jDY1r345ydDMN6WjR+qyfNf8ju4UmSpb0bdk1V39w/2wGm6B972Q1NVd83VeSh' +
  '6z/lacMxx7Rv11n6SWbX7XuWY6g+pX8R/O0s3VRqCsRhkM3dcNZ8Odlxqvx5JzxIvlBR4/ChzbLlSwrtID91/sUjM8nT7Ck0Dd3K' +
  'Vvo4dP1J5aevMLe3I63jOhuCASo6g41aXEAsTMU7QwKBIuvsRCUXtE+YEhmKOrpYTMjZAoF/uqWHRVPxOrab1yl1+4G7zQWNXor0' +
  'E6BjUuNwcwGqOUaaV4A1x2M2F+Ca5/CabwE+V/8JkM93OQF9rnMFsM0j3OPNnQp2N210M8HjuO22Lcf1p3zC12OdYt9H/rKrs+yk' +
  'H+rdJq7XNZxrair3359ekOPCEB2l5LRCpUCXFAmBKENR3rIwMgULygYC8hJAsyb0qII2TkOOZ/mub2/bR90bg24BsNDBr6bYsO+3' +
  'jydQD6updO6/ezXe2tN9F/M12vks9EJPw/++p0v2wZTgBaMLJTgBlRGNSSWLNsGQJUuZA6KAKeCLJUQnwWPEpNJJ90u7vaiqEcmv' +
  'dPsZ4nct/6FgrR6qxezXs19fpVzZAGg20VtByrb4xKI4WmM0JgOkVQxFnDWWx4JmBLTOIUVkEmNo9usf+PUVwM5+Pfv1W3qaQhCT' +
  'vI7eYXSCBYwmTRyjoLjsvNhcxDHknCGP7lOUI4PRczAA9KH8+v1hzX49+/XVytVZpcAUMkiSHGu0ThOnGD1H5RIG5SLbEjkVDUkb' +
  'h+NDjZHZG0xwvKXZr7/VuQLYq/u1fsWvswUbMXlhk0xALhwpBu8tUNLeueizgGSEUKIQOyyakvPWMDMJ+Zf9GvwC1EJ7Nfv1f9PT' +
  'QjaUUooKTkdOKgYmokwoWiGZXEixRqcTkBY0ZEFESzE+pBAknH92fQS/fn9Ys1/Pfn09v3bZ+hKDtprEW+1JORsDJptsRrQGoqak' +
  'gtaGskZLGKyySomMfwdFnv36R37978HOfj379Vt6ukCK1mWyKSedDIALWVvIWbQ4L4F8Iaecd5KNStlxVqlosoCIWpH9UH79/rBW' +
  'D9Xqb/Tzk7bBHgAA', 'base64'));
const records = JSON.parse(journalBytes);
const seed=27193, generator='mythwrought-world-ascension-v120';
const options={seed,generator,isCurrent:()=>true,verifySelection:()=>true};
const inspect=indexedDB=>readBarracksBrickBinding({...options,indexedDB});
function archive(index,change) {
  const {indexedDB,databases}=nativeJournalDatabases();
  const journal=JSON.parse(records[index]);
  if(change)change(journal);
  const rows=new Map([[JSON.stringify(journal.scope),JSON.stringify(journal)]]);
  databases.set(V8_STORAGE_PREFIX+GAMEPLAY_DB,new Map([[GAMEPLAY_STORE,rows]]));
  return {indexedDB,rows};
}

for (const [index,ordinal,count] of [[0,1,1582],[2,2,2110]]) {
  test('Umberbrook Desert '+ordinal+' binds only the original mounted bricks on both authentic signed pairs',async()=>{
    const source=gunzipSync(readFileSync(new URL('./fixtures/barracks/desert-small-'+ordinal+'.json.gz',import.meta.url)));
    const b=JSON.parse(source),version=createHash('sha256').update(source).digest('hex');
    const receipt=JSON.parse(records[index]).receipts[0];
    const [plot]=JSON.parse(receipt.outcome).placements;
    assert.deepEqual([plot.canonicalId,plot.sourceVersion],[b.id,version]);
    const world={seed,base:{generationProfile:{generator}},get:()=>0};
    const translate=xyz=>xyz.map((v,i)=>v+plot.origin[i]);
    const layer=createPack5ConstructionLayer(world);
    const add=cell=>layer.place('pack5:080',cell,0,'hearth-running-bond');
    const installed=b.modules.flatMap(m=>m.cells).filter(row=>row[3]==='pack5:080');
    assert.equal(installed.length,count);
    for (const cell of installed)assert(add(translate(cell.slice(0,3))).ok);
    const original=layer.list(),[first,last]=[original[0],original.at(-1)];
    assert.equal(original.length,count);
    const [door]=b.openings;
    const foreign=translate([door.x,door.y,door.z]);
    assert(add(foreign).ok);
    const before=JSON.stringify(layer.snapshot());
    for (const i of [index,index+1]) {
      const {indexedDB,rows}=archive(i);
      let active=true;
      const bind=await readBarracksBrickBinding({...options,indexedDB,isCurrent:()=>active});
      assert.equal(typeof bind,'function');
      assert.equal(bind({...world,seed:0},layer),null);
      assert.equal(bind({...world,base:{}},layer),null);
      const select=bind(world,layer);
      // The renderer refreshes its first frame before publishing the layer.
      assert.equal(layer.list().filter(select).length,count);
      world.pack5Layer=layer;
      assert(original.every(select));
      assert(!select(layer.cell(foreign)));
      assert(!select({...first,rotation:1}));
      assert(!select({...first,variant:'other'}));
      assert(!select({...first,symbolicId:'pack5:079'}));
      assert(!select({...first,anchor:[...first.anchor,0]}));
      assert(!select({...first,anchor:first.anchor.map(v=>v+.5)}));
      assert(!select(null));
      assert.equal(JSON.stringify(layer.snapshot()),before);
      assert(layer.remove(first.anchor));
      assert(!select(first));
      assert(!select(last),'Missing masonry must stand down the intact-wall optimization');
      assert(add(first.anchor).ok);
      assert(select(first)&&select(last));
      assert.equal(JSON.stringify(layer.snapshot()),before);
      world.pack5Layer=null;
      assert(!select(first));
      world.pack5Layer=layer;
      active=false;
      assert(!select(first));
      assert.deepEqual([...rows.values()],[records[i]]);
      world.pack5Layer=null;
    }
  });
}

test('Wrong seed, wrong generator, missing journal and expired selection do not bind',async()=>{
  const {indexedDB}=archive(0);
  for(const override of [{seed:1},{generator:'mythwrought-world-ascension-v45'},{isCurrent:()=>false},
    {verifySelection:()=>false},{indexedDB:nativeJournalDatabases().indexedDB}])
    assert.equal(await readBarracksBrickBinding({...options,indexedDB,...override}),null);
});

test('Mismatched signed roads, missing paving, changed placement identity or pose cannot opt in',async()=>{
  for(const i of [0,1,2,3]){
    for(const mutate of [journal=>journal.receipts.pop(),journal=>journal.receipts[1]=JSON.parse(records[i^1]).receipts[1],
      journal=>journal.receipts[1]=JSON.parse(records[i^2]).receipts[1],
      ...[plot=>plot.sourceVersion='0'.repeat(64),plot=>plot.canonicalId='r3:barracks:mountain:small:1',
        plot=>plot.turns=1,plot=>plot.origin[0]++].map(change=>journal=>{
          const receipt=journal.receipts[0],outcome=JSON.parse(receipt.outcome);
          change(outcome.placements[0]);
          receipt.outcome=JSON.stringify(outcome);
        })]){
      const {indexedDB}=archive(i,mutate);
      assert.equal(await inspect(indexedDB),null);
    }
  }
});
