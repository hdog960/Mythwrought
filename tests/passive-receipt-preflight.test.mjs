import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile,mkdtemp,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,basename,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {passiveEvidenceProfile,preflightPassiveStops} from '../tools/civilization/passive-evidence-profile.mjs';

const path='docs/developer-checkpoints/evidence/2026-12-22/mossglass-forest-villages-258';
const version='f5a79625e042728bd735bbc61ad4e9de5208910de662410696654febef817fbd';
const original=path+'/artifacts/'+version;
const source=JSON.parse(await readFile(original));
const request=path+'/site-1/request.json',digest=b=>createHash('sha256').update(b).digest('hex');

test('real Mossglass completed route enters its receipt room; all six supplemental obligations stay distinct',async ()=>{
 const start=performance.now();
 const profile=passiveEvidenceProfile(source,'frozen-builder');
 const plan=preflightPassiveStops(source,profile,[]);
 const elapsed=performance.now()-start;
 const report=JSON.parse(await readFile(path+'/site-1/report.json'));
 const witness=JSON.parse(await readFile(path+'/site-1/supplemental-interior-native.json'));
 assert.deepEqual(plan.requireSupplementalStockNativeInterior,witness.openings.map(({from,to,at})=>({from,to,at})));
 assert.equal(plan.receiptRoom,'intake');
 assert.equal(plan.browserInteriorPortals.length,0);
 const local=report.route.at(-1).map((v,i)=>v-report.plot.origin[i]);
 assert.doesNotThrow(()=>preflightPassiveStops(source,profile,[local]));
 assert.throws(()=>preflightPassiveStops(source,profile,[[10.5,1,24.5]]),/receipt room/);
 assert.throws(()=>passiveEvidenceProfile({...source,portals:source.portals.map(p=>({...p,opening:'passage'}))},'frozen-builder'),/receipt profile/);
 console.log('Compiled actual source obligations in '+elapsed.toFixed(2)+' ms');
});

test('actual passive CLI refuses bad manifest and wrong room before reserving a native output',async t=>{
 const parent=tmpdir(),root=await mkdtemp(join(parent,'passive-preflight-test-'));
 t.after(async()=>{assert(dirname(root)===parent&&basename(root).startsWith('passive-preflight-test-'));await rm(root,{recursive:true,force:true});});
 const pin=digest(await readFile(request)),good=digest(await readFile('nonblock-stage-assets.json'));
 for(const [name,seal,stops,reason] of [['seal','0'.repeat(64),'[]',/Wrong frozen cache manifest/],
  ['room',good,'[[10.5,1,24.5]]',/receipt room/]]){
  const out=join(root,name);
  assert.throws(()=>execFileSync(process.execPath,['tools/civilization/run-passive-prestige-trial.mjs','--discover',request,pin,out,original,version,seal,stops],
   {encoding:'utf8'}),e=>e.status===1&&reason.test(e.stdout));
  await assert.rejects(access(out),{code:'ENOENT'});
  const timing=JSON.parse(await readFile(out+'.timing.json'));
  assert.equal(timing.phase,'receipt-preflight');assert(!Object.hasOwn(timing.ms,'native'));
 }
});
import {deepPassiveInteriorPath} from '../tools/civilization/observe-deep-passive-interior.mjs';
import {finishBoundPassiveTrials} from '../tools/civilization/finish-bound-passive-trials.mjs';
import {writeFile} from 'node:fs/promises';

test('deep fixture compiles an actual authored adjacent route with all six portals; unreachable target refuses',()=>{
 const {path:cells,openings}=deepPassiveInteriorPath(source);
 assert.equal(openings.length,6);
 const keys=new Set(cells.map(p=>p.join()));
 assert(openings.every(p=>keys.has(p.at.join())));
 assert(cells.slice(1).every(([x,y,z],i)=>Math.abs(x-cells[i][0])+Math.abs(z-cells[i][2])===1&&y===cells[i][1]));
 const end=openings.at(-1).at;
 const refuse={...source,walkable:source.walkable.filter(p=>p.join()!==end.join())};
 assert.throws(()=>deepPassiveInteriorPath(refuse));
});

test('automatic handoff with incomplete physical evidence is held without a stock assessment or owner-ready marker',async t=>{
 const parent=tmpdir(),root=await mkdtemp(join(parent,'passive-preflight-await-'));
 t.after(async()=>{assert(dirname(root)===parent&&basename(root).startsWith('passive-preflight-await-'));await rm(root,{recursive:true,force:true});});
 const ticket=JSON.stringify({obligations:{requireSupplementalStockNativeInterior:[{at:[10,1,13]}]}}), ticketFile=join(root,'ticket.json');
 const ticketSha256=digest(ticket),planFile=join(root,'plan.json'),trial=join(root,'first');
 const plan=JSON.stringify({schema:'mythwrought.passive-ticket-trial-plan.v1',ticketSha256,trials:[trial,join(root,'second')],
  draftDirectory:join(root,'draft')});
 await writeFile(ticketFile,ticket);await writeFile(planFile,plan);
 assert.deepEqual(await finishBoundPassiveTrials({planFile,planSha256:digest(plan),ticketFile,ticketSha256,trial,slot:0}),
  {state:'awaiting-proof',slot:0,file:'plan/admission-native-deposit.json'});
 await assert.rejects(access(join(root,'draft.admission-started')),{code:'ENOENT'});
});
