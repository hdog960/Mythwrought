import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {prepareOrdinaryMerchantHill} from '../src/civilization/ordinary-theater-hill.mjs';
import {consecutiveVillageRoadStages,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';
const d=new URL('../docs/developer-checkpoints/evidence/2026-12-23/maplebrook-temperate-merchant-brush-native/',import.meta.url),read=n=>readFileSync(new URL(n,d)),sha=b=>createHash('sha256').update(b).digest('hex');
test('Maplebrook exact original source and both recessed door courses retain two axial steps',async()=>{
 const bytes=gunzipSync(read('original-source.json.gz')),source=generalStoreSources.find(s=>s.key==='maplebrook-crossway'),blueprint=JSON.parse(bytes);
 assert.equal(sha(bytes),source.sourceVersion);assert(await prepareReviewedGeneralStore(blueprint,source.sourceVersion));
 for(const c of source.paired.publicCourses){assert.deepEqual(c.route.slice(0,3),[0,1,2].map(n=>[c.entry[0],c.entry[1],c.entry[2]+n]));assert.deepEqual(c.route.at(-1),source.publicCell);}
 const unrelated={site:{classification:'village',biome:'mountain'},blueprint,contract:{sourceVersion:source.sourceVersion}};
 assert.equal((await prepareOrdinaryMerchantHill({},unrelated)).reason,'unverified-original-merchant-source');
 const changed=structuredClone(blueprint);changed.voxels[0].material='live:wood';assert.equal(await prepareReviewedGeneralStore(changed,source.sourceVersion),null);
});
test('actual Temperate merchant hill native pair keeps both original doors, shopkeeper route and consecutive road banks',()=>{
 const report=JSON.parse(read('native-report.json')),row=report.results[0],pair=JSON.parse(read('native-pair.json')),scope=villagePlacementStageScope(pair.placement);
 assert.equal(row.state,'native-placement');assert.equal(row.mountedRefusals.length,0);assert.deepEqual([report.seed,report.site.biome,scope.site],[1417612859,'temperate','civ:surface-v1:1417612859:-3:-4']);
 assert.equal(sha(pair.placement),row.accepted.stageSha256);assert.equal(sha(pair.paving),row.accepted.pavedStageSha256);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
 assert.equal(row.accepted.mountedEntrances.length,2);assert.equal(row.accepted.interiors.nativeWorkday.route.length,37);assert(row.accepted.interiors.pairedPublicCourses.every(c=>c.forward.ok&&c.reverse.ok));assert.equal(report.productionQualified,false);
});