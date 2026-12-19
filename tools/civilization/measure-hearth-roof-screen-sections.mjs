import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {createHearthRoofScreen as after} from '../../src/civilization/hearth-materializer.mjs';
const [out] = process.argv.slice(2);
assert.ok(out, 'Supply a fresh benchmark output path');
const base='30565c29276e4e53720b364744a7cdd424dd3ed6';
const rootFile='src/civilization/hearth-materializer.mjs';
const path = new URL('../../' + rootFile, import.meta.url);
const revisionText=execFileSync('git',['show',base+':'+rootFile],{encoding:'utf8'})
 .replace(/(from\s+)(['"])(\.[^'"]+)\2/g,(_m,kind,q,relative)=>kind+q+new URL(relative,path).href+q);
const {createHearthRoofScreen: before}=await import('data:text/javascript;base64,'+Buffer.from(revisionText).toString('base64'));
const version='ad57903327d85ecd67e16185d266051cfd79760ddab05199856f62ca2aa57149';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const payload=gunzipSync(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/temperate-small-inn-v1245-native/' + version + '.json.gz', import.meta.url)));
assert.equal(sha(payload),version);
const blueprint=JSON.parse(payload);
const entry={canonicalId:blueprint.id,sourceVersion:version};
const site={classification:'village'};
const options=[];
for(let y=4;y<=22;y++)for(let x=-32;x<-16;x++)for(let z=-16;z<0;z++)options.push({origin:[x,y,z],turns:0});
async function run(createScreen){
 let loading=0;
 const catalog={async loadBlueprint(id,scope){
  assert.equal(id,entry.canonicalId);
  assert.deepEqual(scope,{version,settlement:site.classification});
  loading++;
  return blueprint;
 }};
 const started=performance.now(), cpu=process.cpuUsage();
 const screen=createScreen(catalog,buildHearthsDoorSuccessor);
 await screen.preparePlot(entry,site);
 const setupMs=performance.now()-started;
 const outcomes=[];
 for(const pose of options)outcomes.push(screen.screenPose(entry,pose));
 const elapsedMs=performance.now()-started;
 const cpuMs=Object.values(process.cpuUsage(cpu)).reduce((sum,x)=>sum+x,0)/1000;
 assert.equal(loading,1);
 const stats={ok:outcomes.filter(x=>x===true).length,section:outcomes.filter(x=>x==='pack3-section-budget').length};
 assert.deepEqual(stats,{ok:52,section:4812});
 return {digest:sha(JSON.stringify(outcomes)),stats,setupMs,elapsedMs,cpuMs};
}
const discarded=[await run(before),await run(after)];assert.equal(discarded[0].digest,discarded[1].digest);
const results={before:[],after:[]};
for(const order of [['before','after'],['after','before'],['before','after']]){
 for(const key of order)results[key].push(await run(key==='before'?before:after));
}
assert.ok(Object.values(results).flat().every(x=>x.digest===discarded[0].digest));
const median=values=>[...values].sort((x,y)=>x-y)[Math.floor(values.length/2)];
const medians=Object.fromEntries(Object.entries(results).map(([key,rows])=>[key,Object.fromEntries(
 ['setupMs','elapsedMs','cpuMs'].map(field=>[field,median(rows.map(row=>row[field]))]))]));
const output={scope:'Equivalent intrinsic original roof placement-screen workloads on one Windows Node process',
 base,version,implementationSha256:sha(await readFile(path)),casesPerExecution:options.length,
 oneFixtureTransfer:1, builderArchiveReads:0, freshScreenPerExecution:true, warmupPairsDiscarded:1,
 outcomeMatch:true,results,medians};
await writeFile(out,JSON.stringify(output,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(output));
