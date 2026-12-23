import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {forecastRimecroftWorkday,openRimecroftFeedWorkday} from '../src/civilization/rimecroft-feed-workday.mjs';
import {rimecroftFeedWorkplace,rimecroftFeedPolicy,livestockFeedItem} from '../src/civilization/rimecroft-feed-stock.mjs';
import {createCitizenWorkday} from '../src/civilization/workplace-citizen.mjs';
import {barnProductionForStockPolicy} from '../src/age-of-discovery/commerce-settlement.mjs';

const c=rimecroftFeedWorkplace, plot={canonicalId:c.canonicalId,sourceVersion:c.sourceVersion,turns:0,origin:[100,10,-100]};
test('authored Rimecroft course exactly matches archived stock source; controlled workday resumes without trade',async()=>{
 const archive=JSON.parse(gunzipSync(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-six-snow-v1214-final-owner-native.json.gz',import.meta.url))));
 const own=archive.results.find(x=>x.canonicalId===c.canonicalId&&x.sourceVersion===c.sourceVersion);
 assert.equal(own.state,'native-compatible');
 assert.deepEqual(c,own.workday.nativeBinding);
 assert.equal(own.workday.route.length,39);
 const route=forecastRimecroftWorkday(plot);
 assert.equal(route.points.length,39);
 assert.deepEqual(route.publicCell,[116,11,-95]);
 const work=createCitizenWorkday(route.shifts,route.home,c.intents,null,0);
 work.enterUnloaded(route.home);
 for(let i=0;i<100&&work.completedCycles<1;i++)work.advanceUnloaded(2,5);
 assert.equal(work.completedCycles,1);
 const bytes=JSON.stringify(work.snapshot(work.position)), saved=JSON.parse(bytes);
 const restored=createCitizenWorkday(route.shifts,route.home,c.intents,saved,saved.completedCycles);
 assert.equal(JSON.stringify(restored.snapshot(restored.start)),bytes);
 assert.equal(restored.completedCycles,1);
 assert.equal(livestockFeedItem.id,'artifice:material:livestock-feed');
 assert.equal(barnProductionForStockPolicy(rimecroftFeedPolicy).itemId,livestockFeedItem.id);
});
test('foreign source/turn and missing authenticated placement cannot open a feed worker',async()=>{
 for(const changed of [{...plot,sourceVersion:'0'.repeat(64)},{...plot,turns:1},{...plot,origin:[1,2.5,3]}])
   assert.equal(forecastRimecroftWorkday(changed),null);
 assert.equal(await openRimecroftFeedWorkday({isCurrent:()=>true,getWorld:()=>{throw Error('unproved intake must not read live world');}},{}),null);
});
