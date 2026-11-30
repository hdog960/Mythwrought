import test from 'node:test';
import assert from 'node:assert/strict';
import {planSession13EarlierEntrances} from '../src/building-pool/builder-a/session13-earlier-entrances.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S13 earlier paired entrance scope',()=>{const r=planSession13EarlierEntrances(api,{radius:.28,height:1.78});assert.deepEqual(r.passed.map(x=>x.id),["r2:tailor:desert:medium:03","r2:jeweler:snow:small:03","r2:bookshop:desert:small:04","r2:butcher:temperate:medium:04","r2:jeweler:temperate:large:03","r2:bookshop:mountain:medium:04","r2:butcher:desert:large:02"]);assert.deepEqual(r.unresolved.map(x=>x.id),[]);for(const x of r.passed){assert.ok(x.openClear&&x.closedBlocks);assert.ok(x.largestClosedProjectedGap<.56);}});
