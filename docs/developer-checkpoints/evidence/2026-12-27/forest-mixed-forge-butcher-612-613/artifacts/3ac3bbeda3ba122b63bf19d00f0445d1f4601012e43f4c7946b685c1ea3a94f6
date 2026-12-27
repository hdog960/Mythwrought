// Browser observations only. Each adapter retains its own stock duty, restock and injury checks.
import assert from 'node:assert/strict';
import {startSmithTrace,waitSmith} from './civ-forest-forge-service.mjs';
import {walkStockStopBatch} from './aetherwilds-stock-walk.mjs';
import {readOrdinaryServiceLedger,readOrdinaryPlacementReceipts} from './civ-ordinary-service-ledger.mjs';
import {captureBakeryWarmExterior} from '../../tools/civilization/bakery-warm-exterior-plan.mjs';
import {captureShopWarmExterior} from '../../tools/civilization/shop-warm-exterior-plan.mjs';
import {checkCustomer,confirmDuty,requireRefillTrace,waitForDuty} from '../../tools/civilization/bakery-duty-watch.mjs';
import {selectRetreat} from '../../tools/civilization/shop-survival.mjs';
import {observeWorkday} from '../../tools/civilization/workday-observer.mjs';
import {verifyRegisteredShopCounter} from '../../tools/civilization/reviewed-general-store.mjs';
import {bankPins,expectedOwners,centre} from '../../tools/civilization/shop-cohort-roles.mjs';

const same=assert.deepStrictEqual;
const mobile={width:932,height:520},travel={width:360,height:206};
export async function readShopOwners(page,n,roles){
  const receipt=await readOrdinaryPlacementReceipts(page,n.scope);
  const {stage}=n;
  const live=await page.evaluate(async ({seed,cells,doors,road,fence,pack3})=>{
    const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
    const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const t=window.__mythwroughtTest;
    const banks=readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3:pack3,includeConstructionFence:fence});
    const pack2=new Map(JSON.parse(banks.pack2[0]).cells.map(([x,y,z,,v])=>[[x,y,z].join(),v]));
    return {banks,road:road.map(p=>t.block(...p)),fixtures:cells.map(group=>group.map(({at,asset,pack2:leaf})=>{
      if(leaf){
        const d=pack2.get(at.join());
        return d&&t.block(...at)===d.id?{at,pack2:true,numericId:d.id,rotation:d.rotation,open:d.open}:null;
      }
      const f=asset?t.pack5Block(...at):t.manual14Block(...at);
      return !f?null:asset?{at,asset:f.symbolicId,variant:f.variant,orientation:f.rotation,anchor:f.anchor}:
        {at,numericId:f.numericId,orientation:f.orientation};
    })),doors:doors.map(group=>group.map(({at})=>{
      const d=pack2.get(at.join());
      return d&&t.block(...at)===d.id?{at,rotation:d.rotation,open:d.open}:null;
    }))};
  },{seed:n.scope.seed,cells:roles.map(r=>r.cells),doors:roles.map(r=>r.doors),road:stage.road.map(r=>r.at),
    pack3:Object.hasOwn(stage.staged,'pack3'),fence:Object.hasOwn(stage.staged,'constructionFence')});
  const held={receipt,...live,banks:bankPins(live.banks)};
  same(held,expectedOwners(n,roles));
  return held;
}

export async function visitShop({page,player,r,run,store,coldUntil,note}){
  const {scope,role,workerId,counter,baker,forge,station,course}=r, cold=coldUntil!==undefined;
  const guard=(phase,tile,stops)=>checkCustomer(player,scope.seed,phase,tile,stops);
  const read=()=>readOrdinaryServiceLedger(page,scope);
  const aim=async()=>{
    await page.setViewportSize(mobile);
    await page.evaluate(at=>window.__mythwroughtTest.aimAtStagedPoint(...at),[station[0],station[1]+1.4,station[2]]);
  };
  const picture=async name=>{run.images[name]=await store(await page.screenshot());};
  const worker=()=>page.evaluate(([job,site])=>window.__mythwroughtTest.ordinaryVillageWorkday(job,site),[r.identity.occupation,scope.site]);
  const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const health=async()=>{
    const sample=await player.evaluate(h=>h.read());
    assert(!sample.incident&&sample.health===100,'Incomplete health evidence or injury');return sample.health;
  };
  const walk=async points=>{
    await guard('walking',undefined,points);
    const result=await walkStockStopBatch(page,points,baker?-1.15:0,240000,false,player);
    assert(!result.blocked&&result.completed.length===points.length,'Blocked shop walk');
    await guard('walked');return result;
  };
  const duty=(phase,cycle,off=false)=>({scope,id:workerId,route:course,intents:role.intents,publicShift:role.publicShift,
    tile:off?r.aside:counter,cycle,phase,off,actorId:cold?undefined:run.firstShift?.actor?.id});
  const watch=opts=>observeWorkday(page,{scope,player,plan:r.shift,...opts,log:x=>{
    if(x.reason)console.warn('merchant observation',x.reason);
  }});
  const counterVisit=async(phase,cycle)=>{
    let w,p;
    if(baker){
      w=await waitForDuty(player,duty(phase,cycle),cold?420000:900000);
      p=await pose();
    }else if(forge)({w,p}=await waitSmith(page,player,r,cycle,{cold,actorId:cold?undefined:run.firstShift?.actor.id}));
    else ({w,p}=await watch({cycles:cycle,cold,coldUntil}));
    verifyRegisteredShopCounter(r,w,p);
    return {worker:w,customer:p};
  };
  const stand=async at=>{
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,Math.ceil(y),z),at);
    await page.waitForFunction(([x,y,z])=>{
      const t=window.__mythwroughtTest,p=t.m5ObservedPose();
      return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.floor(p.x)===x&&Math.floor(p.z)===z&&Math.abs(p.feet-y)<.1;
    },at,{timeout:30000});
  };
  if(cold){
    // The ordinary shop observer spends the remaining original 30s cold window.
    if(baker||forge)await stand(counter);
    else await page.evaluate(at=>window.__mythwroughtTest.teleportCave(...at),counter);
    run.cold=await counterVisit('cold',run.savedCycles);
    assert(run.cold.worker.restored);
    await aim();await picture('cold');
    await guard('reopened',counter);run.cold.health=await health();
    await note('restored '+workerId);return;
  }
  async function exterior(){
    const capture=baker?captureBakeryWarmExterior:captureShopWarmExterior;
    await page.setViewportSize(mobile);
    const {receipt,sha256}=await capture(page,r.scene.checked,r.scene.identity,{
      file:r.imageFile,writeFile:async(_file,data)=>store(Buffer.from(data))});
    // The stock capture function writes screenshots by pathname. The caller supplies the role directory.
    run.visualSha256=sha256;
    for(const v of receipt.visualUnion.captured)await r.keepImage(v);
    await guard('after-exterior');
  }
  // Do not spend the smith's first finite recipe lot on camera setup.
  if(!forge)await exterior();
  await page.setViewportSize(travel);
  await stand(r.path.from);
  const approach=await walk(r.path.stops);
  run.customerWalk={from:r.path.from,fullWalk:true,completed:approach.completed.length,stops:r.path.stops.length,
    blocked:null,arrived:approach.completed.at(-1).reached,steps:approach.completed};
  await guard('counter',counter);
  await page.waitForFunction(([site,id])=>window.__mythwroughtTest.ordinaryVillageAcceptance(site).citizens.includes(id),
    [scope.site,workerId],{timeout:30000});
  const observeSmith=async(cycle,actorId)=>{
    const out=await walk(r.neutral.out);
    const off=await waitSmith(page,player,r,cycle,{away:true,actorId});
    const back=await walk(r.neutral.back);
    return {out,off,back};
  };
  const trace=forge?await startSmithTrace(page,scope.site,workerId):null;
  if(forge)run.initialMovement=await observeSmith(1);
  const first=await counterVisit('first-shift',1);
  if(forge)run.firstCustomer=first.customer;
  run.firstShift=first.worker;
  const cycle=first.worker.completedCycles;
  assert(cycle>=1&&cycle<8&&(!forge||cycle===1));
  await aim();await picture('counter');await note('first shift '+workerId);
  const panel=page.locator('dialog.stock-commerce-dialog[open]');
  const tap=name=>panel.getByRole('button',{name,exact:true}).tap();
  const open=async()=>{
    await page.getByRole('button',{name:'Trade',exact:true}).tap({timeout:20000});
    await panel.waitFor();assert.equal(await panel.getAttribute('aria-label'),'Trade at '+(forge?r.building:r.source.building));
    await panel.getByRole('heading',{name:'Buy '+r.item.name,exact:true}).waitFor();
  };
  const close=async()=>{await tap('Close');await panel.waitFor({state:'detached'});};
  const events=(data,type)=>JSON.parse(data).receipts.filter(x=>x.request.source==='civ:commerce:'+type)
    .map(x=>JSON.parse(x.outcome)).filter(x=>x.merchantId===role.canonicalId);
  await open();
  let raw=await read();
  assert.equal(events(raw,'action').length,0);
  assert.equal(events(raw,'restock').length,1);
  const purchases=[['Buy',120],['Sell',80]];
  if(!forge)purchases.push(['Buy',120]);
  for(const [side,units] of purchases){
    const offer=panel.locator('article').filter({hasText:side+' '+r.item.name});
    assert.equal(await offer.count(),1);assert.equal(await read(),raw);
    await offer.getByRole('button',{name:'Review offer',exact:true}).tap();
    await panel.getByText(units+' coins — confirm to trade.',{exact:true}).waitFor();
    const text=await panel.innerText();
    if(run.trades.length<2)await picture(side.toLowerCase());
    await guard('paid-confirmation',counter);
    if(baker)await confirmDuty(player,duty('paid-confirmation',cycle),r.window.keys);
    else verifyRegisteredShopCounter(r,await worker(),await pose());
    await tap('Confirm trade');await panel.getByText('Trade confirmed.',{exact:true}).waitFor();
    raw=await read();
    const actual=events(raw,'action').at(-1),w=await worker(),p=await pose();
    same([actual.merchantId,actual.itemId,actual.side,actual.quantity,actual.totalUnits,w.completedCycles],
      [role.canonicalId,r.item.id,side.toLowerCase(),1,units,cycle]);
    verifyRegisteredShopCounter(r,w,p);
    run.trades.push({worker:w,customer:p,text,actual,ledgerSha256:await store(Buffer.from(raw))});
  }
  await picture('paid');await close();await note('paid '+workerId);
  const move=run.restockMovement={};
  await page.setViewportSize(travel);
  if(forge)Object.assign(move,await observeSmith(2,run.firstShift.actor.id));
  else if(baker){
    move.out=await walk([centre(r.aside)]);
    move.off=await waitForDuty(player,duty('refill-away',cycle+1,true),900000);
    move.back=await walk([centre(counter)]);
  }else{
    const {plan,risk}=selectRetreat(r.shift,await page.evaluate(()=>window.__mythwroughtTest.mobRoster()));
    assert(plan&&!risk,'No safe grounded workday observer');
    move.off=await watch({plan,before:run.trades.at(-1).worker,move:async(kind,points)=>{
      move[kind==='walk'?'out':kind]=await walk(points.map(centre));
    }});
    move.back=await walk([centre(plan.aside[0]),centre(counter)]);
  }
  assert.equal(await read(),raw,'Paid ledger changed while away');
  const next=await counterVisit('refill-counter',cycle+1);
  assert.equal(next.worker.completedCycles,cycle+1);
  await aim();await open();
  const filled=await read();run.restocks=events(filled,'restock');
  same(run.restocks.map(l=>[l.cycle,l.quantity]),forge?[[1,2],[2,2]]:[[cycle,cycle],[cycle+1,1]]);
  await picture('restock');await close();await open();assert.equal(await read(),filled);await close();
  run.refill={...next,ledgerSha256:await store(Buffer.from(filled)),unchanged:true};
  if(baker){
    run.warmTrace=await page.evaluate(()=>globalThis.bakerTrace);
    requireRefillTrace(run.warmTrace,course,role.intents,cycle);
  }
  await guard('refilled',counter);run.health=await health();
  if(forge){
    run.warmTrace=await trace.evaluate(h=>h.finish());await trace.dispose();
    await exterior();
  }
  await note('replenished '+workerId);
}
