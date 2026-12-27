// Read-only owner round trip with no game or browser launches.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=f=>import(pathToFileURL(resolve(process.argv[2],'src',f+'.mjs')));
const {MAX_VILLAGE_PLACEMENT_STAGE_LENGTH:max,encodeVillagePlacementStage:encode,
 openVillagePlacementStage:open,consecutiveVillageRoadStages:consecutive}=await load('civilization/placement-stage');

const read=f=>JSON.parse(readFileSync(f)),eq=assert.deepEqual;
const sha=b=>createHash('sha256').update(b).digest('hex');
const batch=read('batch.json');
eq(max,2097152);
const cache=new Map();
for(const {key,receipt,scope} of batch.rows) {
 if(!receipt)continue;
 const dir='sites/'+key+'/';
 const {bank}=read(dir+'request.json');
 eq(bank.path,'docs/developer-checkpoints/evidence/2026-12-24/snowbarley-grain-job-ready/native-pair.json');
 if(!cache.has(bank.path))cache.set(bank.path,execFileSync('git',['-C',process.argv[2],'show',batch.development+':'+bank.path],{maxBuffer:1<<24}));
 const bytes=cache.get(bank.path);
 eq(sha(bytes),bank.sha256);
 const prior=JSON.parse(bytes);
 const source=open(prior.placement,prior.scope).stage.before;
 eq(sha(JSON.stringify(source)),bank.beforeSha256);
 const {placement,paving}=read(dir+'pair.json');
 assert(placement.length<=max && paving.length<=max);
 const old=open(placement,scope).stage,road=open(paving,scope).stage;
 eq(old.before,source);
 eq(old.staged,road.before);
 eq(encode({...old,plans:old.plots}),placement);
 eq(encode({...road,plans:road.plots}),paving);
 eq(open(paving,{...scope,site:prior.scope.site}).state,'foreign-stage');
 assert(!consecutive(prior.placement,paving,scope));
 console.log(key,placement.length,paving.length,'format',JSON.parse(paving).version,'exact owners and stage bytes');
}
