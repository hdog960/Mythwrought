import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {prepareBarracksReviewDirectory} from '../tools/civilization/prepare-source-bound-owner-review.mjs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
// Retained owner artifacts are private input, never committed or inferred from host paths.
const fixture=name=>process.env[name]?pathToFileURL(resolve(process.env[name])+'/'):null;
const dir=fixture('MYTHWROUGHT_BARRACKS_EVIDENCE_DIR');
const builder=process.env.MYTHWROUGHT_PINNED_BUILDER_DIR;
const absent='Explicit private retained evidence inputs not supplied';
test('shared unsigned builder exactly reproduces three held real receipt pins',{skip:dir?false:absent},async()=>{
 const got=await prepareBarracksReviewDirectory(fileURLToPath(dir));
 const prior=JSON.parse(await readFile(new URL('barracks-successor-stock-owner-ready-247.unsigned.json',dir)));
 assert.deepEqual(got.receipts.map(r=>r.sha256),[prior.prefab.receiptSha256,...prior.typedSites.map(r=>r.sha256)]);
 assert.deepEqual(got.receipts.map(r=>r.bytes),[(await readFile(new URL('barracks-successor-prefab.unsigned.json',dir))).toString(),...prior.typedSites.map(r=>JSON.stringify(r.receipt))]);
 assert.deepEqual(got.assessment,prior.dry);
 assert.equal(got.grantsAuthority,false);
 assert.equal(got.writerInvoked,false);
});
test('shared unsigned builder refuses changed same-site report bytes',{skip:dir?false:absent},async()=>{
 await assert.rejects(prepareBarracksReviewDirectory(fileURLToPath(dir),{async read(path){
  const b=await readFile(path);
  return path.endsWith('oakwick-installed.json')?Buffer.concat([b,Buffer.from('\n')]):b;
 }}),/Exact pinned evidence differs: oakwick-installed.json/);
});
import {prepareSnowForgeReviewDirectory} from '../tools/civilization/prepare-source-bound-snow-forge-profile.mjs';
const forgeDir=fixture('MYTHWROUGHT_FORGE_EVIDENCE_DIR');
test('Forge stock source and worker verifiers reproduce the three real prior receipt pins',{skip:forgeDir&&builder?false:absent},async()=>{
 const got=await prepareSnowForgeReviewDirectory(fileURLToPath(forgeDir),{builder});
 const prior=JSON.parse(await readFile(new URL('forge-owner-pins.unsigned.json',forgeDir)));
 assert.deepEqual(got.receipts.map(x=>x.sha256),[prior.prefab,...prior.sites]);
 const exact=await Promise.all(['prefab','site-1','site-2'].map(name=>readFile(new URL('forge-owner-'+name+'.unsigned.json',forgeDir))));
 assert.deepEqual(got.receipts.map(r=>r.bytes),exact.map(b=>b.toString()));assert.equal(got.grantsAuthority,false);assert.equal(got.writerInvoked,false);
});
test('Forge refuses a genuinely different archived site report at the first scope path',{skip:forgeDir&&builder?false:absent},async()=>{
 const foreign=await readFile(new URL('../Mythwrought-Forge-Installed-1525099-DOT/forge-second-1525099-exact-ui/report.json',forgeDir));
 await assert.rejects(prepareSnowForgeReviewDirectory(fileURLToPath(forgeDir),{builder,read:async path=>
  path.includes('forge-first-1525099-exact-ui')?foreign:readFile(path)}),/Exact pinned evidence differs: .*forge-first-1525099-exact-ui/);
});
import {prepareAvalancheReviewDirectory} from '../tools/civilization/prepare-source-bound-avalanche-profile.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const avalDir=fixture('MYTHWROUGHT_AVALANCHE_EVIDENCE_DIR');
test('Avalanche verified aid and recovered actor reproduce three original receipt byte strings',{skip:avalDir&&builder?false:absent},async()=>{
 const got=await prepareAvalancheReviewDirectory(fileURLToPath(avalDir),{builder});
 const inputs=await Promise.all(['prefab','site-1','site-2'].map(name=>readFile(new URL('avalanche-owner-'+name+'.unsigned.json',avalDir))));
 assert.deepEqual(got.receipts.map(r=>r.bytes),inputs.map(b=>b.toString()));
 assert.deepEqual(got.receipts.map(r=>r.sha256),inputs.map(b=>createHash('sha256').update(b).digest('hex')));
 assert.equal(got.grantsAuthority,false);assert.equal(got.writerInvoked,false);
});
test('Avalanche refuses another genuine installed site at the wrong pinned path',{skip:avalDir&&builder?false:absent},async()=>{
 const foreign=readFileSync(new URL('avalanche-south5-browser-a/report.json',avalDir));
 await assert.rejects(prepareAvalancheReviewDirectory(fileURLToPath(avalDir),{builder,read:path=>
  path.includes('avalanche-first-browser-a')&&path.endsWith('report.json')?foreign:readFileSync(path)}),/Expected values to be strictly equal/);
});
