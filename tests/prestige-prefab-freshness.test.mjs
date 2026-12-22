import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {basename,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prefabChecks, preparePrefabReviewPacket} from '../tools/civilization/prepare-prefab-review-packet.mjs';
import {builderIdentity, intrinsicEvidenceScope, qualifierEntry, runtimeIdentity} from '../tools/civilization/prefab-intrinsic-reuse.mjs';
import {openPinnedBuilderSources} from '../tools/civilization/pinned-builder-sources.mjs';
import {preparePendingSources} from '../tools/civilization/prestige-qualification-flow.mjs';

const root = fileURLToPath(new URL('../',import.meta.url)), builder = process.env.BUILDER;
const sha = b => createHash('sha256').update(b).digest('hex');
const bytes = o => Buffer.from(JSON.stringify(o)), hash = o => sha(bytes(o));
const id = 'r1:bathhouse:enchanted-forest:large:001';
const version = 'c06a877f56990a126387edb4966e4cea759c10e2b5f04d76b2351726f364fedc';
const mode = '--selected-hearth-services';

// A tiny in-memory harness graph for fault injection. Only original/contract binding
// uses the actual frozen checkout. Nothing below writes evidence or runs a qualifier.
test('stock prefab entry checks freshness before issuing unsigned bytes', {skip:!builder}, async t => {
  const frozen = await openPinnedBuilderSources(builder);
  const original = frozen.sources.get(id);
  const source = await frozen.inherited.inspectBlueprint(id,version);
  const {records:[{writerSource}]} = await preparePendingSources({root,builder,ids:[id]});
  const {placement} = writerSource, identity = await builderIdentity(builder);
  const path = 'src/voxel.mjs', file = Buffer.from('export default 1');
  const entry = Buffer.from('throw Error("the native qualifier must never run")');
  const closure = [[path,sha(file)],[qualifierEntry,sha(entry)]];
  const subject = {canonicalId:id,sourceVersion:version,role:'bath-attendant',
    placementContractSha256:hash(placement),prefabDependenciesSha256:hash(closure)};
  const group = files => ({files,digest:hash(files)});
  const report = {builderHead:identity.head,builderTree:identity.tree,originalFixtureSha256:identity.fixtureSha256,
    inspected:1,passed:1,scopeMode:mode,evidenceScope:intrinsicEvidenceScope,allowCompactPack1:false,
    runtime:runtimeIdentity(),dependencies:group([closure[0]]),harness:{entry:qualifierEntry,...group([closure[1]])},
    results:[{canonicalId:id,sourceVersion:version,producer:writerSource.source,placement,turns:0,state:'native-compatible',
      nativeSnapshot:sha('test-only'),nativeAccess:{walkableCellsChecked:source.walkable.length}}]};
  const view=Buffer.from('test-only');
  const evidence = {subject,closure,isoClaims:prefabChecks,source:{commit:frozen.builderHead,tree:frozen.builderTree,
    path:original.sourcePath,blob:original.sourceBlob,payloadSha256:version,record:original},
    contacts:placement.foundations.length,materials:{native:source.placements.length},
    archivedPhysicalSha256:hash(report),rendererScope:{nativeSnapshot:report.results[0].nativeSnapshot},
    exportedVisuals:{sha256:sha(view),views:1},groundedRoleWitness:[hash(report),sha(view)],reservedWitness:{}};
  const expected = JSON.stringify({schema:'mythwrought.production-qualification-receipt.v1',kind:'prefab',subject,
    evidence:Object.fromEntries(prefabChecks.map(check=>[check,{artifactSha256:hash(evidence),assertion:check}]))});
  async function run({drift=false,missing=false,noBuilder=false,alter=false,change,mutate,harness=entry}={}) {
    const actual=structuredClone(report), authored=structuredClone(evidence);
    if(change){ change(actual); authored.archivedPhysicalSha256=hash(actual); }
    const c={...subject,artifact:'test-artifact',payload:'test-payload',placement,closure:closure.map(([p])=>p)};
    mutate?.(c,authored);
    c.artifactSha256=hash(authored);
    const files=new Map([['test-payload',bytes(source)],['test-artifact',bytes(authored)],[qualifierEntry,harness],
      [path,drift?Buffer.from('export default 2'):file],['test/'+sha(view),view],
      ['test/'+authored.archivedPhysicalSha256,alter?Buffer.from('altered'):bytes(actual)]]);
    const read=async f=>{
      if(f.endsWith('/production-approvals.json.gz') || f.endsWith('\\production-approvals.json.gz')) return readFile(f);
      for(const [name,data] of files) if(resolve(root,name)===f){
        if(missing && name===path) throw Error('missing');
        return data;
      }
      throw Error('unexpected read '+f);
    };
    const packet=await preparePrefabReviewPacket({root,read,builderEvidence:resolve(root,'test'),
      frozenBuilder:noBuilder?null:builder,manifest:{schema:'mythwrought.prefab-review-manifest.v1',candidates:[c]}});
    const [row]=packet.results;
    if(row.status==='refused') {
      assert.equal(packet.newCandidates,0);
      assert(!row.unsignedReceipt && !row.unsignedReceiptSha256);
    }
    return row;
  }
  await t.test('fresh receipt is byte-identical and no rerun is requested',async()=>{
    const row=await run();
    assert.equal(row.status,'ready-for-owner-review',JSON.stringify(row.missing));
    assert.deepEqual(row.freshness,{state:'reuse',physicalSha256:hash(report)});
    assert.equal(row.unsignedReceipt,expected);
    assert.equal(row.unsignedReceiptSha256,sha(expected));
  });
  await t.test('same original with drift directs a single selected native rebuild',async()=>{
    const row=await run({drift:true});
    assert.equal(row.status,'refused');
    const f=row.freshness;
    assert.equal(f.state,'rebuild-required');
    assert.deepEqual(f.firstDependency,{path,expected:sha(file),actual:sha('export default 2')});
    assert.match(basename(f.argv[3]),/^prefab-[a-f0-9]+-[a-f0-9]+\.json$/);
    assert.deepEqual(f.argv,['node',qualifierEntry,resolve(root,builder),f.argv[3],mode,'--pending','--sources='+id,'0','1']);
  });
  await t.test('harness-only drift cannot reuse a runtime-only match',async()=>{
    const row=await run({harness:Buffer.from('export default 3')});
    assert.equal(row.status,'refused');
    assert.equal(row.freshness.state,'rebuild-required');
    assert.equal(row.freshness.firstDependency.path,qualifierEntry);
  });
  for (const [name,options] of [
    ['foreign bound producer version',{mutate:(_,a)=>a.source.record.version=sha('other')}],
    ['unreadable import in new harness',{harness:Buffer.from("import './nonexistent-module.mjs';")}],
    ['changed runtime',{change:r=>r.runtime.node='foreign'}],
    ['missing physical pin',{mutate:(_,a)=>delete a.archivedPhysicalSha256}],
    ['wrong original',{change:r=>r.results[0].canonicalId='r1:farm-barn:snow:small:002'}],
    ['wrong source version',{mutate:c=>c.sourceVersion=sha('different')}],
    ['altered physical report at the same pin',{alter:true}],
    ['even re-pinned foreign snapshot',{change:r=>r.results[0].nativeSnapshot=sha('other')}],
    ['unapproved compact mounting',{change:r=>r.allowCompactPack1=true}],
    ['nonpositive access count',{change:r=>r.results[0].nativeAccess.walkableCellsChecked=-1}],
    ['failed physical row',{change:r=>r.results[0].state='failed'}],
    ['missing Builder authority',{noBuilder:true}],
    ['foreign fixture alongside drift',{change:r=>r.originalFixtureSha256=sha('foreign')}],
    ['missing dependency',{missing:true}],
    ['rewritten closure',{mutate:(_,a)=>a.closure[0][1]=sha('export default 2')}],
    ['wrong contract',{change:r=>r.results[0].placement.maxFoundationCells++}],
  ]) await t.test(name+' refuses without dispatch',async()=>{
    const row=await run({drift:true,...options});
    assert.equal(row.status,'refused');
    assert.equal(row.freshness.state,'refused');
    assert(!row.freshness.argv);
    assert(row.freshness.nextAction);
    if(name==='missing Builder authority')assert.equal(row.freshness.firstDependency.path,path);
  });
});
