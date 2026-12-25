// Detached candidate-only catalogue for one pending Village shop. Grants nothing: the stock writer runs with candidateOnly.
// node private-candidate.mjs ROOT BUILDER OUT SOURCE_ID SITE_REPORT PAIR
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const [root,builder,output,canonicalId,reportFile,pairFile]=process.argv.slice(2),load=p=>import(pathToFileURL(resolve(root,p))),sha=b=>createHash('sha256').update(b).digest('hex');
process.chdir(root);
const {bindPendingWriterSources}=await load('tools/civilization/prestige-qualification-flow.mjs'),{openOriginalServiceProduction,writeOriginalServiceProduction}=await load('tools/civilization/write-original-service-production.mjs');
const {generalStoreSources}=await load('src/civilization/original-general-store.mjs'),source=generalStoreSources.find(s=>s.canonicalId===canonicalId);assert(source);
const report=await readFile(reportFile),pair=await readFile(pairFile),row=JSON.parse(report).results.find(r=>r.canonicalId===canonicalId);
assert.equal(row.state,'native-placement');assert.equal(row.sourceVersion,source.sourceVersion);assert.equal(sha(JSON.parse(pair).paving),row.accepted.pavedStageSha256);
const pending=await bindPendingWriterSources({root,builder,entries:[{canonicalId,sourceVersion:source.sourceVersion}]}),{builderHead,builderTree}=pending,[bound]=pending.bound;
const ports=await openOriginalServiceProduction(resolve(root,'assets/civilization/ordinary-desert-production'),{builderHead,builderTree}),transfer=pending.prepareTransfer(ports);
const ref=pin=>'sha256:'+pin+'#'+canonicalId;
const result=await writeOriginalServiceProduction({...ports,...transfer,output:resolve(output),builderHead,builderTree,candidateOnly:true,entries:[{...bound,classes:['village'],role:source.worker?.occupation??'shopkeeper',
  native:ref(sha(report)),originalVisual:ref(sha(report)),functional:ref(sha(report)),placementReceipt:ref(sha(pair))}]});
console.log(JSON.stringify({candidateOnly:true,admitted:false,canonicalId,...result}));
