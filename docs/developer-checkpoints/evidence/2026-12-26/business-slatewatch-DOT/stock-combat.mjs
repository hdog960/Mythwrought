// Combat component canary only. No installed or settlement pass is generated.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
const load=path=>import(pathToFileURL(resolve(path+'.mjs')));
const {arena}=await load('tests/mobs/fixture');
const {createLiveMobSession}=await load('src/mobs/live-game');
const {playerFault}=await load('tools/civilization/bakery-duty-watch');
const start=performance.now(), hits=[], feet=[-1.3,-34,.5];
const session=createLiveMobSession({world:arena(),seed:179,storage:{getItem:()=>null,setItem(){throw Error('unexpected write');}},
  resident:()=>true,biomeAt:()=>'cave',skyAt:()=>.4,caveAt:()=>true,playerAt:()=>feet,
  onPlayerDamage:e=>hits.push({...e,ms:Math.round(performance.now()-start)})});
try {
  const initial=session.status().health;
  assert.equal(initial,100);
  const mob=session.engine.spawn('goblin',[-2.5,-34,.5]);
  assert(mob);
  let previous=performance.now(),firstLoss,down;
  // Feed the stock session real wall deltas at the normal frame cap.
  // This separate damage test continues after the first refusal to check zero HP too.
  while(performance.now()-start < 45000 && !down){
    await delay(16);
    const now=performance.now();
    session.advance(Math.min(.035,(now-previous)/1000));
    previous=now;
    const {health}=session.status();
    if(health<initial){
      const reason=playerFault({health},179,undefined,initial);
      firstLoss??={health,reason,ms:Math.round(performance.now()-start)};
      if(health===0)down={health,reason,ms:Math.round(performance.now()-start)};
    }
  }
  assert.equal(firstLoss?.reason,'player-health-loss');
  assert.equal(hits[0].health,firstLoss.health);
  if(down){assert(hits.at(-1).down);assert.equal(down.reason,'player-down');}
  console.log(JSON.stringify({kind:'stock createLiveMobSession combat in tests/mobs/fixture arena',mob,initial,
    firstLoss,down,hits,installedProof:false},null,2));
} finally{session.dispose();}
