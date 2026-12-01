import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildClosure} from './uni-aw-offline-closure.mjs';
const root='uni-s89-isolated',refs={uni:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),aw:'8540637a96455919916bc54a32531982a2790ffb'};
const read=(s,p)=>readFile((s==='aw'?'aw-source/':'')+p),m=await buildClosure({refs,read});
if(!m.completeStatic||m.rows.length!==363)throw Error('unexpected scoped closure');
await mkdir(root,{recursive:true});
for(const r of m.rows){const path=root+'/'+r.source+'/'+r.path;await mkdir(dirname(path),{recursive:true});await writeFile(path,await read(r.source,r.path));}
await copyFile('tests/uni-s89-isolated-worker.js',root+'/worker.js');
await copyFile('tests/age-of-unification-s89-recovery.browser.mjs',root+'/recovery.mjs');
await writeFile(root+'/index.html','<!doctype html><meta charset=utf-8><title>UNI isolated recovery fixture</title><main>Isolated recovery shell</main>');
m.shell=[];for(const path of ['index.html','recovery.mjs']){const b=await readFile(root+'/'+path);m.shell.push({source:'shell',path,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')});}
await writeFile(root+'/manifest.json',JSON.stringify(m));
console.log('S89 package',JSON.stringify({refs,rows:m.rows.length,bytes:m.rows.reduce((n,r)=>n+r.bytes,0),manifestHash:createHash('sha256').update(JSON.stringify(m)).digest('hex')}));
