// S87 isolated release closure preflight. No production cache or save writes.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {posix} from 'node:path';
import {init,parse} from 'es-module-lexer';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const safe=p=>typeof p==='string'&&p.startsWith('src/')&&!p.includes('\\')&&!p.includes('?')&&!p.includes('#')&&posix.normalize(p)===p&&!p.split('/').includes('..')&&p.endsWith('.mjs');
export const ROOTS=Object.freeze({
 uni:Object.freeze(['src/age-of-integration/aw-shared-origin-rendering.mjs','src/age-of-integration/aw-material-registry-fence.mjs','src/age-of-integration/aetherwilds-restorable-progression.mjs','src/age-of-integration/restorable-folded-controller.mjs','src/age-of-integration/exclusive-recoverable-terrain-world.mjs','src/age-of-integration/committed-owned-runtime.mjs','src/age-of-integration/audited-owned-runtime-mount.mjs','src/age-of-integration/original-mob-writer-retirement.mjs']),
 aw:Object.freeze(['src/aetherwilds/provider.mjs','src/aetherwilds/composed-world.mjs','src/aetherwilds/material-port.mjs','src/aetherwilds/gateway.mjs','src/aetherwilds/crossing.mjs','src/aetherwilds/native-admission-seventeen.mjs','src/aetherwilds/harvest-sixteen.mjs','src/aetherwilds/folded-primary-fiftyseven.mjs','src/aetherwilds/folded-branch-staging-fiftynine.mjs','src/aetherwilds/folded-sealing-sixtythree.mjs','src/aetherwilds/folded-entrance-boundary-sixtythree.mjs','src/aetherwilds/folded-progression-fiftynine.mjs','src/aetherwilds/puzzles-twentytwo.mjs','src/aetherwilds/puzzle-devices-twentythree.mjs','src/aetherwilds/vertical-wing-fiftyfour.mjs','src/aetherwilds/folded-complete-controller-sixtythree.mjs','src/aetherwilds/folded-shortcut-traversal-sixtyfour.mjs','src/aetherwilds/folded-host-controller-sixtyfour.mjs'])
});
const validPath=p=>typeof p==='string'&&!p.includes('\\')&&!p.includes('?')&&!p.includes('#')&&posix.normalize(p)===p&&!p.startsWith('/')&&!p.split('/').includes('..')&&/\.mjs$/.test(p);
export async function buildClosure({refs,roots=ROOTS,read}){
 if(!sha(refs?.uni)||!sha(refs?.aw)||typeof read!=='function')throw Error('source identity required');
 await init;
 const seen=new Set(),rows=[],unresolved=[],queue=[];
 for(const key of ['uni','aw']){if(!Array.isArray(roots[key])||!roots[key].length||roots[key].some(p=>!safe(p)))throw Error('invalid root');for(const p of roots[key])queue.push([key,p]);}
 for(let cursor=0;cursor<queue.length;cursor++){
  const [key,p]=queue[cursor],id=key+':'+p;if(seen.has(id))continue;seen.add(id);
  if(seen.size>4096)throw Error('closure module limit');
  const bytes=await read(key,p);if(!Buffer.isBuffer(bytes)||bytes.length>8*1024*1024)throw Error('missing or oversized source '+id);
  const [imports]=parse(bytes.toString('utf8'),id),deps=new Set();
  for(const i of imports){
   if(i.d===-2)continue;
   if(typeof i.n!=='string'||!i.n.startsWith('.')){unresolved.push({module:id,kind:i.d===-1?'bare-static':'non-relative-or-dynamic',specifier:i.n??null});continue;}
   const dep=posix.normalize(posix.join(posix.dirname(p),i.n));
   if(!validPath(dep))throw Error('unsafe dependency '+id+' '+i.n);
   deps.add(dep);queue.push([key,dep]);
  }
  rows.push({source:key,path:p,sha256:hash(bytes),bytes:bytes.length,dependencies:[...deps].sort()});
 }
 rows.sort((a,b)=>(a.source+':'+a.path).localeCompare(b.source+':'+b.path,'en'));unresolved.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b),'en'));
 return {schema:1,refs:{...refs},roots,rows,unresolved,completeStatic:unresolved.length===0,productionActivation:false};
}
export async function verifyClosure(manifest,read){
 try{const fresh=await buildClosure({refs:manifest.refs,roots:manifest.roots,read});return JSON.stringify(fresh)===JSON.stringify(manifest)&&fresh.completeStatic;}catch{return false;}
}
export async function readReleaseGap(manifest,root='.'){
 const source=await readFile(root+'/sw-m5.js','utf8'),stage=JSON.parse(await readFile(root+'/nonblock-stage-assets.json','utf8'));
 const release=source.match(/const ASSET_RELEASE='([^']+)'/)?.[1],declared=source.match(/const SOURCE_ASSETS=\[([\s\S]*?)\];/)?.[1];if(!release||!declared)throw Error('original release list missing');
 const paths=new Set([...declared.matchAll(/^\s*"([.]\/[^"]*)",?$/gm)].map(m=>m[1]));
 const present=[],absent=[],stale=[],aw=[];
 for(const row of manifest.rows){const key='./'+row.path;if(row.source==='aw'){aw.push(row.path);continue;}if(!paths.has(key)){absent.push(row.path);continue;}present.push(row.path);if(stage.assets[key]!==row.sha256)stale.push(row.path);}
 return {release,present,absent,stale,aw,productionActivation:false};
}
