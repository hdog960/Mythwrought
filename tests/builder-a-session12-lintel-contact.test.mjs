import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession12SupportSuccessors} from '../src/building-pool/builder-a/session12-support-successors.mjs';
import {getBuilderASession12} from '../src/building-pool/builder-a/session12-commerce.mjs';
import {inspectLintelContacts} from '../src/building-pool/builder-a/session12-lintel-contact.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
import * as api from '../src/builder-assets/pack2.mjs';
test('S12 actual lintel contact diagnostics preserve unresolved cases',()=>{const rows=[...getBuilderASession12SupportSuccessors(),...getBuilderASession12()].map(bp=>inspectLintelContacts(bp,api));assert.deepEqual(rows.map(r=>[r.id,r.qualifiedCells,r.unresolved]),[["r2:market-square:mountain:large:03",53,0],["r2:tailor:temperate:large:03",55,0],["r2:market-square:desert:small:04",24,0],["r2:jeweler:mountain:large:03",54,0]]);for(const bp of getBuilderASession12()){const d=planPairedEntrance(bp,api,{radius:.28,height:1.78});assert.ok(d.openClear&&d.closedBlocks);}});
