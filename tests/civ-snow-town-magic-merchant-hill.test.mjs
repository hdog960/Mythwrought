import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {supportsOrdinaryMerchantHillSource,prepareOrdinaryMerchantHill,rederiveOrdinaryMerchantHill,ordinaryTheaterHillDoorLanes} from '../src/civilization/ordinary-theater-hill.mjs';
import {rankedTownSnowMagicMerchant,rankedVillageSnowTailorMerchant,rankedVillagePotionMerchant} from '../tools/civilization/ranked-temperate-village-potion-merchant.mjs';
const dir=new URL('../docs/developer-checkpoints/evidence/2026-12-26/business-pool-02-arcane-b05-verified/snowspire/',import.meta.url);
const raw=fs.readFileSync(new URL('original-source.json',dir)),bp=JSON.parse(raw),contract=JSON.parse(fs.readFileSync(new URL('contract.json',dir)));
const sha=b=>createHash('sha256').update(b).digest('hex'),source=generalStoreSources.find(s=>s.canonicalId===bp.id),site={id:'civ:surface-v1:27501:-5:-9',classification:'town',biome:'snow'},pose={origin:[-3503,10,-6450],turns:0};
const request={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,contractSha256:source.placementSha256,classification:'town',biome:'snow',turns:0,villageGeneralStoreProbe:true};
test('actual Snowspire original, role, contract, and north single door nominate stock Town merchant hill only',async()=>{
 assert.equal(sha(raw),source.sourceVersion);assert.equal(sha(JSON.stringify(contract)),source.placementSha256);
 assert.equal((await prepareReviewedGeneralStore(bp,source.sourceVersion)).role.itemId,'artifice:material:frontier-cliff-light-dust');
 assert.deepEqual(contract.entrances,[{at:[11,2,0],facing:'north',road:true}]);
 assert(supportsOrdinaryMerchantHillSource(site,source,0));assert(rankedTownSnowMagicMerchant(request));
 assert(ordinaryTheaterHillDoorLanes(contract,pose).has([-3492,-6451].join(',')));
 assert(!rankedVillagePotionMerchant(request));assert(!rankedVillageSnowTailorMerchant(request));
});
test('wrong source/version/contract/class/biome/turn and unsupported role/door cannot nominate',()=>{
 for(const change of [{canonicalId:'r2:magic-shop:snow:large:99'},{sourceVersion:'0'.repeat(64)},{contractSha256:'0'.repeat(64)},{classification:'village'},{classification:'city'},{biome:'temperate'},{turns:1},{villageGeneralStoreProbe:false},{bakerySource:true},{reviewedButcher:true}])assert(!rankedTownSnowMagicMerchant({...request,...change}));
 for(const change of [{entrance:[10,2,0]},{frontWing:'east'},{category:'tailor'},{settlement:'village'},{occupation:'tailor'},{itemId:'foreign'},{stockPolicyRevision:'foreign'},{paired:{entrances:[]}}])assert(!supportsOrdinaryMerchantHillSource(site,{...source,...change},0));
 for(const row of generalStoreSources.filter(r=>r!==source&&(r.settlement??'village')!=='town'))assert(!rankedTownSnowMagicMerchant({...request,canonicalId:row.canonicalId,sourceVersion:row.sourceVersion,contractSha256:row.placementSha256}));
});
test('real source reaches existing issuer and strict pristine/probe checks, altered source/contract or forged replay refuse',async()=>{
 const q={site,pose,blueprint:bp,contract,scope:{site:site.id,seed:27501,generator:'mythwrought-world-ascension-v120'},before:'{}',beforeSha256:'0'.repeat(64),probes:[],reservedAt:()=>false,current:()=>false};
 assert.equal((await prepareOrdinaryMerchantHill({},q)).reason,'unverified-pristine-theater-hill');
 assert.equal((await prepareOrdinaryMerchantHill({}, {...q,probes:[[0,0,0]]})).reason,'unrelated-theater-hill-canopy');
 assert.equal((await prepareOrdinaryMerchantHill({}, {...q,contract:{...contract,entrances:[{at:[10,2,0],facing:'north',road:true}]}})).reason,'unverified-original-merchant-contract');
 assert.equal((await prepareOrdinaryMerchantHill({}, {...q,blueprint:{...bp,voxels:bp.voxels.slice(1)}})).reason,'unverified-original-merchant-source');
 assert.equal((await prepareOrdinaryMerchantHill({}, {...q,site:{...site,classification:'city'}})).reason,'unverified-original-merchant-source');
 assert.equal(rederiveOrdinaryMerchantHill({schema:'ordinary-merchant-native-hill-v1'},{},q),null);
});
