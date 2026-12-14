import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const [terrainPath, coursePath, sourcePath, output] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
assert.ok(terrainPath && coursePath && sourcePath && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const native = JSON.parse(await readFile(coursePath));
const proof=native.results[0];
assert.equal(proof.state,'native-workday');
const record = await readFile(terrainPath + '.' + proof.canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8');
assert.equal(sha(record),proof.stageSha256);
const source=await readFile(sourcePath);
assert.equal(sha(source),proof.sourceVersion);
const blueprint=JSON.parse(source), identity=villagePlacementStageScope(record);
const {stage}=openVillagePlacementStage(record,identity);
const saved=storageForVillageImage(identity.seed,stage.before);
const entries=Array.from({length:saved.length},(_,i)=>{const key=saved.key(i);return [key,saved.getItem(key)];});
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({ executablePath });
const context=await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const page=await context.newPage();
const report={scope:'Representative installed original Civic Hall geometry, grounded clerk and Adventure Journal', identity, canonicalId:proof.canonicalId, sourceVersion:proof.sourceVersion, stageSha256:proof.stageSha256, state:'install exact assets', errors:[]};
const persist=()=>writeFile(output,JSON.stringify(report,null,2)+'\n');
page.on('pageerror',error=>report.errors.push(error.message));
try{
  await persist();
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(await page.evaluate(async()=>{const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');return (await ensureM5OfflineCache()).supported;}),true);
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  report.state='commit native stage and verify the original council record';
  await persist();
  report.study=await page.evaluate(async ({entries,record,identity,blueprint,proof,plots})=>{
    const [owner,repair,stageOps,service,mountain,runtime,materializer,civicOps,live,gi2]=await Promise.all([
      'civilization/placement-owner','civilization/placement-save-repair','civilization/placement-stage','civilization/service-placement',
      'manual-biomes/mountain-v8-isolated-storage','manual-biomes/m2-runtime-bridge','civilization/settlement-materializer',
      'civilization/original-civic-hall','mobs/live-game','age-of-integration/gameplay-transactions',
    ].map(path=>import('/src/'+path+'.mjs')));
    const require=(condition,text)=>{if(!condition)throw Error(text);};
    const storage=mountain.mountainV8Storage(localStorage);
    for(const [key,value] of entries)storage.setItem(key,value);
    const scope={...identity,isolated:true};
    const options={storage:localStorage,scope,isolated:true,verifyWriteAuthority:()=>true};
    const staged=await owner.withVillagePlacementOwner(options,async lease=>{
      const pending=await lease.prepare(record);
      if(pending.state!=='prior')return pending;
      return lease.apply(port=>repair.writeReviewedVillageSave(port,stageOps.openVillagePlacementStage(record,scope).stage),{resumeReviewed:true});
    });
    require(staged.state==='staged','The exact reviewed civic hall record did not stage: '+staged.state);
    const indexed=mountain.mountainV8DatabaseFactory(indexedDB);
    const committed=await service.resumeGeneratedVillageCohort({...options,record,indexedDB:indexed,transactionScope:service.combinedVillagePlacementScope(scope)});
    require(committed.ok,'The canonical source placement receipt refused: '+committed.reason);
    const {world}=runtime.openM2World(storage,runtime.planM2WorldChoice(String(scope.seed)));
    const native=stageOps.openVillagePlacementStage(record,scope).stage;
    materializer.mountSettlementConstruction(world,storage,{allowCompactPack1:true});
    const floorAt=point=>({x:point[0],feet:point[1],z:point[2],onGround:true});
    let pose=floorAt(proof.route[0]), session;
    const ports={indexedDB,storage,getWorld:()=>world,readPlayer:()=>pose,readCitizen:id=>session?.citizenStatus(id),isCurrent:()=>true};
    const catalog={get:id=>id===blueprint.id?{canonicalId:id,category:'civic-hall',name:'Desert Civic Hall'}:null,
      loadBlueprint:(id,s)=>id===blueprint.id&&s.version===proof.sourceVersion&&s.settlement==='city'?blueprint:null};
    const receipts={scope:identity,placement:committed.receipt,placementSha256:proof.stageSha256};
    const open=()=>civicOps.openPlacedDesertCivicHall(ports,receipts,plots,catalog);
    const civicHall=await open();
    require(civicHall?.citizen,'The source-qualified municipal clerk failed to register');
    const configure=citizen=>live.createLiveMobSession({world,seed:scope.seed,storage,
      physicalSections:true,resident:()=>true,biomeAt:()=> 'desert',skyAt:()=>({light:1,dayPhase:'day'}),caveAt:()=>({underground:false}),
      playerAt:()=>[pose.x,pose.feet,pose.z],playerGrounded:()=>pose.onGround,protectedCitizens:[citizen]});
    session=configure(civicHall.citizen);
    function waitForVisit(point,intent){
      pose=floorAt(point);
      for(let step=0;step<3600;step++){
        session.advance(.05);
        const visit=civicHall.lesson.observe(),status=session.citizenStatus(civicHall.citizen.id);
        if(visit&&status.intent===intent)return {visit,actor:status.actor,step};
      }
      throw Error('The real municipal clerk never reached '+intent+' from '+JSON.stringify(session.citizenStatus(civicHall.citizen.id)));
    }
    const arrival=waitForVisit(proof.route[0],'staff-municipal-records');
    const quest=await civicHall.lesson.connect(civicHall.lesson.observe,()=>true);
    require(await quest.begin(),'The municipal records did not open the council record');
    const reading=waitForVisit(proof.route.at(-1),'attend-council');
    require(await quest.recordDestination(),'The council hall did not record the council visit');
    require(!await quest.complete(),'The council hall incorrectly accepted municipal records review');
    const returned = waitForVisit(proof.route[0], 'staff-municipal-records');
    require(await quest.complete(),'The original municipal clerk did not file the council record');
    const journal=quest.readJournal();
    require(quest.status()==='completed','The civic hall study was not completed');
    quest.dispose();
    session.dispose();
    const recovered=await open();
    session=configure(recovered.citizen);
    const reopened=await recovered.lesson.connect(recovered.lesson.observe,()=>true);
    const completion=reopened.status();
    reopened.dispose();session.dispose();
    const worldExact=JSON.stringify(repair.readVillagePlacementSave(storage,scope.seed,{includePack3:Object.hasOwn(native.staged,'pack3')}))===JSON.stringify(native.staged);
    const journalKey=JSON.stringify(['world:'+scope.seed,scope.generator,'civ-study:'+arrival.visit.id]);
    const raw=await new Promise((resolve,reject)=>{
      const opened=indexedDB.open(mountain.V8_STORAGE_PREFIX+gi2.GAMEPLAY_DB);
      opened.onsuccess=()=>{const db=opened.result, tx=db.transaction(gi2.GAMEPLAY_STORE), row=tx.objectStore(gi2.GAMEPLAY_STORE).get(journalKey);
        tx.oncomplete=()=>{db.close();resolve(row.result);};tx.onabort=()=>{db.close();reject(tx.error);}; };
      opened.onerror=()=>reject(opened.error);
    });
    return {arrival,reading,returned,journal,journalKey,raw,completion,worldExact,offline:!navigator.onLine,actor:recovered.citizen.id,placementRevision:committed.receipt.revision};
  },{entries,record,identity,blueprint,proof,plots:stage.plots});
  assert.equal(report.study.completion,'completed');assert.ok(report.study.worldExact&&report.study.offline);
  assert.deepEqual(JSON.parse(report.study.raw).receipts.map(r=>r.request.source),['adventure:quest:accept','adventure:civic:register','adventure:quest:complete']);
  assert.equal((await page.reload({waitUntil:'domcontentloaded'}))?.fromServiceWorker(),true);
  const recovered=await page.evaluate(async key=>{const [{V8_STORAGE_PREFIX},{GAMEPLAY_DB,GAMEPLAY_STORE}]=await Promise.all([
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),import('/src/age-of-integration/gameplay-transactions.mjs')]);
    return new Promise((resolve,reject)=>{const request=indexedDB.open(V8_STORAGE_PREFIX+GAMEPLAY_DB);
      request.onsuccess=()=>{const db=request.result,tx=db.transaction(GAMEPLAY_STORE),row=tx.objectStore(GAMEPLAY_STORE).get(key);
        tx.oncomplete=()=>{db.close();resolve(row.result);};tx.onabort=()=>{db.close();reject(tx.error);};};
      request.onerror=()=>reject(request.error);});
  },report.study.journalKey);
  assert.equal(recovered,report.study.raw);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  report.study.coldReceiptBytesExact=true;
  assert.deepEqual(report.errors,[]);
  report.state='original municipal records and council hall passed the shared municipal clerk and three Journal receipts offline';
}catch(error){report.failure=error.message;throw error;}
finally{await persist();await browser.close();}
