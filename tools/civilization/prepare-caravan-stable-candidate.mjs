// Prepare only a disposable detached build. An installed test still has to
// qualify every candidate, and the production writer retains its own gates.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cp, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fixtureOverlays} from '../../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import {caravanShelters} from '../../src/civilization/caravan-shelters.mjs';
import {openCaravanStable} from './caravan-stable-source.mjs';
import {consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {bindPendingWriterSources} from './prestige-qualification-flow.mjs';
import {inspectStagedStable} from './prepare-initial-stable.mjs';
import {openOriginalServiceProduction, writeOriginalServiceProduction} from './write-original-service-production.mjs';

const [builder, output, ...inputs] = process.argv.slice(2);
assert(output && inputs.length && inputs.length % 2 === 0, 'BUILDER NEW_DIR NATIVE_REPORT PAIR [NATIVE_REPORT PAIR ...]');
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim();
assert.equal(git('branch','--show-current'),'','Use a disposable detached candidate checkout');
const area = 'assets/civilization/ordinary-desert-production';
assert.equal(git('status','--porcelain','--',area),'','Start with clean production assets');
const sha = value => createHash('sha256').update(value).digest('hex');
const receiving = {...fixtureOverlays}, entries = [];
for (let i=0; i<inputs.length; i+=2) {
  const bytes = await readFile(inputs[i]);
  const {site, saveUnchanged, productionQualified, results} = JSON.parse(bytes);
  assert(saveUnchanged && productionQualified === false && results.length === 1);
  const [{canonicalId, sourceVersion, state, accepted}] = results;
  const policy = caravanShelters.find(p=>p.canonicalId===canonicalId && p.sourceVersion===sourceVersion);
  const classification = 'town';
  assert(policy && state==='native-placement' && site.classification===classification);
  const {placement,paving} = JSON.parse(await readFile(inputs[i+1]));
  const scope = villagePlacementStageScope(placement);
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  assert.deepEqual([sha(placement),sha(paving),scope.site],[accepted.stageSha256,accepted.pavedStageSha256,site.id]);
  const plot = {canonicalId,sourceVersion,origin:accepted.origin,turns:accepted.turns};
  assert.deepEqual(openVillagePlacementStage(paving,scope).stage.plots,[plot]);
  const placementContractSha256 = policy.placementContractSha256;
  const course = accepted.publicApproachCourse;
  assert(course.winner.forward.ok && course.winner.reverse.ok && course.contractSha256===placementContractSha256);
  const stable = await openCaravanStable(builder,canonicalId);
  assert.deepEqual(stable.policy,policy);
  assert(accepted.interiors.exactColdShelter);
  const check = await inspectStagedStable(stable,{paving,scope});
  assert.equal(check.columns,policy.columns.length);
  console.log(JSON.stringify({scope,plot,check}));
  if (stable.fixture) {
    assert(!receiving[canonicalId]);
    receiving[canonicalId]=stable.fixture;
  }
  entries.push({canonicalId,sourceVersion,placementContractSha256,biome:site.biome,role:'owned animal shelter',
    classes:[classification],turns:plot.turns,native:'sha256:'+sha(bytes)+'#'+canonicalId});
}
const pending = await bindPendingWriterSources({root:process.cwd(),builder:resolve(builder),entries});
const {builderHead,builderTree}=pending;
const stock=await openOriginalServiceProduction(area,{builderHead,builderTree});
const wait='sha256:'+'0'.repeat(64)+'#pending-installed-run';
await writeOriginalServiceProduction({output:resolve(output),builderHead,builderTree,...pending.prepareTransfer(stock),
  packet:stock.packet,candidateOnly:true,candidateReceiving:receiving,
  entries:pending.bound.map((row,i)=>({...row,...entries[i],functional:wait,originalVisual:wait}))});
assert.equal(JSON.parse(await readFile(resolve(output,'decision.json'))).status,'pending-canonical-review');
await cp(resolve(output),area,{recursive:true});
execFileSync(process.execPath,['scripts/ci/build-stage-cache-manifest.mjs'],{stdio:'inherit'});
console.log(JSON.stringify({manifestSha256:sha(await readFile('nonblock-stage-assets.json')),admitted:false}));
