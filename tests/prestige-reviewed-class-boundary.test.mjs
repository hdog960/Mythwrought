import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runQualificationFlow} from '../tools/civilization/prestige-qualification-flow.mjs';

// The reviewed Town source still matches, but q1960 only admitted the Village
// class. A source-only diagnostic must never lend that approval to a Town.
test('reviewed geometry in a different class remains diagnostic and cannot mount',async()=>{
  const root=fileURLToPath(new URL('../',import.meta.url));
  const work=JSON.parse(readFileSync(new URL('./fixtures/civ/prestige-qualification-flow-controls.json',import.meta.url)));
  work.candidates=work.candidates.filter(c=>c.source==='reviewed-eastern-desert-source-only');
  assert.equal(work.candidates.length,1);
  const report=await runQualificationFlow({root,work});
  const [record]=report.records;
  assert.deepEqual(record.productionScope,{existingClasses:['village'],requestedClass:'town',
    scopeExpansionRequiresOwnerDecision:true,grantsPlacementAuthority:false});
  assert.deepEqual(record.site,{state:'refused',reason:'scope-expansion-requires-owner-decision'});
  assert.equal(record.intake.state,'not-assessed');
  assert.equal(report.newlyAdmitted,0);
  assert.equal(report.grantsPlacementAuthority,false);
});
