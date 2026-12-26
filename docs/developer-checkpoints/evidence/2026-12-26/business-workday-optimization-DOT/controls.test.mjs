// Replay genuine closed evidence only. No site creation or browser navigation.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {archive,digest,measure,reviews} from './measure.mjs';

const {verifyVillageBakerySite:verify}=await import(pathToFileURL(resolve('tools/civilization/reviewed-village-bakery-job.mjs')));
const {verifyReviewedVillageBakery}=await import(pathToFileURL(resolve('tools/civilization/reviewed-village-bakery.mjs')));
const edit=(raw,fn)=>{
  const doc=JSON.parse(raw.report);
  fn(doc);
  return {...raw,report:Buffer.from(JSON.stringify(doc))};
};
const prior='88d3df920ddd0fc53c4f89c5cd6989b152f224983af99c3ca81fcec30c366b20';
const runner=digest(read('tests/civ-village-bakery-browser.mjs'));
assert.notEqual(runner,prior);
for(const ref of reviews){
  const {review,artifact,input}=archive(ref);
  const label=ref[0],raw=input(1);
  test(label+' both published sites keep every original pin without launch',async()=>{
    assert.deepEqual(await verifyReviewedVillageBakery({...review,readArtifact:artifact}),review.pins);
    assert.equal(measure(raw.report).runner,prior);
    assert.equal(measure(input(0).report).site,review.sites[0].scope.site);
  });
  test(label+' old launcher cannot endorse a new report, even a timing-only edit',()=>{
    assert.throws(()=>verify(edit(raw,r=>{r.wallSeconds+=.1;})),/Unpublished prior bakery runner report/);
  });
  test(label+' refuses changed cold ledger, changed workday and swapped history',()=>{
    const other=input(0);
    for(const key of ['coldLedger','coldWorkday','visitAudit'])assert.throws(()=>verify({...raw,[key]:other[key]}));
  });
  test(label+' trace comparison refuses skipped legs, reordered observations and a false refill',()=>{
    for(const fn of [
      r=>{r.warmTrace=r.warmTrace.filter(p=>p.intent!=='return-to-oven');},
      r=>{r.warmTrace[1].elapsedMs=r.warmTrace[0].elapsedMs;},
      r=>{r.refill.after.stock++;},
      r=>{r.restockMovement.off.tradeAvailable=true;},
      r=>{r.restockMovement.out.completed=[];},
      r=>{r.trades.splice(1,1);},
      r=>{r.cold.origin='online';}
    ])assert.throws(()=>measure(edit(raw,fn).report));
  });
}
if(process.env.BAKERY_TRIAL){
  const dir=process.env.BAKERY_TRIAL;
  const kept=archive(reviews[1]).input(1);
  const file=name=>read(join(dir,name));
  const trial={native:kept.native,pair:kept.pair,manifest:read('nonblock-stage-assets.json'),
    screenshots:Object.fromEntries(Object.keys(kept.screenshots).map(k=>[k,file(k)]))};
  for(const [key,name] of Object.entries({report:'report',ledger:'ledger',coldLedger:'cold-ledger',
      workday:'workday',coldWorkday:'cold-workday',visitAudit:'visit-audit'}))trial[key]=file(name+'.json');
  test('fresh second-site trial verifies against the patched runner and the actual sealed game',()=>{
    assert.equal(measure(trial.report).runner,runner);
    const verified=verify(trial);
    assert(verified.verifiedFunctional&&verified.installedFunctional);
  });
  for(const [label,fn] of Object.entries({
    'missed oven visit':r=>{r.warmTrace=r.warmTrace.filter(p=>p.intent!=='bake-bread');},
    'unpaid stock':r=>{r.trades[0].after.wallet+=120;},
    'omitted sell':r=>{r.trades.splice(1,1);},
    'wrong worker':r=>{r.trades[1].worker.id+='-other';},
    'customer stayed at counter':r=>{r.restockMovement.off.customer=r.trades[0].customer;},
    'skipped return walk':r=>{r.restockMovement.back.completed=[];},
    'overshot cycle':r=>{r.restockMovement.off.worker.completedCycles++;},
    'excess refill':r=>{r.refill.after.stock++;},
    'missing Settings Save':r=>{delete r.saved;},
    'online restart':r=>{r.cold.origin='still serving';},
    'borrowed prior runner hash':r=>{r.runnerSha256=prior;}
  }))test('fresh trial rejects '+label,()=>assert.throws(()=>verify(edit(trial,fn))));
}
