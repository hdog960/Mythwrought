import test from 'node:test';
import assert from 'node:assert/strict';
import {planSession14EarlierEntrances} from '../src/building-pool/builder-a/session14-earlier-entrances.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S14 remaining earlier static paired entrance scope',()=>{const r=planSession14EarlierEntrances(api,{radius:.28,height:1.78});assert.deepEqual(r.passed.map(x=>x.id),["r2:tailor:snow:small:03","r2:jeweler:desert:medium:03","r2:bookshop:snow:medium:02","r2:market-square:desert:medium:03","r2:butcher:enchanted-forest:medium:01","r2:market-square:temperate:medium:04","r2:tailor:mountain:medium:04"]);assert.deepEqual(r.unresolved.map(x=>x.id),[]);for(const x of r.passed){assert.ok(x.openClear&&x.closedBlocks);assert.ok(x.largestClosedProjectedGap<.56);}});
