// Negative controls only. No reports, acceptance or saves. Run from patched repo.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(resolve('package.json'))('playwright');
const load=p=>import(pathToFileURL(resolve(p+'.mjs')));
const {villageBakeries}=await load('src/civilization/original-village-bakeries');
const {trackShopPlayer}=await load('tools/civilization/shop-survival');
const {waitForDuty,checkCustomer}=await load('tools/civilization/bakery-duty-watch');
const origin=[-433,13,237],seed=27051,region=[-1,0],at=p=>p.map((v,i)=>v+origin[i]);
const row=villageBakeries.find(r=>r.key==='slatecrust'),scope={seed,site:'civ:surface-v1:27051:-1:0'};
const id=scope.site+':slatecrust:baker',tile=at(row.publicCourse.at(-2));
const options={phase:'refill-away',scope,id,tile,intents:row.intents,publicShift:row.publicShift,cycle:2,off:true,
  route:row.route.map(p=>at(p).map((v,i)=>v+(i===1?0:.5)))};
const reported={status:'CREATURE ENCOUNTER — returned safely to spawn',player:[.5,7,.5],
  worker:{intent:'return-to-oven',actor:{state:'dormant',position:[-409.725,15,260.5]},completedCycles:1}};
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost').pathname;
  if(url==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end('<div id="status"></div><canvas id="scene" data-rendered-frames="1"></canvas>');
  if(/^\/(?:src\/[\w./-]+|tests\/mobs\/fixture)\.mjs$/.test(url)&&!url.includes('..')){
    try{const body=await readFile('.'+url);return res.writeHead(200,{'Content-Type':'text/javascript'}).end(body);}catch{}
  }
  res.writeHead(404).end();
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const results={kind:'negative controls only',installedProof:false,seed,origin,region,canonicalId:row.canonicalId,
  source:'Root supplied terminal fields. No raw failed B report. All remaining world and service fields are test inputs.',
  reported,priorSeconds:{firstShift:134,threePaid:150.7,refillTimeout:900}};
let browser;
async function rejection(label,task,reason){
  const t=performance.now();
  try{await task();}catch(e){
    assert.equal(e.dutyRefusal?.reason,reason,e.stack);
    assert.equal(e.dutyRefusal.reusable,false);
    results[label]={wallMs:Math.round(performance.now()-t),...e.dutyRefusal};
    return;
  }
  assert.fail('unexpected completion');
}
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',headless:true});
  results.chromium=browser.version();
  const url='http://127.0.0.1:'+server.address().port+'/';
  async function control(dormant){
    const p=await browser.newPage();
    await p.goto(url);
    await p.evaluate(({tile,id,reported,seed,dormant})=>{
      const [x,feet,z]=dormant?[tile[0]+.5,tile[1],tile[2]+.5]:reported.player;
      window.__mythwroughtTest={m5ObservedPose:()=>({x,feet,z,seed,creative:false,onGround:true}),mobStatus:()=>({health:100}),
        ordinaryVillageWorkday:()=>({...reported.worker,id,registrationRevision:1,placementRevision:1}),
        ordinaryVillageAcceptance:()=>({tradeAvailable:false}),ordinarySettlementStatus:()=>({saveLease:true})};
    },{tile,id,reported,seed,dormant});
    const h=await p.evaluateHandle(trackShopPlayer);
    if(!dormant)await p.evaluate(text=>{
      const node=document.querySelector('#status');
      node.textContent=text;
      node.textContent='another status';
    },reported.status);
    await rejection(dormant?'continuousDormancy':'transientMessage',()=>waitForDuty(h,options,900000),
      dormant?'worker-dormant':'player-respawn');
    await p.close();
  }
  async function combat(){
    const p=await browser.newPage();
    await p.goto(url);
    await p.evaluate(async()=>{
      const {arena}=await import('/tests/mobs/fixture.mjs');
      const {createLiveMobSession}=await import('/src/mobs/live-game.mjs');
      const feet=[-1.3,-34,.5],hits=[];
      const session=createLiveMobSession({world:arena(),seed:179,resident:()=>true,biomeAt:()=>'cave',skyAt:()=>.4,caveAt:()=>true,
        playerAt:()=>feet,storage:{getItem:()=>null,setItem(){throw Error('unexpected write');}},onPlayerDamage:e=>hits.push(e)});
      window.__mythwroughtTest={mobStatus:()=>session.status(),m5ObservedPose:()=>({x:feet[0],feet:feet[1],z:feet[2],seed:179,creative:false,onGround:true})};
      window.arenaTest={session,hits};
    });
    const h=await p.evaluateHandle(trackShopPlayer);
    await p.evaluate(()=>{
      const {session}=window.arenaTest;
      if(!session.engine.spawn('goblin',[-2.5,-34,.5]))throw Error('arena spawn failed');
      let last=performance.now();
      function tick(){
        const now=performance.now();
        session.advance(Math.min(.035,(now-last)/1000));
        last=now;
        if(!window.arenaTest.hits.length)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    await p.waitForFunction(()=>window.arenaTest.hits.length>0,null,{timeout:10000});
    results.actualArenaHit=await p.evaluate(()=>window.arenaTest.hits[0]);
    await rejection('arenaResponse',()=>checkCustomer(h,179,'stock-combat-control'),'player-health-loss');
    assert.equal(results.arenaResponse.sample.health,results.actualArenaHit.health);
    await p.close();
  }
  await Promise.all([control(true),control(false),combat()]);
  console.log(JSON.stringify(results,null,2));
}finally{
  await browser?.close();
  server.close();
}
