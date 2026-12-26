import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

import {authorizeOrdinaryInstitutionHill,registeredTownForgeHillPolicy,supportsOrdinaryInstitutionHillSite,prepareOrdinaryInstitutionHill,rederiveOrdinaryInstitutionHill} from '../src/civilization/ordinary-theater-hill.mjs';


const raw=readFileSync(new URL('./fixtures/town-forge-hill/source.json',import.meta.url)),blueprint=JSON.parse(raw);
const sha=x=>createHash('sha256').update(x).digest('hex'),version=sha(raw),contract=JSON.parse(readFileSync(new URL('./fixtures/town-forge-hill/contract.json',import.meta.url)));
const site={id:'civ:surface-v1:167826651:-14:-6',classification:'town',biome:'snow'};
test('Exact registered Snow Town forge, source version and contract get authenticated hill policy; unrelated and tampered inputs do not',async()=>{
 const policy=registeredTownForgeHillPolicy(site,contract);assert(policy);assert.equal(policy.sourceVersion,version);assert.equal(policy.placementContractSha256,sha(JSON.stringify(contract)));
 assert(supportsOrdinaryInstitutionHillSite(site,contract));assert(registeredTownForgeHillPolicy(site,{canonicalId:contract.canonicalId,sourceVersion:contract.sourceVersion,turns:0}));assert.equal(registeredTownForgeHillPolicy(site,{canonicalId:contract.canonicalId,sourceVersion:contract.sourceVersion,turns:1}),null);assert(await authorizeOrdinaryInstitutionHill(site,blueprint,contract));
 for(const s of [{...site,classification:'city'},{...site,classification:'village'},{...site,biome:'temperate'}])assert.equal(await authorizeOrdinaryInstitutionHill(s,blueprint,contract),null);
 for(const c of [{...contract,canonicalId:'r3:blacksmith:snow:large:999'},{...contract,sourceVersion:'0'.repeat(64)},{...contract,orientations:[1]},{...contract,maxFoundationDepth:100},{...contract,dimensions:[1,1,1]}])assert.equal(await authorizeOrdinaryInstitutionHill(site,blueprint,c),null);
 for(const source of [{...blueprint,id:'r3:blacksmith:snow:large:999'},{...blueprint,type:'library'},{...blueprint,modules:blueprint.modules.slice(1)}])assert.equal(await authorizeOrdinaryInstitutionHill(site,source,contract),null);
});
test('Exact Town forge cannot issue hill onto already-edited input or forge an authorized staged receipt',async()=>{
 const world={seed:167826651,base:{generationProfile:{generator:'mythwrought-world-ascension-v120'},edits:new Map([['-10395,9,-4224',1]])}};
 const req={scope:{site:site.id,seed:167826651,generator:'mythwrought-world-ascension-v120'},before:'{}',site,blueprint,contract,pose:{origin:[-10406,9,-4237],turns:0},probes:[],reservedAt:()=>false,current:()=>true};
 assert.match((await prepareOrdinaryInstitutionHill(world,req)).reason,/unverified-pristine/);
 assert.equal(rederiveOrdinaryInstitutionHill({schema:'ordinary-institution-native-hill-v1'},world,req),null);
});


