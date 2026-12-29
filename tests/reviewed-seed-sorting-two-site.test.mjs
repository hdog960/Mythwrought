import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {originalSeedSorting} from '../src/civilization/original-seed-sorting.mjs';
import {reviewedSeedSortingFor,checkSeedSortingWorkday,verifyReviewedSeedSorting}
  from '../tools/civilization/reviewed-seed-sorting-two-site.mjs';

const digest=b=>createHash('sha256').update(b).digest('hex');
const evidence='../docs/developer-checkpoints/evidence/2026-12-27/business-seed-sorting-1127/';
for(const name of ['sunfen','cragroot']){
  const raw=file=>readFileSync(new URL(evidence+name+'/'+file+'.json',import.meta.url));
  const json=file=>JSON.parse(raw(file));
  const report=json('report'),role=report.role;
  const entry={canonicalId:role.canonicalId,sourceVersion:role.sourceVersion,placement:json('contract'),
    role:'seed-sorter',turns:0,biome:report.biome,classes:['town']};
  const fixture={report,pair:json('pair'),ledger:json('ledger'),workday:json('workday'),
    manifest:json('private-manifest'),visitAudit:json('visit-audit')};
  test(name+' binds only the registered source, contract, role and town',()=>{
    assert.deepEqual(reviewedSeedSortingFor(entry),role);
    for(const change of [{role:'barn-worker'},{sourceVersion:'a'.repeat(64)},{biome:'snow'},
      {turns:1},{classes:['town','city']},{placement:{...entry.placement,extra:true}}])
      assert.equal(reviewedSeedSortingFor({...entry,...change}),undefined);
  });
  test(name+' committed workday, non-trading handoff and stopped-origin recovery',()=>{
    for(const file of ['ledger','workday']){
      assert.equal(report[file+'Sha256'],digest(raw(file)));
      assert.equal(report.cold[file+'Sha256'],digest(raw('cold-'+file)));
      assert(raw(file).equals(raw('cold-'+file)));
    }
    checkSeedSortingWorkday(fixture);
  });
  test(name+' refuses single-site or duplicate-world intake before any evidence read',async()=>{
    const site={scope:report.scope};
    for(const sites of [[site],[site,site]])await assert.rejects(verifyReviewedSeedSorting({
      entry,sites,artifacts:{sites:[{label:'A'},{label:'B'}]},readArtifact:()=>{throw Error('unexpected read')}
    }),{code:'ERR_ASSERTION'});
  });
  const negatives={
    'foreign placement':x=>x.report.plot.origin[0]++,
    'wrong signed road':x=>x.report.pavingSha256=x.report.placementSha256,
    'fixture substitution':x=>x.report.warmOwners.fixtures[0].id++,
    'station missed':x=>x.report.closestStations[0].position[0]++,
    'unloaded worker':x=>x.report.warmTrace[0].unloaded=true,
    'no workday':x=>x.report.handoff.cycle=0,
    'foreign role':x=>x.report.seedWorkday.id='other',
    'wrong visitor cell':x=>x.report.beforeHandoff.pose.x++,
    'no offer':x=>x.report.beforeHandoff.confirmationVisible=false,
    'trade enabled':x=>x.report.cold.snapshot.acceptance.tradeAvailable=true,
    'merchant side effect':x=>x.ledger.receipts.push(x.ledger.receipts[1]),
    'unverified save':x=>x.report.saved='unsaved',
    'bad checksum':x=>x.workday.checksum='0',
    'changed saved movement':x=>x.report.savedMovement.completedCycles++,
    'cold second actor':x=>x.report.cold.worker.id='foreign',
    'cold handoff missing':x=>x.report.cold.handoff=null,
    'cold fixture bank':x=>x.report.cold.owners.banks.manual14='0'.repeat(64),
    'online cold':x=>x.report.cold.offline=false,
    'origin still serving':x=>x.report.cold.originState='OK',
    'cold bootstrap drift':x=>x.report.boots[1].htmlSha256='0'.repeat(64),
    'unknown custody helper':x=>x.report.custody.helperSha256='0'.repeat(64)
  };
  for(const [label,mutate] of Object.entries(negatives))test(name+' rejects '+label,()=>{
    const data={...fixture,report:structuredClone(report),ledger:structuredClone(fixture.ledger),
      workday:structuredClone(fixture.workday)};
    mutate(data);
    assert.throws(()=>checkSeedSortingWorkday(data),{code:'ERR_ASSERTION'});
  });
}
test('other registered seed sorters remain outside this review path',()=>{
  for(const row of originalSeedSorting.filter(x=>!/(sunfen|cragroot)$/.test(x.key)))
    assert.equal(reviewedSeedSortingFor({...row,role:'seed-sorter',classes:['town'],placement:{},biome:row.canonicalId.split(':')[2]}),undefined);
});
