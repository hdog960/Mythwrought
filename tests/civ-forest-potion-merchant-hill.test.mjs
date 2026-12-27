import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';import {test} from 'node:test';
import {generalStoreSources} from '../src/civilization/original-general-store.mjs';
import {supportsOrdinaryMerchantHillSource,prepareOrdinaryMerchantHill,rederiveOrdinaryMerchantHill,ordinaryTheaterHillDoorLanes,ordinaryInstitutionHillProbeCeiling} from '../src/civilization/ordinary-theater-hill.mjs';
import {rankedVillagePotionMerchant,rankedTemperateVillagePotionMerchant} from '../tools/civilization/ranked-temperate-village-potion-merchant.mjs';
const p=new URL('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-02-arcane-b05-verified/mossspring/',import.meta.url),raw=n=>fs.readFileSync(new URL(n,p)),sha=b=>createHash('sha256').update(b).digest('hex'),blueprint=JSON.parse(raw('original-source.json')),contract=JSON.parse(raw('contract.json')),source=generalStoreSources.find(s=>s.canonicalId===blueprint.id),site={classification:'village',biome:'enchanted-forest',id:'village-fixture-not-a-live-placement'};
const request={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,contractSha256:source.placementSha256,classification:'village',biome:site.biome,turns:0,villageGeneralStoreProbe:true},pose={origin:[100,10,200],turns:0};
test('actual Mossspring source and contract use existing owner-aware rank; no generic Forest permission',()=>{
 assert.equal(sha(raw('original-source.json')),source.sourceVersion);assert.equal(sha(raw('contract.json')),source.placementSha256);
 assert(supportsOrdinaryMerchantHillSource(site,source,0));assert(rankedVillagePotionMerchant(request));assert(!rankedTemperateVillagePotionMerchant(request));
 const mossvial = generalStoreSources.find(s=>s.canonicalId==='r2:potion-shop:enchanted-forest:medium:02');
 assert.equal(mossvial.sourceVersion,'b0b3e4435503baa6ad4e100da30dcaa6f7dba0dccae2939fcb152eb80b9c0b6e');
 assert.equal(mossvial.placementSha256,'5427a303e7323a377b7d282087067d04da7ec1b89ccf4bb46ff9e23ca32a0304');
 assert.deepEqual(mossvial.route[0],[29,2,16]);
 assert.deepEqual(mossvial.paired.choices.find(f=>f.asset==='pack5:087'),
  {at:[29,2,15],asset:'pack5:087',variant:'stepped-market-tray',orientation:0,authoredUse:'sales-floor'});
 assert.deepEqual(mossvial.route.at(-1),[14,2,32]);
 assert.deepEqual(mossvial.publicCell,[14,2,34]);
 for(const row of generalStoreSources.filter(s=>s.biome==='enchanted-forest'))
  assert.equal(supportsOrdinaryMerchantHillSource(site,row,0),row===source||row===mossvial||row.canonicalId==='r2:magic-shop:enchanted-forest:medium:02');
 const exact={...request,canonicalId:mossvial.canonicalId,sourceVersion:mossvial.sourceVersion,contractSha256:mossvial.placementSha256};
 assert(rankedVillagePotionMerchant(exact));
 for(const override of [{sourceVersion:source.sourceVersion},{contractSha256:source.placementSha256},{classification:'town'},{turns:1}])
  assert.equal(rankedVillagePotionMerchant({...exact,...override}),false);
 for(const override of [{canonicalId:'r2:potion-shop:enchanted-forest:small:99'},{sourceVersion:'0'.repeat(64)},{contractSha256:'0'.repeat(64)},{classification:'town'},{biome:'snow'},{turns:1},{villageGeneralStoreProbe:false},{bakerySource:true},{reviewedButcher:true}])assert.equal(rankedVillagePotionMerchant({...request,...override}),false);
});
test('exact paired north source lanes remain bounded, independent, and reject unrelated canopy probes',async()=>{
 const lanes=ordinaryTheaterHillDoorLanes(contract,pose);assert.equal(lanes.size,16);
 for(const x of [124,125])for(let z=195;z<=202;z++)assert(lanes.has([x,z].join(',')));
 assert(!lanes.has('126,195'));assert.equal(ordinaryInstitutionHillProbeCeiling(contract,pose,126,195),null);
 const input={site,scope:{site:site.id,seed:1,generator:'mythwrought-world-ascension-v120'},before:'{}',pose,contract,blueprint,probes:[[126,11,195]],reservedAt:()=>true,current:()=>true};
 assert.equal((await prepareOrdinaryMerchantHill({},input)).reason,'unrelated-theater-hill-canopy');
});
test('issuer authenticates actual source and reaches existing strict pristine gate; wrong identity, contract or source class refuses before terrain',async()=>{
 const input={site,scope:{site:site.id,seed:1,generator:'mythwrought-world-ascension-v120'},before:'{}',pose,contract,blueprint,probes:[],reservedAt:()=>true,current:()=>false};
 const acceptedSourceButStale=await prepareOrdinaryMerchantHill({},input);assert.equal(acceptedSourceButStale.reason,'unverified-pristine-theater-hill');assert.equal(acceptedSourceButStale.ok,false);
 for(const patch of [{site:{...site,classification:'town'}},{site:{...site,biome:'mountain'}},{pose:{...pose,turns:1}},{blueprint:{...blueprint,id:'r2:potion-shop:enchanted-forest:small:99'}},{blueprint:{...blueprint,voxels:blueprint.voxels.slice(1)}}])assert.equal((await prepareOrdinaryMerchantHill({}, {...input,...patch})).reason,'unverified-original-merchant-source');
 assert.equal((await prepareOrdinaryMerchantHill({}, {...input,contract:{...contract,maxFoundationDepth:99}})).reason,'unverified-original-merchant-contract');
 assert.equal(rederiveOrdinaryMerchantHill({schema:'ordinary-merchant-native-hill-v1'},{},{blueprint,contract}),null);
});