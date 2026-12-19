import {readFile,realpath,stat} from 'node:fs/promises';
import {dirname,resolve,relative,isAbsolute,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {verifyPairedPrestigeEvidence} from './verify-paired-prestige.mjs';
const sha = b=>createHash('sha256').update(b).digest('hex');
const maxBytes=8388608;
const [path,expectedManifestSha256,...extra]=process.argv.slice(2);
if(!path||extra.length||!/^[a-f0-9]{64}$/.test(expectedManifestSha256??''))
  throw Error('Usage: node run-paired-prestige.mjs BUNDLE/manifest.json TRUSTED_MANIFEST_SHA256');
const manifestPath=await realpath(path);
if((await stat(manifestPath)).size>131072)throw Error('Manifest size limit');
const bytes=await readFile(manifestPath);
if(sha(bytes)!==expectedManifestSha256)throw Error('Manifest digest mismatch');
const expectedDirectory=resolve(dirname(manifestPath),'artifacts');
const directory=await realpath(expectedDirectory);
if(relative(expectedDirectory,directory)!=='')throw Error('Artifact directory must not be redirected');
const readArtifact=async h=>{
  if(!/^[a-f0-9]{64}$/.test(h))throw Error('Invalid artifact digest');
  const loc=await realpath(resolve(directory,h+'.json'));
  const rel=relative(directory,loc);
  if(!rel||isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep))throw Error('Artifact path escapes bundle');
  const info=await stat(loc);
  if(!info.isFile()||info.size>maxBytes)throw Error('Artifact size limit');
  return readFile(loc);
};
console.log(JSON.stringify(await verifyPairedPrestigeEvidence(JSON.parse(bytes),{readArtifact}),null,2));
