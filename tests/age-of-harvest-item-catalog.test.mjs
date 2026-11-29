import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {harvestCatalog,findHarvestItem} from '../src/age-of-harvest/item-catalog.mjs';
test('GH transferred catalog contains eight unique reserved v1 definitions',()=>{
 assert.equal(harvestCatalog.length,8);assert.equal(new Set(harvestCatalog.map(r=>r.id)).size,8);
 assert.equal(new Set(harvestCatalog.map(r=>r.icon)).size,8);
 assert.deepEqual(harvestCatalog.map(r=>r.id),[...harvestCatalog.map(r=>r.id)].sort());
 for(const r of harvestCatalog){assert.equal(r.schemaVersion,1);assert.equal(r.owner,'harvest');assert.equal(r.authority,'candidate-only');assert.equal(r.acquisition.status,'pending-owner-mapping');assert.equal(findHarvestItem(r.id),r);assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.acquisition));}
 assert.equal(findHarvestItem('artifice:material:flint-shard'),null);assert.equal(findHarvestItem('unknown'),null);
});
test('GH starter tools and bait have no live effect or grant',()=>{
 const tools=harvestCatalog.filter(r=>r.id.startsWith('artifice:tool:'));assert.equal(tools.length,3);
 assert.deepEqual(tools.map(r=>r.operation).sort(),['excavation','fishing','foraging']);
 for(const r of tools){assert.equal(r.stackMax,1);assert.ok(r.candidateStats.durabilityMax>0);assert.equal(r.requirements.status,'pending-owner-mapping');}
 const bait=findHarvestItem('artifice:consumable:fiber-lure');assert.equal(bait.operation,'fishing');
 for(const r of harvestCatalog){assert.equal(Object.hasOwn(r,'effect'),false);assert.equal(Object.hasOwn(r,'reward'),false);}
});
test('GH only known original fungal diagnostic is linked, never eligible by default',()=>{
 const mushroom=findHarvestItem('artifice:material:button-mushroom');assert.equal(mushroom.acquisition.sourceRef,'scene48:button-mushroom');assert.equal(mushroom.acquisition.status,'pending-owner-mapping');
 for(const r of harvestCatalog.filter(r=>r!==mushroom))assert.equal(r.acquisition.sourceRef,null);
});
test('GH original icons exist at reserved paths and are distinct transparent SVGs',()=>{
 const bytes=harvestCatalog.map(r=>{const s=readFileSync(new URL('../'+r.icon,import.meta.url),'utf8');assert.match(s,/<svg[^>]*viewBox="0 0 32 32"/);assert.match(s,/<\/svg>/);assert.doesNotMatch(s,/<(?:script|image|foreignObject)\b|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i);return s;});
 assert.equal(new Set(bytes).size,8);
});
