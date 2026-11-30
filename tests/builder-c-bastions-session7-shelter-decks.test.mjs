import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession07ShelterSuccessors} from '../src/building-pool/builder-c-bastions/session7-shelter-decks.mjs';
test('S07 continuous shelter deck paths to retained pillar positions',()=>{const bs=getBuilderCSession07ShelterSuccessors();assert.equal(bs.length,4);let n=0;for(const b of bs){for(const m of b.modules.filter(x=>/^(second-)?shelter-roof$/.test(x.role)))assert.ok(m.cells.every(c=>c[3]==='pack2:013'));for(const s of b.spanSuccessor.stats){assert.ok(s.pillarContacts>0);assert.ok(s.maxAffectedDistance<=5);n+=s.affected;}assert.equal(b.spanSuccessor.quotaDelta,0);assert.equal(b.spanSuccessor.structuralStrengthQualified,false);}assert.equal(n,112);});
