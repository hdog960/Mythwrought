import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=resolve(process.argv[2]);
const base='de5e77f7df5e399feb91059457849047a14df86e';
const frontier='433491938147a485115b0674dbfcc90d76ed3a61';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'});
const patch=fileURLToPath(new URL('./archipelago-mount-rehearsal.patch',import.meta.url));
assert.equal(git('rev-parse','HEAD').trim(),base);
assert.match(git('status','--porcelain=v1','--branch').trim(),/^## HEAD \(no branch\)$/);
git('apply','--unidiff-zero','--check',patch);

for(const module of ['frontier-archipelago.mjs','frontier-archipelago-catalog.mjs']){
  const path='src/veilreach-expansion/'+module;
  let source=git('show',frontier+':'+path);
  if(module==='frontier-archipelago.mjs'){
    for(const [before,after] of [
      ["import {openGleamstepLensSource} from './needlewatch-source.mjs';\n",''],
      ['seed,natural,id,allowSite=()=>true){','seed,natural,id,prior,allowSite=()=>true){'],
      ['  const prior=openGleamstepLensSource(seed,natural,allowSite);\n','']
    ]){
      assert.ok(source.includes(before),before);
      source=source.replace(before,after);
    }
  }
  await writeFile(resolve(root,path),source,{flag:'wx'});
}
git('apply','--unidiff-zero',patch);
const {buildStageCacheManifest}=await import(pathToFileURL(resolve(root,'scripts/ci/build-stage-cache-manifest.mjs')));
await buildStageCacheManifest(root,{updatePins:true});
