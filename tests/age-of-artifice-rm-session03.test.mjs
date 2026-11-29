import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,validateItemCatalog} from '../src/age-of-artifice/rm/catalog.mjs';
import {readFileSync} from 'node:fs';
test('session03 additions',()=>{assert.equal(validateItemCatalog(catalog).length,catalog.length);for(const id of ["artifice:material:fiber-mat","artifice:material:splitwood-slat","artifice:material:clay-coil","artifice:material:stone-grit"]){const item=catalog.find(x=>x.id===id);assert.equal(item.acquisition.status,'pending-owner-mapping');assert.match(readFileSync(new URL('../'+item.icon,import.meta.url),'utf8'),/<svg/);}});
