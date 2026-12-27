import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkPrestigeProfilePath,preflightPrestigeProfileRoot,runInstalledDispatch} from '../tools/civilization/prestige-installed-dispatch.mjs';

for(const [platform,prefix] of [['win32','C:\\'],['win32','\\\\host\\share\\'],['linux','/'],['darwin','/']]){
 test(platform+' '+prefix+' includes the complete generated suffix at 64 and 65 characters',()=>{
  const parent=prefix+'x'.repeat(52-prefix.length);
  assert.equal(checkPrestigeProfilePath(parent,platform).length,64);
  assert.throws(()=>checkPrestigeProfilePath(parent+'x',platform),/65\/64/);
  assert.throws(()=>checkPrestigeProfilePath(platform==='win32'?'C:relative':'relative',platform),/absolute/);
 });
}

test('Linux counts the complete socket path in UTF-8 bytes independently of characters',()=>{
 const parent='/'+'é'.repeat(39);
 assert.equal(checkPrestigeProfilePath(parent,'linux').socketBytes,107);
 assert.throws(()=>checkPrestigeProfilePath(parent+'x','linux'),/108\/107/);
 assert.equal(checkPrestigeProfilePath(parent+'x','darwin').length,53);
});

test('actual TMP, native precedence, canonical root and explicit override before dispatch',t=>{
 const keys=['TMPDIR','TMP','TEMP','MW_PRESTIGE_PROFILE_ROOT'];
 const prior=keys.map(k=>[k,process.env[k]]);
 t.after(()=>{for(const [k,v] of prior)if(v===undefined)delete process.env[k];else process.env[k]=v});
 // Ordinary empty path fixture only. The invalid dispatch has no stage or executable.
 const long=fs.mkdtempSync(path.join(os.tmpdir(),'path-limit-'.repeat(5)));
 t.after(()=>fs.rmdirSync(long));
 const short=path.parse(fs.realpathSync.native(long)).root;
 for(const k of keys)delete process.env[k];
 process.env.TMP=short;
 assert.equal(preflightPrestigeProfileRoot().root,fs.realpathSync.native(short));
 process.env.TMP=long;
 assert.throws(()=>runInstalledDispatch({}),/short existing/);
 const higher=process.platform==='win32'?'TEMP':'TMPDIR';
 process.env[higher]=short;
 assert.equal(preflightPrestigeProfileRoot().root,fs.realpathSync.native(short));
 process.env.MW_PRESTIGE_PROFILE_ROOT=long;
 assert.throws(()=>runInstalledDispatch({}),/short existing/);
 delete process.env[higher];
 process.env.MW_PRESTIGE_PROFILE_ROOT=short;
 assert.equal(preflightPrestigeProfileRoot().root,fs.realpathSync.native(short));
 for(const value of ['','relative',fileURLToPath(import.meta.url),path.join(long,'absent')]){
  process.env.MW_PRESTIGE_PROFILE_ROOT=value;
  assert.throws(()=>preflightPrestigeProfileRoot(),/absolute|directory|ENOENT/);
 }
 assert.deepEqual(fs.readdirSync(long),[]);
});

test('POSIX symlink is measured after resolution, before a launch attempt',{skip:process.platform==='win32'},t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alias-'));
 const alias=path.join(dir,'a'),target=path.join(dir,'x'.repeat(53));
 const prior=process.env.MW_PRESTIGE_PROFILE_ROOT;
 t.after(()=>{
  if(prior===undefined)delete process.env.MW_PRESTIGE_PROFILE_ROOT;else process.env.MW_PRESTIGE_PROFILE_ROOT=prior;
  fs.unlinkSync(alias);fs.rmdirSync(target);fs.rmdirSync(dir);
 });
 fs.mkdirSync(target);fs.symlinkSync(target,alias);
 process.env.MW_PRESTIGE_PROFILE_ROOT=alias;
 assert.throws(()=>runInstalledDispatch({}),/short existing/);
 assert.deepEqual(fs.readdirSync(target),[]);
});
