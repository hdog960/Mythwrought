import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {review} from '../assets/civilization/seed32231-v55-desert-city/review.mjs';
import {desertSchoolReference} from '../src/civilization/reviewed-desert-school.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {overlandStops, walkStockStopBatch} from './helpers/aetherwilds-stock-walk.mjs';

const {stockEntrance,fixtures,scope,id}=await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v567-desert-schoolhouse-native.json',import.meta.url),'utf8').then(JSON.parse);
assert.deepEqual(scope,review.scope);
const verifyTeacher=process.argv.includes('--teacher');
const studyPath=process.argv.find(value=>value.startsWith('--study='))?.slice('--study='.length);
const study=studyPath&&JSON.parse(await readFile(studyPath,'utf8'));
assert.ok(!study||verifyTeacher&&study.forward.ok&&study.reverse.ok);
if(study){
  assert.deepEqual([study.scope,study.canonicalId,study.placement], [scope,id,JSON.parse(desertSchoolReference).digest]);
  assert.equal(createHash('sha256').update(JSON.stringify(study.route)).digest('hex'),study.routeSha256);
}
const teacherId='citizen:saffrongate-school:32231:teacher';
const teacherStorageKey=V8_STORAGE_PREFIX+'mythwrought-civ-'+teacherId+'-workday-v1:'+scope.seed;
const classroom=[2468.5,15,3428.5];
const {chromium}=createRequire(import.meta.url)('playwright');
const launch={executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
const view={viewport:{width:720,height:360},isMobile:true,hasTouch:true};
const profile=process.env.MW_SCHOOL_PROFILE;
const browser=profile?null:await chromium.launch(launch);
const context=profile?await chromium.launchPersistentContext(profile,{...launch,...view}):await browser.newContext(view);
const page=await context.newPage();
await Promise.all(context.pages().filter(tab=>tab!==page).map(tab=>tab.close()));
const chromiumVersion=browser?.version()??await page.evaluate(()=>navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1]);
const report={scope,chromium:chromiumVersion,errors:[]};
const root=process.env.MW_SCHOOL_ORIGIN??'http://127.0.0.1:4235/';
const preview=root+'?alpha-preview&civ-qualification=reviewed-v55';
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const menu=()=>page.locator('#menu').tap();
const wait=(fn,args,timeout=180000)=>page.waitForFunction(fn,args,{timeout,polling:125});

async function ready(){
  const result=await wait(({seed,generator})=>{
    const notice=document.querySelector('#notice')?.textContent;
    if(notice?.startsWith('World creation refused'))return notice;
    return window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
      window.__mythwroughtTest?.m5ObservedPose()?.seed===seed;
  },scope,480000).then(handle=>handle.jsonValue());
  assert.equal(result,true);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
}

const receipts=()=>page.evaluate(async ({scope,reference})=>{
  const [{readReviewedSettlementReceipts},{readCombinedVillagePlacementReceipt}]=await Promise.all([
    import('/src/civilization/reviewed-settlement-startup.mjs'),
    import('/src/civilization/service-placement.mjs'),
  ]);
  const town=await readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true});
  const school=await readCombinedVillagePlacementReceipt({indexedDB,reference,isCurrent:()=>true});
  return {town,school};
},{scope,reference:desertSchoolReference});

const readTeacher=()=>page.evaluate(()=>window.__mythwroughtTest.stockSaffrongateTeacher());
const readTeacherSave=()=>page.evaluate(key=>localStorage.getItem(key),teacherStorageKey);
const lessonName='Study caravan astronomy';
const readStudySave=()=>page.evaluate(async ({seed,generator})=>{
  const {GAMEPLAY_DB,GAMEPLAY_STORE}=await import('/src/age-of-integration/gameplay-transactions.mjs');
  const {V8_STORAGE_PREFIX}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  return new Promise((resolve,reject)=>{
    const opened=indexedDB.open(V8_STORAGE_PREFIX+GAMEPLAY_DB);
    opened.onerror=()=>reject(opened.error);
    opened.onsuccess=()=>{
      const database=opened.result,transaction=database.transaction(GAMEPLAY_STORE);
      const request=transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify(['world:'+seed,generator,'civ-study:saffrongate-school']));
      transaction.oncomplete=()=>{database.close();resolve(request.result);};
      transaction.onabort=()=>{database.close();reject(transaction.error);};
    };
  });
},scope);
async function studyWalk(route){
  const points=overlandStops(route.map(([x,y,z])=>[x-.5,y,z-.5]),[]);
  for(let offset=0;offset<points.length;offset+=16){
    const result=await walkStockStopBatch(page,points.slice(offset,offset+16),-1.15);
    assert.equal(result.blocked,undefined,JSON.stringify(result.blocked));
    report.study.footsteps.push(...result.completed);
  }
}
async function enterTeacherArea(){
  if(!await page.locator('#closeHelp').isVisible())await menu();
  await page.evaluate(()=>window.__mythwroughtTest.teleportCave(2482,15,3410));
  await page.locator('#closeHelp').tap();
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
}

async function walkEntrance(){
  const [x,feet,z]=stockEntrance.from;
  const [doorX,doorFeet,doorZ]=stockEntrance.anchor.at;
  await menu();
  await page.evaluate(({x,feet,z,doorX,doorFeet,doorZ})=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(Math.floor(x),feet,Math.floor(z),{offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)});
    game.aimAtStagedPoint(x,doorFeet+1.55,doorZ+1.5);
  },{x,feet,z,doorX,doorFeet,doorZ});
  await page.locator('#closeHelp').tap();
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
  await page.keyboard.down('w');
  try{
    const crossed=await page.evaluate(({z,y})=>new Promise(resolve=>{
      const limit=performance.now()+25000;
      function sample(){
        const pose=window.__mythwroughtTest.m5ObservedPose();
        const reached=pose.onGround&&pose.z>=z&&Math.abs(pose.feet-y)<.07;
        if(reached||performance.now()>=limit){
          document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true}));
          resolve(reached);
        }else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }),{z:doorZ+.65,y:doorFeet});
    assert.ok(crossed);
  }finally{await page.keyboard.up('w');}
  return page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },historical);
  report.stage='install the exact Alpha worker';
  await page.goto(root+'?alpha-preview&frontier-qualification=cloudwell-tube',{waitUntil:'domcontentloaded',timeout:180000});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill('27206');
  await page.locator('#switchWorld').tap();
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&
    Boolean(navigator.serviceWorker.controller),null,480000);
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  assert.ok((await page.goto(preview,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.stage='commission the original twenty-building Desert City';
  await menu();
  await page.locator('#seedInput').fill(String(scope.seed));
  await page.locator('#switchWorld').tap();
  await ready();
  const before=await receipts();
  assert.equal(before.school,null);
  if(verifyTeacher){
    await wait(()=>window.__mythwroughtTest.stockDesertCityResidents().length===20);
    assert.equal(await readTeacher(),null);
  }
  assert.deepEqual(JSON.parse(before.town.placement.outcome).placements,review.selection);

  report.stage='apply the reviewed Saffrongate school extension';
  assert.ok((await page.goto(preview+'&civ-extension=desert-schoolhouse',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  const after=await receipts();
  assert.deepEqual(after.town,before.town);
  assert.equal(after.school.receipt.revision,3);
  assert.equal(after.school.receipt.request.evidence,desertSchoolReference);
  console.log('Applied the original Saffrongate School as the third scoped City receipt');

  report.stage='walk through the original school entrance in Survival';
  report.entrancePose=await walkEntrance();
  assert.ok(report.entrancePose.onGround&&!report.entrancePose.creative);
  assert.ok(await page.evaluate(fixtures=>fixtures.every(({at,id})=>window.__mythwroughtTest.block(...at)===id),fixtures));
  if(verifyTeacher){
    report.stage='watch the original teacher workday traverse the original two-room route';
    await enterTeacherArea();
    const moving=await wait(()=>{
      const row=window.__mythwroughtTest.stockSaffrongateTeacher();
      return row?.actor?.grounded&&row.intent==='walk-to-classroom'&&row.actor.position[2]>3411.5?row:null;
    }).then(handle=>handle.jsonValue());
    assert.equal(moving.id,teacherId);
    assert.equal(moving.registrationRevision,1);
    assert.equal(moving.placementRevision,3);
    const teaching=await wait(classroom=>{
      const row=window.__mythwroughtTest.stockSaffrongateTeacher();
      const point=row?.actor?.position;
      return row?.intent==='teach-in-classroom'&&row.actor.grounded&&Math.hypot(
        ...classroom.map((coordinate,index)=>coordinate-point[index]))<.2?row:null;
    },classroom).then(handle=>handle.jsonValue());
    report.teacher={moving,teaching};
  }
  if(study){
    report.stage='complete the original classroom and astronomy library lesson';
    report.study={footsteps:[]};
    await menu();
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z)),classroom);
    await page.locator('#closeHelp').tap();
    await page.getByRole('button',{name:lessonName,exact:true}).tap({timeout:240000});
    await page.getByText(lessonName+' started',{exact:true}).waitFor();
    assert.equal(JSON.parse(await readStudySave()).revision,1);
    console.log('Started the stock lesson with the grounded teacher');
    await studyWalk(study.route);
    await page.getByText('Astronomy study recorded in the Adventure Journal',{exact:true}).waitFor();
    const atLibrary=await readStudySave();
    assert.equal(JSON.parse(atLibrary).revision,2);
    const journal=page.getByRole('button',{name:'Adventure Journal',exact:true});
    const complete=page.getByRole('button',{name:'Complete '+lessonName,exact:true});
    await journal.tap();
    await complete.tap();
    await page.getByText(lessonName+' could not be completed.',{exact:true}).waitFor();
    assert.equal(await readStudySave(),atLibrary);
    await page.getByRole('button',{name:'Close',exact:true}).tap();
    report.study.libraryCompletionRefused=true;
    console.log('Walked to the original astronomy library and verified its lesson receipt');
    await studyWalk(study.route.toReversed());
    await wait(()=>window.__mythwroughtTest.stockSaffrongateTeacher()?.intent==='teach-in-classroom',null,300000);
    await journal.tap();
    await complete.tap();
    const completion=await wait(name=>{
      const dialog=document.querySelector('dialog.adventure-fixture-dialog[open]:not(.stock-commerce-dialog)');
      const refusal=Array.from(dialog?.querySelectorAll('[role=status]')??[]).some(row=>row.textContent===name+' could not be completed.');
      if(refusal)return 'refused';
      return dialog&&!Array.from(dialog.querySelectorAll('button')).some(button=>button.textContent==='Complete '+name)&&'completed';
    },lessonName,30000).then(handle=>handle.jsonValue());
    assert.equal(completion,'completed');
    await page.getByRole('button',{name:'Close',exact:true}).tap();
    const finished=JSON.parse(await readStudySave());
    assert.deepEqual(finished.receipts.map(receipt=>receipt.request.source),
      ['adventure:quest:accept','adventure:school:study','adventure:quest:complete']);
    assert.equal(JSON.parse(finished.state).run.status,'completed');
    report.study.finished=finished;
    console.log('Completed the original lesson at the classroom through the Adventure Journal');
  }
  await menu();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  if(verifyTeacher){
    report.teacher.workday=await readTeacherSave();
    assert.ok(report.teacher.workday);
    const {id,placement,movement}=JSON.parse(JSON.parse(report.teacher.workday).payload);
    assert.equal(id,teacherId);
    assert.equal(placement,JSON.parse(desertSchoolReference).digest);
    report.teacher.savedPosition=movement.position;
  }

  report.stage='cold reopen the same school and prior City receipts offline';
  assert.ok((await page.goto(preview,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  assert.deepEqual(await receipts(),after);
  report.restoredFixtures=await page.evaluate(fixtures=>fixtures.filter(
    ({at,id})=>window.__mythwroughtTest.block(...at)===id).length,fixtures);
  assert.equal(report.restoredFixtures,40);
  if(study){
    assert.deepEqual(JSON.parse(await readStudySave()),report.study.finished);
    report.study.exactColdLesson=true;
  }
  if(verifyTeacher){
    await wait(()=>Boolean(window.__mythwroughtTest.stockSaffrongateTeacher()));
    assert.equal(await readTeacherSave(),report.teacher.workday);
    await enterTeacherArea();
    const restored=await wait(()=>{
      const row=window.__mythwroughtTest.stockSaffrongateTeacher();
      return row?.restored&&row.actor?.grounded?row:null;
    }).then(handle=>handle.jsonValue());
    assert.equal(restored.id,teacherId);
    assert.ok(Math.hypot(...restored.actor.position.map(
      (coordinate,index)=>coordinate-report.teacher.savedPosition[index]))<1.5);
    report.teacher.restored=restored;
    report.teacher.exactColdWorkday=true;
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.save);
  assert.deepEqual(report.errors,[]);
  report.school=id;
  report.revision=after.school.receipt.revision;
  report.receipt=after.school.receipt;
  report.priorCityReceiptsExact=true;
  report.pass=true;
  console.log('Walked the original school and recovered all 40 fixtures and its receipt offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({notice:document.querySelector('#notice')?.textContent,
    status:document.querySelector('#status')?.textContent,pose:window.__mythwroughtTest?.m5ObservedPose(),
    generator:window.__mythwroughtTest?.fourBiomeProfile()?.generator,worker:navigator.serviceWorker.controller?.state,
    teacher:window.__mythwroughtTest?.stockSaffrongateTeacher?.()})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_SCHOOL_REPORT??'civ-reviewed-v55-desert-schoolhouse-browser.json',JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();else await context.close();
}
