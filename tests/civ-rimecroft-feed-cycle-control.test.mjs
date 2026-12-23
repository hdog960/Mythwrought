// Rimecroft first-cycle controls: the exact authored route under the shared grounded workday owner, the save shape the
// owner accepts at the cycle moment, and one finite feed lot per newly persisted cycle up to the approved eight.
import test from 'node:test';
import assert from 'node:assert/strict';
import {forecastRimecroftWorkday} from '../src/civilization/rimecroft-feed-workday.mjs';
import {rimecroftFeedWorkplace as c,rimecroftFeedPolicy,rimecroftFeedProduction,livestockFeedItem} from '../src/civilization/rimecroft-feed-stock.mjs';
import {rimecroftFeedTerms} from '../src/civilization/rimecroft-feed-commerce.mjs';
import {createCitizenWorkday,routePosition,citizenWalkPace} from '../src/civilization/workplace-citizen.mjs';
import {merchantRestockQuantity,deliveryStockForPolicy,lastDeliveryCycle} from '../src/age-of-discovery/commerce-settlement.mjs';
import {ELDERWOOD_WORKERS} from '../src/world-ascension/aetherwilds-workplace-actors.mjs';

// The installed Rimecroft plot from both attached failure reports.
const plot={canonicalId:c.canonicalId,sourceVersion:c.sourceVersion,turns:0,origin:[-4158,9,-399]};
const speed=ELDERWOOD_WORKERS.find(w=>w.id===c.appearance).species.movement.speed;
const near=(a,b,r=.2)=>Math.hypot(a[0]-b[0],a[2]-b[2])<r;

// Drive the real grounded command() path at 60 Hz with a body that follows each walk command exactly.
function runGrounded(seconds,{onTick}={}){
  const shape=forecastRimecroftWorkday(plot);
  const work=createCitizenWorkday(shape.shifts,shape.home,c.intents,null,0,false,5,c.publicShift);
  const mob={position:[...shape.home]},dt=1/60,events=[];
  let lastIntent=null,lastCycles=0;
  for(let t=0;t<seconds;t+=dt){
    const cmd=work.command(mob,dt,()=>true,false);
    if(cmd?.direction){
      const step=speed*cmd.pace*dt;
      mob.position[0]+=cmd.direction[0]*step;mob.position[2]+=cmd.direction[1]*step;
    }
    if(work.intent!==lastIntent){events.push({t,intent:work.intent,cycles:work.completedCycles,at:[...mob.position]});lastIntent=work.intent;}
    if(work.completedCycles!==lastCycles){events.push({t,cycle:work.completedCycles,at:[...mob.position],
      snapshot:work.snapshot([...mob.position])});lastCycles=work.completedCycles;}
    onTick?.(t,work,mob);
  }
  return {shape,work,events};
}

test('exact Rimecroft route: station and home are the positions the installed worker reached in both traces',()=>{
  const shape=forecastRimecroftWorkday(plot);
  assert.equal(shape.points.length,39);
  assert.deepEqual(shape.station,[-4140.5,10,-393.5]);   // trace arrival [-4140.50008,10,-393.38434]
  assert.deepEqual(shape.home,[-4144.5,10,-367.5]);       // trace start walking [-4145.4992,10,-369.413]
  assert.equal(c.intents.rest[c.publicShift],'attend-feed-reception');
});

test('grounded first cycle increments once, only after the return rest in the feed store, never at reception',()=>{
  const {shape,events}=runGrounded(160);
  const cycles=events.filter(e=>e.cycle);
  const atReception=events.filter(e=>e.intent==='attend-feed-reception');
  assert(atReception.length>=2);
  assert(atReception.every(e=>e.cycles===atReception.indexOf(e)),'reception visits see 0 then 1 completed cycles');
  assert(cycles.length>=2);
  for(const [i,e] of cycles.entries()){
    assert.equal(e.cycle,i+1);
    assert(near(e.at,shape.home),'cycle completes in the feed store');
    // The owner's own save validator accepts the snapshot taken at the cycle moment.
    assert(routePosition(e.snapshot,shape.home,shape.shifts));
    assert.equal(e.snapshot.completedCycles,i+1);
    const payload=JSON.stringify({version:1,id:'civ:surface-v1:1417612859:-6:-1:'+c.key+':barn-worker',
      placement:'9c2ebf4c6c2040678020042b8030cba32e85aef9109e921fc5280e7190531f39',movement:e.snapshot});
    assert(JSON.stringify({payload,checksum:'x'.repeat(16)}).length<=768,'restorable save size');
  }
  const t=name=>events.find(e=>e.intent===name)?.t;
  const firstArrival=t('attend-feed-reception'),firstCycle=cycles[0].t;
  const offerOpens=atReception[1].t;
  console.log(JSON.stringify({speed,pace:citizenWalkPace,firstArrival:+firstArrival.toFixed(1),
    leavesReception:+t('return-to-feed-store').toFixed(1),firstCycle:+firstCycle.toFixed(1),
    counterStaffedWithStock:+offerOpens.toFixed(1),secondCycle:+cycles[1].t.toFixed(1)}));
  // About 48 s of continuous resident simulation for one durable cycle, about 67 s before the counter has stock.
  assert(firstCycle>40&&firstCycle<60);
  assert(offerOpens>firstCycle+15&&offerOpens<80);
});

test('live traces matched the schedule: the worker was on time when the player hazard ended each run',()=>{
  // Report 2: worker at [-4145.49988,10,-370.33306] at 3 ms, arrived at reception at 18677 ms, on return at 33650 ms.
  let tFrom=null,tArrive=null;
  runGrounded(40,{onTick:(t,work,mob)=>{
    if(tFrom===null&&mob.position[2]<=-370.333)tFrom=t;
    if(tArrive===null&&work.intent==='attend-feed-reception')tArrive=t;
  }});
  const simulated=tArrive-tFrom, observed=18.677-.003;
  console.log(JSON.stringify({simulatedLegSeconds:+simulated.toFixed(2),observedLegSeconds:+observed.toFixed(2)}));
  assert(Math.abs(simulated-observed)<3,'no scheduling stall on the way to reception');
  // At the unsafe-health stop the worker had left reception and was 15 blocks short of the feed store, still cycle 0.
  const shape=forecastRimecroftWorkday(plot),stopAt=[-4148.499999972087,10,-382.9392491012626];
  assert(Math.abs(stopAt[0]-shape.points[16][0])<.01,'on the authored corridor');
});

test('stock: none before the first persisted cycle, exactly one lot per newly persisted cycle, capped at the approved eight',()=>{
  const production=deliveryStockForPolicy(rimecroftFeedPolicy);
  assert.deepEqual([production.itemId,production.capacity,production.foundingLots,lastDeliveryCycle(production)],
    [livestockFeedItem.id,8,8,8]);
  assert.equal(production.dailyTopUp,undefined);
  assert.deepEqual([rimecroftFeedTerms.stock,rimecroftFeedTerms.stockCapacity,rimecroftFeedTerms.itemId],[0,8,livestockFeedItem.id]);
  const offer={stockPolicyRevision:rimecroftFeedPolicy,stockCapacity:rimecroftFeedTerms.stockCapacity};
  // readSupplyCycle in openWorkdaySettlementCommerce: min(persisted completed cycles, capacity).
  const supply=cycles=>Math.min(cycles,rimecroftFeedTerms.stockCapacity);
  assert.equal(merchantRestockQuantity(offer,0,0,supply(0)),0);
  let stock=0,prior=0;
  for(let persisted=1;persisted<=12;persisted++){
    const add=merchantRestockQuantity(offer,stock,prior,supply(persisted));
    assert.equal(add,persisted<=8?1:0,'cycle '+persisted);
    stock+=add;prior=supply(persisted);
    assert.equal(merchantRestockQuantity(offer,stock,prior,supply(persisted)),0,'same cycle never credits twice');
  }
  assert.equal(stock,8);
  // A sale does not refill without a new completed cycle.
  assert.equal(merchantRestockQuantity(offer,7,8,supply(9)),0);
});
