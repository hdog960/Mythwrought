import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cpSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {alphaBuildingScope} from '../assets/civilization/alpha-1515-scope.mjs';
import {createBuildingCatalog} from '../assets/civilization/seed42/catalog-runtime.mjs';
import {openBoundedBuildingCatalog} from '../src/civilization/bounded-building-source.mjs';
import {buildIdentity,detachedOutput,formatProblems,handoffShapes,openPassiveCatalogHandoff,passiveSiteFormatProblems} from '../tools/civilization/passive-catalog-handoff.mjs';

// Handoffs that were really published on 22 December, and a real owner review across two seals.
const evidence='docs/developer-checkpoints/evidence/2026-12-22/',sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=file=>JSON.parse(readFileSync(evidence+file)),kestrel=read('kestrel-catalog/owner-handback.json');
const problems=(value,name=value.schema)=>formatProblems(handoffShapes[name],value);
const rename=(value,from,to)=>Object.fromEntries(Object.entries(value).map(([key,v])=>[key===from?to:key,v]));

test('real handoffs have the stock shape, and a misnamed field is reported by its name',()=>{
  const index=read('sundial-catalog/index.json'),{to}=kestrel;
  for(const name of ['frostglass','rimeglass','sundial']){
    assert.deepEqual(problems(read(name+'-catalog/index.json')),[]);
    assert.deepEqual(problems(read(name+'-catalog/entry.unsigned.json'),'entry'),[]);
    assert.deepEqual(problems(read(name+'-catalog/prefab.unsigned.json'),'prefab'),[]);
    for(const {file} of read(name+'-catalog/index.json').sites)assert.deepEqual(problems(read(name+'-catalog/'+file),'site'),[]);
  }
  assert.deepEqual(problems(kestrel),[]);
  assert.deepEqual(problems(rename(index,'approvals','approval')),[{at:'approvals',problem:'missing',found:'approval'}]);
  assert.deepEqual(problems({...kestrel,to:rename(to,'approvals','approval')}),[{at:'to.approvals',problem:'missing',found:'approval'}]);
  assert.deepEqual(problems({...index,sites:[index.sites[0],rename(index.sites[1],'seal','build')]}),[{at:'sites[1].seal',problem:'missing'}]);
  assert.deepEqual(problems({...kestrel,to:{...to,commit:to.commit.slice(0,8)}}),[{at:'to.commit',problem:'not a commit'}]);
  const receipt=read('sundial-catalog/'+index.sites[0].file);
  assert.deepEqual(problems({...receipt,scope:{...rename(receipt.scope,'prestigePlanSha256','prestigePlan'),turns:'0'}},'site'),
    [{at:'scope.turns',problem:'not an integer'},{at:'scope.prestigePlanSha256',problem:'missing',found:'prestigePlan'}]);
  // A false value in the right form is not a format problem. Only the stock checks can judge it.
  assert.deepEqual(problems({...index,approvals:'0'.repeat(64)}),[]);
});

test('ordinary passive sites have their own stock format, without invented Prestige plan pins',()=>{
  const index=read('sundial-catalog/index.json'),stored=read('sundial-catalog/'+index.sites[0].file);
  const {prestigePlanSha256,prestigeBeforeSha256,...scope}=stored.scope;
  const ordinary={...stored,scope:{...scope,placementAuthority:'ordinary',servicePath:'ordinary'}};
  const entry={canonicalId:stored.subject.canonicalId,sourceVersion:stored.subject.sourceVersion};
  assert.deepEqual(passiveSiteFormatProblems(ordinary,entry),[]);
  assert.deepEqual(passiveSiteFormatProblems({...ordinary,scope:{...ordinary.scope,prestigePlanSha256}},entry),
    [{at:'scope.prestigePlanSha256',problem:'must not be supplied for ordinary placement'}]);
  const {pavingSha256,...missing}=ordinary.scope;
  assert.deepEqual(passiveSiteFormatProblems({...ordinary,scope:missing},entry),[{at:'scope.pavingSha256',problem:'missing'}]);
  assert.deepEqual(passiveSiteFormatProblems(ordinary,{...entry,sourceVersion:'0'.repeat(64)}),
    [{at:'subject.sourceVersion',problem:'does not match the pinned entry'}]);
  assert.deepEqual(passiveSiteFormatProblems(stored,entry),[]);
  assert.deepEqual(passiveSiteFormatProblems({...stored,scope:{...scope,placementAuthority:'prestige'}},entry)
    .map(x=>x.at),['scope.prestigePlanSha256','scope.prestigeBeforeSha256']);
});

test('both builds of a real owner review can be read from their own commits',t=>{
  if(spawnSync('git',['cat-file','-e',kestrel.from.commit]).status!==0)return t.skip('This clone has no history for the review');
  assert.deepEqual([buildIdentity(kestrel.from.commit),buildIdentity(kestrel.to.commit)],[kestrel.from,kestrel.to]);
});

test('a wrong name, another route and different evidence get three different answers, and none of them can write',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'passive-handoff-')),before=process.env.BUILDER;
  t.after(()=>{rmSync(dir,{recursive:true,force:true});if(before===undefined)delete process.env.BUILDER;else process.env.BUILDER=before;});
  const index=read('sundial-catalog/index.json'),area=join(dir,index.directory),[site]=index.sites;
  cpSync(evidence+'sundial-catalog',area,{recursive:true});
  const open=async(value,options)=>{
    const indexFile=join(dir,'index.json'),bytes=Buffer.from(JSON.stringify(value));
    writeFileSync(indexFile,bytes);
    const result=await openPassiveCatalogHandoff({indexFile,indexPin:sha(bytes),...options});
    assert.equal(result.write,undefined);
    return result;
  };
  const pinned=value=>{const bytes=Buffer.from(JSON.stringify(value));return {bytes,expectedSha256:sha(bytes)};};
  const entry=change=>{
    const bytes=Buffer.from(JSON.stringify({...read('sundial-catalog/entry.unsigned.json'),...change}));
    writeFileSync(join(area,'changed.json'),bytes);
    return {...index,entry:{file:'changed.json',sha256:sha(bytes)}};
  };
  const escape={...index,entry:{...index.entry,file:'../../not-this-packet.json'}};
  assert.deepEqual((await open(escape)).problems.filter(v=>v.in==='entry'),[{in:'entry',at:'file',problem:'path outside input'}]);
  const checkout=join(dir,'checkout'),alias=join(dir,'checkout-link');
  mkdirSync(checkout);symlinkSync(checkout,alias,'junction');
  assert.throws(()=>detachedOutput(checkout,join(alias,'new')),/outside the checkout/);
  assert.equal(detachedOutput(checkout,join(dir,'outside')),join(dir,'outside'));
  delete process.env.BUILDER;
  assert.deepEqual((await open(index)).problems,[{in:'environment',at:'BUILDER',problem:'missing'}]);
  process.env.BUILDER='not-read';

  // Its catalog baseline has moved on since. Every field is right, so this is a difference in evidence.
  const moved=await open(index);
  assert.deepEqual([moved.state,moved.reason,moved.expected],['evidence-differs','changed approval baseline',index.approvals]);
  assert.equal((await open(index,{indexPin:'0'.repeat(64)})).state,'evidence-differs');
  // A review that does not match its pin is not read for its format.
  assert.equal((await open(index,{siteReviews:new Map([[site.sha256,{...pinned({}),expectedSha256:'0'.repeat(64)}]])})).state,'evidence-differs');

  for(const [why,value,siteReviews,expected] of [
    ['a singular field in the index',rename(index,'approvals','approval'),undefined,{in:'index',at:'approvals',problem:'missing',found:'approval'}],
    ['a singular field in a review',index,new Map([[site.sha256,pinned({...kestrel,to:rename(kestrel.to,'approvals','approval')})]]),
      {in:'review '+site.sha256.slice(0,12),at:'to.approvals',problem:'missing',found:'approval'}],
    ['a review filed under its site name',index,new Map([['civ:surface-v1:1:2:3',pinned(kestrel)]]),
      {in:'review civ:surface-',at:'key',problem:'not a site receipt digest from the index'}],
    ['reviews in a plain object',index,{[site.sha256]:pinned(kestrel)},{in:'site reviews',at:'',problem:'needs a Map'}],
    ['a class that is not in a list',entry({classes:'town'}),undefined,{in:'entry',at:'classes',problem:'needs a list'}],
  ]){
    const result=await open(value,{siteReviews});
    assert.deepEqual([result.state,result.problems],['format-only',[expected]],why);
  }
  for(const change of [{role:'barn-worker'},{classes:['city']},{classes:['village','town']}])
    assert.equal((await open(entry(change))).state,'not-eligible',JSON.stringify(change));
});

const builder=process.env.BUILDER;
test('the writer takes its source row from the frozen Builder, and a hand-made row without sourceSelection is refused',
  {skip:builder?false:'BUILDER is not set'},async t=>{
  const {bindPendingWriterSources}=await import('../tools/civilization/prestige-qualification-flow.mjs');
  const {openOriginalServiceProduction}=await import('../tools/civilization/write-original-service-production.mjs');
  let bound,pending;
  for(const [canonicalId,sourceVersion,scope] of alphaBuildingScope.originals){
    if(scope!=='alpha'||!canonicalId.startsWith('r1:greenhouse:'))continue;
    try{bound=await bindPendingWriterSources({root:process.cwd(),builder,entries:[pending={canonicalId,sourceVersion}]});break;}catch{/* Already offered. */}
  }
  if(!bound)return t.skip('Every Alpha greenhouse is in the catalog');
  const {catalog,payloads}=bound.prepareTransfer(await openOriginalServiceProduction('assets/civilization/ordinary-desert-production',bound));
  assert.deepEqual([catalog.sources.at(-1).canonicalId,catalog.sources.at(-1).sourceSelection],[pending.canonicalId,'bounded']);
  const reopen=value=>{
    const bytes=Buffer.from(JSON.stringify(value));
    return openBoundedBuildingCatalog('http://localhost/unsigned/',{createBuildingCatalog,expectedBuilderHead:bound.builderHead,
      expectedIndexBytes:bytes.length,expectedIndexSha256:sha(bytes),
      fetchGeometry:url=>new Response(url.pathname.endsWith('/catalog.json')?bytes:payloads.get(url.pathname.split('/').at(-1).slice(0,-5)))});
  };
  assert(await (await reopen(catalog)).inspectPlacementSource(pending.canonicalId,pending.sourceVersion));
  const {sourceSelection,...row}=catalog.sources.at(-1);
  await assert.rejects(reopen({...catalog,sources:[...catalog.sources.slice(0,-1),row]}));
});

test('the retained Alderwisp packet reaches the stock approval check with its authentic ordinary receipts',async t=>{
  const before=process.env.BUILDER;
  if(!before)process.env.BUILDER='not-read-before-baseline';
  t.after(()=>{if(before===undefined)delete process.env.BUILDER;});
  const indexFile=evidence+'alderwisp-temperate-village-256/index.json';
  const indexPin='0247553de8f8a12b96f9eebd594859b6b499be1aa10b2c1fc203f28c1d41bd0b';
  const result=await openPassiveCatalogHandoff({indexFile,indexPin,verifySite:()=>assert.fail('archived approvals must not advance to owner verification')});
  assert.equal(result.write,undefined);
  assert.deepEqual([result.state,result.reason,result.expected],['evidence-differs','changed approval baseline','9bf71e85d9320e55aae30b0d55e15fd61c6b8c7be8fcf1cceda1c421a0dad164']);
});
