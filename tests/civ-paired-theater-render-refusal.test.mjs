import assert from 'node:assert/strict';
import test from 'node:test';
import {SettlementLayoutRefusal} from '../src/civilization/settlement-fit.mjs';
import {describePairedTheaterStageRefusal} from '../tools/civilization/paired-theater-frontage.mjs';
const plan={origin:[7930,18,16497],turns:0};
test('paired stage keeps actual materializer section and required measured bytes without an approval token',()=>{
 const error=new SettlementLayoutRefusal('Indexed upper terrain exceeds the staging budget','sky:495,1031,0');
 error.renderBudget={phase:'indexed-staging',bytes:2500000,cap:2097152,spurious:true};
 const report=describePairedTheaterStageRefusal(error,plan);
 assert.deepEqual(report,{reason:error.message,sectionKey:'sky:495,1031,0',pose:plan,renderBudget:{phase:'indexed-staging',bytes:2500000,cap:2097152}});
 assert.equal(report.renderFailure,undefined);
});
test('unmeasured, spoofed, or non-excess bytes do not become an invented renderer measurement',()=>{
 const real=new SettlementLayoutRefusal('refused','sky:495,1031,0');
 const fake=Object.assign(new Error('refused'),{sectionKey:'sky:495,1031,0',renderBudget:{phase:'indexed-staging',bytes:2500000,cap:2097152}});
 assert.deepEqual(describePairedTheaterStageRefusal(fake,plan),{reason:'refused',pose:plan});
 assert.equal(describePairedTheaterStageRefusal(real,plan).renderBudget,undefined);
 for(const value of [{phase:'indexed-staging',bytes:2097152,cap:2097152},{phase:'other',bytes:2500000,cap:2097152},{phase:'section-resident',bytes:2500000.1,cap:884736}]){
  real.renderBudget=value;assert.equal(describePairedTheaterStageRefusal(real,plan).renderBudget,undefined);
 }
});
