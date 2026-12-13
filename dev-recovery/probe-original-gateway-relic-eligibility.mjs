import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const [checkout, proofPath] = process.argv.slice(2);
const source = pathToFileURL(`${checkout}/src/`);
const {seed,generator,fit,accepted}=JSON.parse(await readFile(proofPath,'utf8'));
assert.ok(accepted?.witness.surfaceAccess.complete.every(row=>row.outbound.ok&&row.inbound.ok));
const originalModule=new URL('aetherwilds/gateway.mjs?read-original-relic-roll',source);
const hook=registerHooks({load(url,context,nextLoad){
  const result=nextLoad(url,context);
  if(url!==originalModule.href)return result;
  const code=Buffer.from(result.source).toString();
  const threshold=code.match(/^\s*const relic=(gwHash\(.+?\)%10<3);$/m)?.[1];
  assert.ok(threshold,'Original relic calculation changed');
  return {...result,source:code+`\nexport function readOriginalRelicEligibility(seed,site){ return ${threshold}; }\n`};
}});
const {readOriginalRelicEligibility}=await import(originalModule);
hook.deregister();
const relicEligible=readOriginalRelicEligibility(seed,fit.origin);
console.log(JSON.stringify({seed,generator,sourceSite:fit.id,relicEligible}));
const {createAetherwildsArrival}=await import(new URL('world-ascension/aetherwilds-arrival.mjs',source));
const terrain=createAetherwildsArrival(seed,{generator});
const stage=terrain.stageArrival();
console.log(JSON.stringify({seed,generator,sourceSite:fit.id,relicEligible,arrival:terrain.arrival,
  admittedOwners:stage.budget.owners,bytes:stage.batch.reduce((total,mesh)=>total+mesh.vertices.byteLength,0),
  scope:'Original deterministic relic roll and destination owner budgets in a read-only proposal'}));
