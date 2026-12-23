import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {buildStageCacheManifest} from '../../scripts/ci/build-stage-cache-manifest.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const digest=/^[a-f0-9]{64}$/;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const keys=['scope','original','pose','beforeSha256','planSha256','hostInputsSha256'];
const phases=['indexed-staging','section-resident'];
const valid=f=>f&&phases.includes(f.phase)&&Number.isSafeInteger(f.bytes)&&Number.isSafeInteger(f.cap)&&f.cap>0&&f.bytes>f.cap&&
  digest.test(f.hostInputsSha256??'')&&f.scope&&Number.isSafeInteger(f.scope.seed)&&typeof f.scope.site==='string'&&typeof f.scope.generator==='string'&&digest.test(f.original?.sourceVersion??'')&&typeof f.original?.canonicalId==='string'&&Array.isArray(f.pose?.origin)&&f.pose.origin.length===3&&f.pose.origin.every(Number.isSafeInteger)&&[0,1,2,3].includes(f.pose.turns)&&typeof f.sectionKey==='string'&&/^sky:-?\d+,-?\d+,\d+$/.test(f.sectionKey)&&digest.test(f.planSha256??'')&&digest.test(f.beforeSha256??'');

// Entire actual stock offline runtime manifest, verified against installed bytes.
// A changed asset or runtime Node version conservatively invalidates reuse.
export async function exactRendererClosure(root=process.cwd()){
  const manifest=await buildStageCacheManifest(root);
  const stored=JSON.parse(await readFile(resolve(root,'nonblock-stage-assets.json'),'utf8'));
  if(!same(manifest,stored))return null;
  const hostPaths=['tools/civilization/prepare-initial-prestige.mjs','tools/civilization/prepare-initial-prestige-worker.mjs','tools/civilization/prestige-lot-supervisor.mjs','tools/civilization/plan-initial-prestige-frontage.mjs','tools/civilization/render-failure-evidence.mjs','tools/civilization/pinned-builder-sources.mjs'];
  const host=await Promise.all(hostPaths.map(async p=>[p,sha(await readFile(resolve(root,p)))]));
  return sha(JSON.stringify({version:manifest.version,assets:manifest.assets,host,node:process.version}));
}

export function sealRenderFailure(raw,closureSha256){
  if(!digest.test(closureSha256??'')||!valid(raw))return null;
  return {schema:'mythwrought.prestige-render-refusal.v1',...raw,rendererClosureSha256:closureSha256,advisoryOnly:false,catalogAuthority:false,placementAuthority:false};
}

export function matchesRenderFailure(witness,expected,closureSha256){
  return valid(witness)&&witness.schema==='mythwrought.prestige-render-refusal.v1'&&
    witness.advisoryOnly===false&&witness.catalogAuthority===false&&witness.placementAuthority===false&&
    digest.test(closureSha256??'')&&witness.rendererClosureSha256===closureSha256&&keys.every(k=>same(witness[k],expected[k]));
}

export async function readPriorRenderFailure(path,pin){
  const bytes=await readFile(path);if(!digest.test(pin??'')||sha(bytes)!==pin)return null;
  const parsed=JSON.parse(bytes);return parsed.schema==='mythwrought.prestige-render-refusal.v1'?parsed:null;
}
