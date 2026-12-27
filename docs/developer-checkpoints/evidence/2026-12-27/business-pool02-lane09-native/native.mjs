// Run from the detached game root, with the frozen Builder in ../builder.
// node ../native.mjs KEY NEW_DIRECTORY [ZERO_BASED_SITE_INDEX] [--check]
// --check reopens only archived inputs. It never runs the terrain audit.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const game = path => import(pathToFileURL(resolve(path)));
const { generalStoreSources } = await game('src/civilization/original-general-store.mjs');
const { requireNewAlphaBuilding } = await game('src/civilization/alpha-building-scope.mjs');
const { openVillagePlacementStage, villagePlacementStageScope, consecutiveVillageRoadStages } =
  await game('src/civilization/placement-stage.mjs');
const sha = x => createHash('sha256').update(x).digest('hex');
const hash = x => sha(JSON.stringify(x));
const json = path => JSON.parse(readFileSync(path));
const write = (path, x) => writeFileSync(path, JSON.stringify(x, null, 2) + '\n', { flag: 'wx' });
const audit = 'tools/civilization/audit-original-city-service-terrain.mjs';
const builder = resolve(process.env.BUILDER || '../builder');
const [key,dir,archive,indexText='0',reach='38',cx,cz]=process.argv.slice(2);
const index=Number(indexText),rows=json(archive),output=resolve('../l9-work/native/'+dir);
const input=Array.isArray(rows)?rows[index].input:rows,mode='natural';
const region=input.site.id.split(':').slice(-2).map(Number),generator='mythwrought-world-ascension-v120';
const terrainCenter=cx?[Number(cx),Number(cz)]:[input.site.center[0],input.site.center[2]];
const terrainReach=Number(reach);
const check=false;
const ownerFlags=readFileSync('../l9-work/owner-flags.txt','utf8').trim().split('\n');
const matches=generalStoreSources.filter(s=>s.key===key);
assert.equal(matches.length,1,'Unknown or ambiguous registration '+key);
const [{canonicalId,sourceVersion,placementSha256:placementContractSha256,biome}]=matches;
if(!check)assert.match(canonicalId,/^r2:(jeweler|potion-shop|magic-shop):/);
const source={canonicalId,sourceVersion,placementContractSha256};
requireNewAlphaBuilding(source);
assert.match(placementContractSha256,/^[a-f0-9]{64}$/);

const {x:w,z:d}=matches[0].extents;assert.equal(input.site.biome,biome);
const mountainTreeOrigin = [terrainCenter[0]-Math.floor(w/2),terrainCenter[1]-Math.floor(d/2)];
const bank={...input,source,...(mode==='hill'&&{preflight:{mountainTreeOrigin,allowStockMerchantHill:true}})},bankFile=join(output,'bank.json'),reportFile=join(output,'native-report.json');
const cli=[audit,builder,reportFile,String(bank.seed),generator,region.join(','),canonicalId,'--turn=0',
  '--terrain-reach='+terrainReach,...(terrainCenter?['--terrain-center='+terrainCenter.join(',')]:[]),
  '--village-general-store-bank='+bankFile,'--capture-public-approach-course','--geometry-directory=/workspace/l9-work/pinned',...ownerFlags];
const run={key,index,archive,site:input.site.id,source,bankSha256:sha(JSON.stringify(bank,null,2)+'\n'),
  auditSha256:sha(readFileSync(audit)),node:process.version,cli,timeoutMs:90000};
console.log(JSON.stringify(run));
if(check)process.exit(0);
mkdirSync(dirname(output),{recursive:true});
mkdirSync(output);
write(bankFile,bank);
const started=performance.now();
const result=spawnSync(process.execPath,cli,{stdio:'inherit',timeout:run.timeoutMs,killSignal:'SIGKILL'});
run.elapsedMs=Math.ceil(performance.now()-started);
run.exitCode=result.status;
run.signal=result.signal;
run.error=result.error?.code;
write(join(output,'native-run.json'),run);
if(run.error==='ETIMEDOUT') {
  console.error('Lot timed out. Advance to a fresh site index.');
  process.exit(124);
}
if(result.error)throw result.error;
if(result.status!==0)process.exit(result.status??1);
const report=json(reportFile);
assert.deepEqual(report.site,bank.site);
assert.equal(report.seed,bank.seed);
assert.equal(report.generator,generator);
assert(report.saveUnchanged&&report.results.length===1);
const [row]=report.results;
assert.deepEqual([row.canonicalId,row.sourceVersion],[canonicalId,sourceVersion]);
if(row.state!=='native-placement'){
  console.error('No accepted lot. Advance to a fresh site index.');
  process.exit(2);
}
const {accepted}=row;
assert.equal(accepted.turns,0);assert.equal(accepted.ownerReview.state,'pending-root-reservation');assert.deepEqual(accepted.ownerReview.conflicts,[]);assert.deepEqual(accepted.ownerReview.hints,[]);
assert(accepted.interiors.publicCourse.forward.ok&&accepted.interiors.publicCourse.reverse.ok);
assert(accepted.interiors.nativeWorkday.route.length>0);
const artifact=reportFile+'.'+canonicalId.replaceAll(':','-')+'.general-store.json';
const {placement,paving}=json(artifact),scope=villagePlacementStageScope(placement);
assert.deepEqual([scope.seed,scope.site,scope.generator],[bank.seed,bank.site.id,generator]);
assert(consecutiveVillageRoadStages(placement,paving,scope));
assert.deepEqual([sha(placement),sha(paving)],[accepted.stageSha256,accepted.pavedStageSha256]);
assert.deepEqual(openVillagePlacementStage(placement,scope).stage.plots,
  [{canonicalId,sourceVersion,origin:accepted.origin,turns:0}]);
const pairPath=join(output,'native-pair.json');
renameSync(artifact,pairPath);
console.log(JSON.stringify({site:scope.site,origin:accepted.origin,source,reportSha256:sha(readFileSync(reportFile)),
  pairSha256:sha(readFileSync(pairPath)),elapsedMs:run.elapsedMs}));
