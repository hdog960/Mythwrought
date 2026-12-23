import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {extname, resolve, sep} from 'node:path';

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = process.cwd();
const server = createServer(async (request,response) => {
  const path = resolve(root,'.'+new URL(request.url,'http://localhost').pathname);
  if (!path.startsWith(root+sep)) {response.writeHead(403).end();return;}
  try {
    const body = await readFile(path);
    response.writeHead(200,{'Content-Type':extname(path)==='.mjs'?'text/javascript':'text/html'}).end(body);
  } catch {response.writeHead(404).end();}
});
await new Promise((resolve,reject) => {
  server.once('error',reject);
  server.listen(0,'127.0.0.1',resolve);
});
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH??'/usr/bin/chromium',
    headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,
    isMobile:true,hasTouch:true});
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  const url = 'http://127.0.0.1:'+server.address().port+'/tests/duplicative-rpg-fixture/index.html?manual=1';
  await page.goto(url);
  await page.waitForFunction(() => window.temporalFixture, null, {timeout:20000});
  const initial = await page.evaluate(() => temporalFixture.report());
  assert.equal(initial.stats.materializedColumns,9);
  assert.ok(initial.drawInfo.vertices>0);

  await page.evaluate(() => temporalFixture.advance(600000));
  await page.locator('#mine').tap();
  const target = await page.evaluate(() => {
    const current = temporalFixture.report();
    const {x,y,z} = current.pose;
    return {cell:[Math.floor(x),Math.floor(y)-1,Math.floor(z)],clock:current.clock};
  });
  assert.equal(await page.evaluate(cell => temporalFixture.block(cell),target.cell),0);
  const pastBag = await page.evaluate(() => temporalFixture.state(1).inventory);
  assert.equal(Object.values(pastBag).length,1);
  await page.evaluate(() => temporalFixture.walk(190));
  const explored = await page.evaluate(() => temporalFixture.report());
  assert.ok(explored.stats.materializedColumns>9);
  const edge = [Math.floor(explored.pose.x),Math.floor(explored.pose.z)-1];

  await page.locator('#die').tap();
  const reset = await page.evaluate(() => temporalFixture.report());
  assert.equal(reset.stats.materializedColumns,9);
  assert.equal(reset.stats.discoveredColumns,explored.stats.discoveredColumns);
  assert.equal(reset.drawInfo.instances,1);
  assert.equal(reset.drawInfo.draws,1);
  assert.deepEqual(await page.evaluate(([x,z]) => temporalFixture.coverage(x,z),edge),{historical:1,physical:0});
  assert.ok(await page.evaluate(cell => temporalFixture.block(cell),target.cell)>0);

  await page.locator('#mine').tap();
  await page.evaluate(clock => temporalFixture.advance(clock),target.clock);
  assert.deepEqual(await page.evaluate(() => temporalFixture.state(1).inventory),pastBag);
  assert.deepEqual(await page.evaluate(() => temporalFixture.state(2).inventory),pastBag);
  assert.equal(await page.evaluate(() => temporalFixture.save()),1);
  assert.equal(await page.evaluate(() => temporalFixture.save()),2);
  assert.deepEqual(await page.evaluate(() => temporalFixture.previous()),{revision:1,lives:1});
  await assert.rejects(page.evaluate(() => temporalFixture.stale()),/lease is stale/);

  const before = await page.evaluate(() => temporalFixture.report());
  await page.reload();
  await page.waitForFunction(() => window.temporalFixture, null, {timeout:20000});
  const after = await page.evaluate(() => temporalFixture.report());
  assert.deepEqual(after.stats,before.stats);
  assert.deepEqual(after.pose,before.pose);
  assert.equal(after.revision,2);
  assert.equal(after.drawInfo.instances,1);
  assert.deepEqual(await page.evaluate(() => temporalFixture.state(1).inventory),pastBag);
  assert.deepEqual(await page.evaluate(() => temporalFixture.state(2).inventory),pastBag);
  const archiveRecovery = await page.evaluate(async () => {
    const {openCheckpointStore} = await import('/src/duplicative-rpg/checkpoint-store.mjs');
    const {DuplicativeSession} = await import('/src/duplicative-rpg/session.mjs');
    const name = 'qualification-recovery-only';
    const store = await openCheckpointStore(indexedDB,name);
    const ports = {openSource:()=>({natural:()=>1}),openProjection:()=>({apply:()=>true})};
    const session = new DuplicativeSession({seed:20,generator:'fixture',dimension:'test',startTime:0,
      spawn:{x:0.5,y:3,z:0.5,yaw:0,pitch:0}},ports);
    const latest = await store.commit('broken',session,0);
    session.die(50000,'test');
    await store.commit('broken',session,latest);
    const db = await new Promise((resolve,reject) => {
      const req = indexedDB.open(name,1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise((resolve,reject) => {
      const tx = db.transaction('lives','readwrite');
      tx.objectStore('lives').delete(['broken',1]);
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
    db.close();
    let incomplete;
    try { await store.load('broken'); } catch (error) { incomplete=error.message; }
    const previous = await store.load('broken',{previous:true});
    store.close();
    return {incomplete, fallbackLives:DuplicativeSession.restore(previous,ports).statistics().historicalLives};
  });
  assert.deepEqual(archiveRecovery,{incomplete:'Temporal archive is incomplete',fallbackLives:0});
  let rendererBench = null;
  if (process.env.DUPLICATIVE_WEBGL_BENCH === '1') {
    rendererBench = await page.evaluate(async () => {
      const {createRenderer} = await import('/tests/duplicative-rpg-fixture/renderer.mjs');
      const {DuplicativeSession,MODE,SAVE_SCHEMA} = await import('/src/duplicative-rpg/session.mjs');
      const {LifetimeWriter} = await import('/src/duplicative-rpg/recording.mjs');
      const {openCanonicalOverworld,LEGACY_GENERATOR} = await import('/src/duplicative-rpg/voxel-adapter.mjs');
      const canvas = document.querySelector('#terrain');
      const renderer = createRenderer(canvas);
      const identity = {seed:179,generator:LEGACY_GENERATOR,dimension:'overworld',startTime:0,
        spawn:{x:.5,y:12,z:.5,yaw:0,pitch:0}};
      const ports = {openSource:openCanonicalOverworld,openProjection:()=>({...renderer.projection(),apply:()=>true})};
      const results = [];
      for (const n of [10,100,500,1000,5000,10000]) {
        const recordings = [];
        for (let id=1;id<=n;id++) {
          const writer = new LifetimeWriter(id);
          const z = id%2===0 ? 8 + id%4 : 22 + id%13;
          writer.append({kind:'arrive',at:1,dimension:'overworld',
            pose:{x:.5+((id%102)/13-4),y:12,z,yaw:id%16/5,pitch:0}});
          writer.append({kind:'death',at:1000000,cause:'test'});
          recordings.push(writer.snapshot());
        }
        const active = new LifetimeWriter(n+1).snapshot();
        const session = DuplicativeSession.restore({state:{mode:MODE,schema:SAVE_SCHEMA,
          identity,lives:n,clock:1,discovery:[],active},recordings},ports);
        renderer.draw(session);
        renderer.synchronize();
        const frames = [];
        let report;
        for (let i=0;i<18;i++) {
          const start = performance.now();
          report = renderer.draw(session);
          renderer.synchronize();
          frames.push(performance.now()-start);
        }
        if (report.instances!==n) throw new Error('Dropped WebGL instances');
        frames.sort((a,b)=>a-b);
        results.push({n,instances:report.instances,draws:report.draws,p50:frames[8],p95:frames[17]});
      }
      return results;
    });
  }
  const scene = await page.locator('#terrain').screenshot();
  assert.ok(scene.length>1000);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),viewport:[844,390],initial,explored,reset,after,archiveRecovery,rendererBench,
    result:'PASS'},null,2));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
