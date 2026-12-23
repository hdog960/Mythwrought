import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import {deriveHealerStation} from '../src/civilization/healer-station.mjs';
import {ordinaryVillageHealerFor,villageHealerWorkday} from '../src/civilization/ordinary-village-healer.mjs';
import {receiveVillageHealerSite} from '../tools/civilization/village-healer-site.mjs';
const d=new URL('../docs/developer-checkpoints/evidence/2026-12-23/snow-village-healer-small-01/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
test('exact Snow village healer reuses registered station and both independent ordinary sites',()=>{
 const raw=gunzipSync(read(new URL('original.json.gz',d))),blueprint=JSON.parse(raw),row=ordinaryVillageHealerFor({canonicalId:blueprint.id,sourceVersion:sha(raw)});
 assert(row);const {canonicalId,cells,entranceSteps,...station}=deriveHealerStation(blueprint);assert.deepEqual(station,JSON.parse(JSON.stringify(row.station)));
 const input=JSON.parse(read(new URL('typed-inputs.json',d)));assert.equal(sha(JSON.stringify(input.entry.placement)),row.placementContractSha256);
 assert.equal(villageHealerWorkday(row).fixtures.length,2);const sites=[];
 for(let i=1;i<=2;i++){const bytes=read(new URL('site'+i+'.pair.json',d));const r=receiveVillageHealerSite(bytes,{pairSha256:input.sites[i-1].evidence.bearing});assert.equal(r.source,row);assert.equal(r.scope.site,input.sites[i-1].scope.site);assert.equal(r.admitted,false);sites.push(r.scope.seed)}
 assert.notEqual(sites[0],sites[1]);assert.equal(ordinaryVillageHealerFor({canonicalId:blueprint.id,sourceVersion:'0'.repeat(64)}),null);
});
