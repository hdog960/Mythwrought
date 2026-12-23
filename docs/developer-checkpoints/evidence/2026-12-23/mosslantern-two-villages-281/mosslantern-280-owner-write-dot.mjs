import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {join} from 'node:path';import {execFileSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
const root=process.cwd(),w=process.env.MOSSLANTERN,dir='assets/civilization/ordinary-desert-production',builder=process.env.BUILDER;
const sha=b=>createHash('sha256').update(b).digest('hex'),load=p=>import(pathToFileURL(join(root,p)).href);
const {prepare}=await load('tools/civilization/prepublish-prestige.mjs'),{bindPendingWriterSources}=await load('tools/civilization/prestige-qualification-flow.mjs'),{openOriginalServiceProduction,writeQualifiedOriginalServiceProduction}=await load('tools/civilization/write-original-service-production.mjs');
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),'0fc14153b882589c5201cd667400a1830e0673d3');
const {entry,prefab,sites,plan,files,result}=await prepare({indexFile:join(w,'packet/index.json'),indexPin:process.env.MOSSLANTERN_INDEX_PIN});
assert.equal(result.status,'needs-independent-owner-review');assert.equal(plan.prior.count,280);assert.equal(entry.canonicalId,'r1:house:enchanted-forest:medium:014');assert.equal(entry.sourceVersion,'020581a380dcee4494138db912448a84d9ab751eabd571113de0d4ded3997303');assert.equal(sites.length,2);assert.equal(new Set(sites.map(s=>s.scope.seed)).size,2);
const original=await load(dir+'/residential-receiving.mjs'),next=await import(pathToFileURL(join(w,'packet/residential-receiving.mjs')).href);
assert.deepEqual(next.templates.filter(x=>x.house!==entry.canonicalId),original.templates);assert.equal(next.templates.filter(x=>x.house===entry.canonicalId).length,2);
const {builderHead,builderTree,approvalsSha256}=await bindPendingWriterSources({root,builder,entries:[entry]});assert.equal(approvalsSha256,plan.approvals);
const ports=await openOriginalServiceProduction(dir,{builderHead,builderTree});assert.equal(ports.packet.admissions.length,280);assert(!ports.packet.admissions.some(r=>r.canonicalId===entry.canonicalId));
const artifact=async pin=>{const b=files.get(pin)??await readFile(join(w,'packet/review/artifacts',pin));assert.equal(sha(b),pin);return b;};
const writer=await writeQualifiedOriginalServiceProduction({...ports,output:join(w,'qualified-writer'),builderHead,builderTree,expectedApprovalSha256:approvalsSha256,pendingBuilder:builder,root,reviewedEntries:[{entry,prefab,sites,expectedScopes:sites.map(s=>s.scope),readResidentialArtifact:artifact}]});
console.log(JSON.stringify(writer));

