// Installed qualification only, reads the actual canonical health session. No
// gameplay mutations, retries of unsafe measurements, or synthetic health.
import {setTimeout as sleep} from 'node:timers/promises';
import {trackShopPlayer} from './shop-survival.mjs';
function refuse(reason,detail){const error=Error('Installed cold health: '+reason);error.coldHealthRefusal={reason,...detail};throw error;}
export async function waitColdAuthoritativeHealth(page,{seed,player,timeoutMs=3000,requireFull=true,minimum=50}={}){
  if(!Number.isSafeInteger(seed)||!Number.isFinite(timeoutMs)||timeoutMs<=0||timeoutMs>15000||typeof requireFull!=='boolean'||!Number.isFinite(minimum)||minimum<=0||minimum>100)throw Error('Invalid cold health guard policy');
  const start=performance.now(),deadline=start+timeoutMs;let reads=0,last,owned=false;
  async function bounded(task){let timer;const remaining=deadline-performance.now();if(remaining<=0)refuse('cold-health-timeout',{reads,last});try{return await Promise.race([task(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('cold-health-observer-timeout')),remaining);})]);}catch(e){if(e.coldHealthRefusal)throw e;refuse('observer-unavailable',{reads,last,error:e.message});}finally{clearTimeout(timer);}}
  try{
    if(!player){player=await bounded(()=>page.evaluateHandle(trackShopPlayer));owned=true;}
    while(true){
      const s=await bounded(()=>player.evaluate(p=>p.readiness()));last={reads:++reads,ms:Math.round(performance.now()-start),sample:s};
      if(s.incident?.reason==='player-respawn')refuse(s.incident.reason,last);
      if(s.measured?.health===0||s.firstHealth===0)refuse('player-down',last);
      if(s.incident)refuse(s.incident.reason,last);
      if(s.customer?.seed!==seed||s.customer.creative!==false)refuse('player-context-changed',last);
      if(s.lease!==true)refuse('save-lease-lost',last);
      if(s.state==='invalid')refuse(s.readinessFault??'invalid-authoritative-health',last);
      if(s.state==='ready'){
        const {health,elapsed,authority}=s.measured??{};
        if(authority!=='canonical'||!Number.isFinite(health)||!Number.isFinite(s.firstHealth)||!Number.isFinite(elapsed)||elapsed<0||health>100||s.firstHealth>100)refuse('invalid-authoritative-health',last);
        if(health===0||s.firstHealth===0)refuse('player-down',last);
        if(health<minimum||s.firstHealth<minimum)refuse('player-low-health',last);
        if(requireFull&&(health!==100||s.firstHealth!==100))refuse('player-not-full-health',last);
        if(performance.now()>=deadline)refuse('cold-health-timeout',last);
        return {measured:true,health,elapsed,authority,reads,ms:last.ms};
      }
      if(s.state!=='pending'||s.measured!==undefined||s.firstHealth!==undefined)refuse('invalid-authoritative-health',last);
      const left=deadline-performance.now();if(left<=0)refuse('cold-health-timeout',last);
      await sleep(Math.min(50,left));
    }
  }finally{if(owned)void player?.dispose().catch(()=>{});}
}