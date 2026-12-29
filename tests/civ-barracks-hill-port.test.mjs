import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {authorizeOrdinaryInstitutionHill} from '../src/civilization/ordinary-theater-hill.mjs';
import {originalModulePlacement} from '../src/civilization/original-module-placement-contract.mjs';
import {smallBarracksIds,smallBarracksSource} from '../src/civilization/small-barracks-sources.mjs';

test('the fifteen registered sources keep the village-only hill contract and its authenticated south entrance', async t => {
  assert.equal(new Set(smallBarracksIds).size,15);
  for (const id of smallBarracksIds) await t.test(id,async () => {
    const slug=id.split(':').slice(2).join('-');
    const bytes=gunzipSync(readFileSync(new URL('./fixtures/barracks/'+slug+'.json.gz',import.meta.url)));
    const source=JSON.parse(bytes), version=createHash('sha256').update(bytes).digest('hex');
    const site={classification:'village',biome:source.biome};
    const contract=originalModulePlacement(source,version,site.biome);
    assert.equal(id,source.id);
    assert.equal(source.type,'barracks');
    assert(smallBarracksSource(id,version,site.biome));
    assert.deepEqual(contract.orientations,[0]);
    const [door]=source.openings;
    assert.deepEqual(contract.entrances,[{at:[door.x,door.y,door.z],facing:'south',road:true}]);
    const check=authorizeOrdinaryInstitutionHill;
    assert.deepEqual(await check(site,source,contract),{source:bytes.toString(),contract:JSON.stringify(contract)});
    for(const classification of ['town','city'])assert.equal(await check({...site,classification},source,contract),null);
    for(const delta of [{sourceVersion:'0'.repeat(64)},{orientations:[1]},{entrances:[]},{setbacks:0}])
      assert.equal(await check(site,source,{...contract,...delta}),null);
    // An edited door must fail authentication even with a matching modified footprint.
    const drift={...source,openings:[{...door,x:door.x+1}]};
    assert.equal(await check(site,drift,originalModulePlacement(drift,version,site.biome)),null);
  });
});
