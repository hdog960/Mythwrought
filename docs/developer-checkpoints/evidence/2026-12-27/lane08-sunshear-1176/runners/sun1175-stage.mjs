// In a new scratch copy of the patched project, run node stage.mjs BUILDER OUTPUT NAMES....
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { bindPendingWriterSources } from './tools/civilization/prestige-qualification-flow.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './tools/civilization/write-original-service-production.mjs';
import { originalInventoryInspections as registry } from './src/civilization/original-inventory-inspection.mjs';
const [builder,output,...names]=process.argv.slice(2);
const sha = b => createHash('sha256').update(b).digest('hex');
const area = 'assets/civilization/ordinary-desert-production';
const rows=[];
const inputs=JSON.parse(await readFile('../sun-pins.json'));
const selected=names.map(k=>inputs[k].v);
for(const name of names){
 const path='../sun1168-'+name+'.json',pin=inputs[name].intrinsic;
 const bytes=await readFile(path);
 assert.equal(sha(bytes),pin);
 for(const row of JSON.parse(bytes).results)rows.push({...row,pin});
}
assert.deepEqual(names,['sunshear']);
const roles=registry.filter(r=>selected.includes(r.sourceVersion));
assert.equal(roles.length,selected.length);
for(const role of roles)assert(rows.some(row=>row.canonicalId===role.canonicalId&&row.sourceVersion===role.sourceVersion));
const pending = await bindPendingWriterSources({root:process.cwd(),builder:resolve(builder),entries:roles});
const {builderHead,builderTree} = pending;
const stock = await openOriginalServiceProduction(area,{builderHead,builderTree});
assert.equal(stock.packet.admissions.length,614);
assert.equal(sha(await readFile('src/terrain-mesh-composition.mjs')),'5554e76ca735e0a74a0f8567710bcd95ad19731525cb14049e9e447927f018e2');
assert.equal(sha(await readFile(area+'/production-approvals.json.gz')),'162bfbefcef8e061d6a7be4da5c49fbf9a95937b0c67c4fe0b5b8f0c15b07ccb');
assert(!stock.packet.admissions.some(r=>r.canonicalId===roles[0].canonicalId||r.sourceVersion===roles[0].sourceVersion));
assert.deepEqual(roles[0],JSON.parse(await readFile('../sun-evidence/native/role-source.json')).role);
const prior = JSON.parse(await readFile('nonblock-stage-assets.json'));
const {catalog,geometry,payloads} = pending.prepareTransfer(stock);
const placeholder = 'sha256:'+'0'.repeat(64)+'#pending-installed-run';
const entries = pending.bound.map((entry,i)=>{
 const role=roles.find(r=>r.canonicalId===entry.canonicalId), row=rows.find(r=>r.canonicalId===role.canonicalId && r.sourceVersion===role.sourceVersion);
 assert.equal(row.state,'native-compatible');
 assert.deepEqual(row.placement,entry.placement);
 assert(row.workday.verifiedMovementTicks.every(t=>t>0));
 for(const [key,value] of Object.entries(row.workday.nativeBinding))assert.deepEqual(role[key],value);
 return {...entry,role:role.occupation,classes:[role.settlement],turns:role.turns,native:'sha256:'+row.pin+'#'+role.canonicalId,functional:placeholder,originalVisual:placeholder};
});
await writeOriginalServiceProduction({output:resolve(output),builderHead,builderTree,catalog,packet:stock.packet,geometry,payloads,candidateOnly:true,entries});
assert.equal(JSON.parse(await readFile(resolve(output,'decision.json'))).status,'pending-canonical-review');
await cp(resolve(output),area,{recursive:true});
const release = (await readFile('src/app-update.mjs','utf8')).match(/GAME_RELEASE='([^']+)'/)[1];
for (const f of ['sw-m5.js','sw-nonblock-stage.js']){
 const src = (await readFile(f,'utf8')).replaceAll(release,'20261227-private-sun1175-'+sha(JSON.stringify(roles)).slice(0,10))
 .replace(prior.version,prior.version.replace(/\d+$/,v=>String(Number(v)+1)));
 await writeFile(f,src);
}
for(const args of [[],['--check']])execFileSync(process.execPath,['scripts/ci/build-stage-cache-manifest.mjs',...args],{stdio:'inherit'});
console.log(sha(await readFile('nonblock-stage-assets.json')));
