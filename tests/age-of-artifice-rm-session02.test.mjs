import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,validateItemCatalog} from '../src/age-of-artifice/rm/catalog.mjs';
import {readFileSync} from 'node:fs';
test('RM session 02 distinct candidate materials and assets',()=>{assert.equal(validateItemCatalog(catalog).length,8);for(const id of ["artifice:material:cordage","artifice:material:wooden-peg","artifice:material:clay-blank","artifice:material:flint-flake"]){const item=catalog.find(x=>x.id===id);assert.equal(item.acquisition.status,'pending-owner-mapping');assert.match(readFileSync(new URL('../'+item.icon,import.meta.url),'utf8'),/<svg/);}});
