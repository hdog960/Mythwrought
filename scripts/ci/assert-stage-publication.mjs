/** Mandatory pre-publication guard: run after staging and again against the
 * exact committed tree before remote publication. Never generates or repairs. */
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildStageCacheManifest,assertSealedStageShell} from './build-stage-cache-manifest.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function gitBlobIdentity(bytes,format='sha1'){
 if(!Buffer.isBuffer(bytes)||!['sha1','sha256'].includes(format))throw Error('Invalid Git exact blob identity');
 return createHash(format).update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
}
function parseEntries(raw,tree){
 const map=new Map();for(const row of raw.toString('utf8').split('\0').filter(Boolean)){
  const split=row.indexOf('\t'),info=row.slice(0,split).split(' '),p=row.slice(split+1);
  if(split<0||map.has(p)||!tree&&info[2]!=='0')throw Error('Unmerged publication entry: '+p);
  map.set(p,info[0]==='100644'||info[0]==='100755'?(tree?info[2]:info[1]):null);
 }return map;
}
export async function assertStagePublication(root,{tree=null}={}){
 root=resolve(root);const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:64*1024*1024});
 const format=git('rev-parse','--show-object-format').toString().trim();if(!['sha1','sha256'].includes(format))throw Error('Unknown Git object format');
 // Use an exact immutable tree hash only, not an arbitrary rev/path argument.
 const treeId=tree===null?null:git('rev-parse','--verify',tree+'^{tree}').toString().trim();
 const output=treeId?git('ls-tree','-r','-z','--full-tree',treeId):git('ls-files','--stage','-z');
 const tracked=parseEntries(output,Boolean(treeId));
 const manifestBytes=await readFile(resolve(root,'nonblock-stage-assets.json')),manifest=JSON.parse(manifestBytes);
 const built=await buildStageCacheManifest(root); // existing semantic pin-map and import closure: read-only
 if(JSON.stringify(built,null,2)+'\n'!==manifestBytes.toString('utf8'))throw Error('Stage cache manifest is stale');
 const exact=new Map(),shellFiles=new Set(['index.html','sw-m5.js','sw-nonblock-stage.js','src/app-update.mjs','recover.html']),check=async(p)=>{
  let bytes=exact.get(p);if(!bytes){bytes=await readFile(resolve(root,p));if(shellFiles.has(p))exact.set(p,bytes);}
  if(tracked.get(p)!==gitBlobIdentity(bytes,format))throw Error('Publication Git '+(treeId?'tree':'index')+' omits or differs from sealed asset: '+p);
  return bytes;
 };
 await check('nonblock-stage-assets.json');
 // All manifest assets, not just changed files: staged bytes must be the exact
 // bytes reviewed by the generator. A recomputed manifest without adding its
 // generated index, worker, or newly imported module now refuses before push.
 for(const [name,pin] of Object.entries(manifest.assets)){
  const p=name==='./'?'index.html':name.slice(2),bytes=await check(p);
  if(sha(bytes)!==pin)throw Error('Publication asset differs from manifest: '+name);
 }
 const shell=assertSealedStageShell(manifest,p=>exact.get(p==='./'?'index.html':p.slice(2)));
 return {ok:true,mode:treeId?'tree':'index',tree:treeId,manifestSha256:sha(manifestBytes),...shell};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const args=process.argv.slice(2);if(args.length!==0&&!(args.length===2&&args[0]==='--tree'&&/^(?:HEAD|[a-f0-9]{40}|[a-f0-9]{64})$/.test(args[1])))throw Error('Usage: node scripts/ci/assert-stage-publication.mjs [--tree HEAD|exact commit]');
 console.log(JSON.stringify(await assertStagePublication(process.cwd(),{tree:args[1]??null})));
}
