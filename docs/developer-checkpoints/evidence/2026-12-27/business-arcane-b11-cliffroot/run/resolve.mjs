import {readFileSync,existsSync,mkdirSync,linkSync,writeFileSync,statSync} from 'node:fs';
import {dirname,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const {W,S}=process.env, read=f=>readFileSync(f),sha=f=>createHash('sha256').update(read(f)).digest('hex');
const {planInstalledDispatch}=await import(S+'/tools/civilization/prestige-installed-dispatch.mjs');
const config=JSON.parse(read(W+'/dispatch.json')),assets=JSON.parse(read('nonblock-stage-assets.json')).assets;
const aliases={},required='src/civilization/ordinary-single-shop-health.mjs';
assert(read(config.runner).toString().includes('.includes("import(\'./civilization/ordinary-single-shop-health.mjs\')")'));
for(let i=0;i<512;i++){
 try{
  const dep=planInstalledDispatch(config);
  for(const [p,f] of Object.entries(aliases))assert(dep.pins[p]===assets['./'+f]&&sha(p)===sha(f)&&statSync(p).ino===statSync(f).ino);
  writeFileSync(W+'/aliases.json',JSON.stringify(aliases,null,2)+'\n');console.log('probe paths',Object.keys(aliases).length);break;
 }catch(e){
  if(e.code!=='ENOENT'||!e.path.startsWith(S+'/tests/'))throw e;
  const file=relative(S,e.path),from=file.replace(/^tests\//,'src/');
  assert(!existsSync(file)&&existsSync(from)&&!file.includes('..'));
  if(statSync(from).isDirectory()){mkdirSync(file);continue;}
  assert(!Object.keys(aliases).length?from===required:true);
  assert(sha(from)===assets['./'+from],from);
  linkSync(from,file);aliases[file]=from;
 }
}
