import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir,mkdtemp,readFile,realpath,rm,stat,writeFile} from 'node:fs/promises';
import {isAbsolute,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {inspectMirageAlphaAdjunct} from './effective-mirage-alpha-source.mjs';
import {createBoundedBuildingSource} from '../../src/civilization/bounded-building-source.mjs';

const directory='docs/developer-checkpoints/evidence/2026-12-19/mirage-alpha-source-revision/';
const sha=x=>createHash('sha256').update(x).digest('hex');
const base='adcdef7351e4c18a0129c50624cad4f7889e828b';
const revision='ba93eae1ceaf75af1015d5413be95eb9414cb392';
const id='r1:house:desert:small:005';
const openedDevelopmentSources = new WeakSet();
export const isOpenedMirageDevelopmentSource = source => openedDevelopmentSources.has(source);
const files={prior:'prior-frozen-source.json.gz',revised:'revised-fireplace-omission.json.gz',
  sourceAdjunct:'source-adjunct.json',producerObjects:'builder-successor.pack'};
const exact=(o,keys)=>o&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));

/** Development-only source resolution. Does not replace baseline membership, catalog or gameplay role. */
export async function openFrozenMirageDevelopmentSource(options={}) {
  assert.equal(options.mode,'development-source-only','An explicit development source opt-in is required');
  const {root,builder,scratchParent,expectedBundleSha256}=options;
  assert.ok(/^[0-9a-f]{64}$/.test(expectedBundleSha256??''),'Expected exact development bundle pin');
  const bounded=async (name,max)=>{
    const path=new URL(directory+name,root);
    const info=await stat(path);
    assert.ok(info.isFile()&&info.size<=max,'Oversize or non-file development source input');
    return readFile(path);
  };
  const bytes=await bounded('manifest.json',16384);
  assert.equal(sha(bytes),expectedBundleSha256,'Wrong exact development bundle pin');
  const m=JSON.parse(bytes);
  assert.ok(exact(m,['schema','purpose','decisionRef','base','revision','objects','parts','receiptReviewScope'])&&
    m.schema==='mythwrought.development-mirage-source-freeze.v1'&&m.purpose==='single-alpha-source-revision-no-admission'&&
    m.decisionRef==='alpha-mirage-omit-fireplace'&&m.base===base&&m.revision===revision&&
    Array.isArray(m.objects)&&m.objects.length===6&&new Set(m.objects).size===6&&m.objects.every(o=>/^[0-9a-f]{40}$/.test(o))&&
    exact(m.parts,Object.keys(files)),'Invalid exact development source envelope');
  const slot=m.receiptReviewScope;
  assert.deepEqual(slot,{
    status:'review-scope-only-no-role-or-admission',site:'civ:surface-v1:-1763390187:0:-2',seed:-1763390187,
    generator:'mythwrought-world-ascension-v120',biome:'desert',classification:'village',origin:[440,11,-1141],turns:0,
    placementAuthority:'prestige-retained-road',servicePath:'role-neutral-stock-home',
    nativePlanSha256:'6a95868ed1ed1c77f4cdab0a0dbb8ff039958116e0c3a646752f0434913ba460',
    nativeStageSha256:'c5c7e6d33b15d51b2554179c811665c2848b30d26d55a1a315cc4c45ba0abfa8',
    installedEvidenceSha256:'790c90df00d6601e222a8a6ca7a2d4b665b97d536a7273dd86049ed66e000396',
  },'Wrong exact retained review scope');
  const parts=Object.fromEntries(await Promise.all(Object.entries(files).map(async([key,name])=>{
    const row=m.parts[key];
    assert.ok(exact(row,['file','sha256','bytes'])&&row.file===name&&/^[0-9a-f]{64}$/.test(row.sha256)&&
      Number.isSafeInteger(row.bytes)&&row.bytes>0&&row.bytes<32768,'Malformed exact source member');
    const b=await bounded(name,row.bytes);
    assert.deepEqual([b.length,sha(b)],[row.bytes,row.sha256],'Changed exact development source member');
    return [key,b];
  })));
  const pack=parts.producerObjects;
  assert.ok(pack.length>=32&&pack.toString('ascii',0,4)==='PACK'&&pack.readUInt32BE(4)===2&&pack.readUInt32BE(8)===6,
    'Unexpected exact six-object producer pack');
  const originalBytes=gunzipSync(parts.prior,{maxOutputLength:512000});
  const payloadBytes=gunzipSync(parts.revised,{maxOutputLength:512000});
  assert.ok(typeof scratchParent==='string'&&isAbsolute(scratchParent)&&typeof builder==='string'&&isAbsolute(builder),
    'Exact frozen Builder and explicit disposable scratch parent are required');
  const cleanEnv={...Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.toUpperCase().startsWith('GIT_'))),
    GIT_NO_LAZY_FETCH:'1',GIT_TERMINAL_PROMPT:'0'};
  const git=(args,env=cleanEnv,input)=>execFileSync('git',['-C',builder,...args],{env,input,windowsHide:true});
  assert.equal(String(git(['rev-parse','HEAD'])).trim(),base,'Wrong frozen baseline Builder');
  assert.equal(String(git(['rev-parse','HEAD^{tree}'])).trim(),'37724a4ae58188243c8482dc97f36ba1cdc39b37');
  const builderObjects=resolve(builder,String(git(['rev-parse','--git-path','objects'])).trim());
  const parent=await realpath(scratchParent);
  const scratch=await mkdtemp(join(parent,'mirage-development-source-'));
  try {
    const own=join(scratch,'objects');await mkdir(own);
    const gitEnvironment={...cleanEnv,GIT_OBJECT_DIRECTORY:own,GIT_ALTERNATE_OBJECT_DIRECTORIES:builderObjects};
    git(['unpack-objects','-q','--strict'],gitEnvironment,pack);
    const body=String(git(['cat-file','commit',revision],gitEnvironment));
    assert.equal(body,"tree 7b95845c5297a679997d66f8cb928f99318ce299\nparent adcdef7351e4c18a0129c50624cad4f7889e828b\nauthor Mythwrought Builder <builder@mythwrought.invalid> 0 +0000\ncommitter Mythwrought Builder <builder@mythwrought.invalid> 0 +0000\n\nAlpha Mirage fireplace omission\n",'Unexpected producer commit metadata');
    const objectIds=String(git(['rev-list','--objects',revision,'^'+base],gitEnvironment)).trim()
      .split(/\r?\n/).map(line=>line.split(' ')[0]);
    assert.deepEqual([...objectIds].sort(),[...m.objects].sort(),'Packed producer inventory differs from exact one-file revision');
    const verified=await inspectMirageAlphaAdjunct({root,adjunctBytes:parts.sourceAdjunct,expectedSha256:m.parts.sourceAdjunct.sha256,
      originalBytes,payloadBytes,producerRepo:builder,gitEnvironment});
    const source=verified.effectiveSource(id);
    const {producer}=JSON.parse(parts.sourceAdjunct);
    // Compile the two source snapshots, using only exact Git bytes. The other
    // 14 authored originals in the shared Wave3 producer must remain identical.
    const compilerFiles=['m2-housing-wave3.mjs','m2-originals.mjs','legacy-schema.mjs'];
    const compile=async(commit,name)=>{
      const subdir=join(scratch,name);await mkdir(subdir);
      for(const file of compilerFiles)await writeFile(join(subdir,file),
        git(['show',commit+':src/building-pool/roadmap-1a/'+file],gitEnvironment),{flag:'wx'});
      const {getM2HousingWave3}=await import(pathToFileURL(join(subdir,compilerFiles[0])));
      return getM2HousingWave3();
    };
    const [before,after]=await Promise.all([compile(base,'compiled-base'),compile(revision,'compiled-revised')]);
    assert.deepEqual([before.length,after.length],[15,15]);
    assert.deepEqual(before.filter(row=>row.id!==id),after.filter(row=>row.id!==id),'Sibling Builder payload changed');
    assert.equal(sha(JSON.stringify(before.find(row=>row.id===id))),sha(originalBytes),'Baseline compiler payload changed');
    assert.equal(sha(JSON.stringify(after.find(row=>row.id===id))),sha(payloadBytes),'Revised compiler payload changed');
    const read=createBoundedBuildingSource({schema:'mythwrought.bounded-builder-source.v1',builderHead:revision,builderTree:producer.tree,
      records:[{...source,bytes:payloadBytes.length}]},{expectedBuilderHead:revision,readBytes:async()=>payloadBytes});
    const blueprint=await read({...source,sourceSelection:'bounded'});
    const opened=Object.freeze({schema:'mythwrought.development-mirage-source-resolution.v1',grantsAuthority:false,
      canonicalId:id,sourceVersion:source.version,previousVersion:source.previousVersion,placementContractSha256:source.placementContractSha256,
      producer,productionSelections:verified.productionSelections,counts:verified.counts,receiptReviewScope:slot,
      authoredSiblingsUnchanged:14,adjunctSha256:verified.adjunctSha256,bundleSha256:expectedBundleSha256,blueprint});
    openedDevelopmentSources.add(opened);
    return opened;
  } finally {
    const target=await realpath(scratch), path=relative(parent,target);
    // Remove only this reader's freshly created immediate scratch directory.
    assert.ok(path.startsWith('mirage-development-source-')&&!path.includes(sep)&&!isAbsolute(path));
    await rm(target,{recursive:true,force:false});
  }
}

if(process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))){
  const [mode,builder,scratchParent,expectedBundleSha256,...extra]=process.argv.slice(2);
  assert.equal(extra.length,0);
  const {blueprint,...output}=await openFrozenMirageDevelopmentSource({mode,root:new URL('../../',import.meta.url),
    builder,scratchParent,expectedBundleSha256});
  console.log(JSON.stringify({...output,authoredPlacements:blueprint.placements.length},null,2));
}
