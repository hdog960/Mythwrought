import {BLOCK,collides,raycast} from '../voxel.mjs';
const intCell=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
const digest=/^[a-f0-9]{64}$/;
export function createLighthouseSignal({world,verifiedMount:m,isCurrent}){
 if(!m||m.seed!==world?.seed||!m.site?.startsWith('civ:surface-v1:'+m.seed+':')||
    !/^r1:lighthouse:[a-z-]+:(small|medium|large):\d+$/.test(m.entry)||
    !digest.test(m.source)||![0,1,2,3].includes(m.turns)||!intCell(m.stand)||!intCell(m.lens)||
    m.lens[1]<=m.stand[1]||typeof isCurrent!=='function')
   throw Error('Signal requires an exact verified mounted lighthouse');
 const stand=m.stand.slice(),lens=m.lens.slice(),site=m.site;
 let active=false,lastRay=-Infinity,lastView,result=null;
 const same=(a,b)=>a?.every((v,i)=>v===b[i]);
 function intact(){
   return isCurrent()&&world.get(...lens)===BLOCK.CRYSTAL;
 }
 function reset(){active=false;result=null;lastView=undefined;lastRay=-Infinity;}
 return Object.freeze({
   activate(p){
     if(!intact()){reset();return false;}
     if(active)return false;
     if(p?.creative||p?.onGround!==true||
       ![p.x,p.feet,p.z].every(Number.isFinite)||
       Math.abs(p.feet-stand[1])>.05||
       Math.hypot(p.x-stand[0]-.5,p.z-stand[2]-.5)>.34||
       collides(world,p.x,p.feet,p.z)||!collides(world,p.x,p.feet-.05,p.z))
       return false;
     reset();active=true;return true;
   },
   observe(p,now){
     if(!active||!intact()){reset();return null;}
     if(!p||![p.x,p.y,p.z,now].every(Number.isFinite))return null;
     const from=[p.x,p.y,p.z], delta=lens.map((v,i)=>v+.5-from[i]);
     const distance=Math.hypot(delta[0],delta[2]),range=Math.hypot(...delta);
     if(distance<2||range>128)return null;
     if(now<lastRay+500)return same(from,lastView??[])?result:null;
     lastView=from;lastRay=now;
     const sight=raycast(world,from,delta,range);
     result=same(sight?.hit,lens)?Object.freeze({site,distance:Math.round(distance),
       bearing:(Math.round(Math.atan2(delta[0],-delta[2])*180/Math.PI)+360)%360}):null;
     return result;
   },
 });
}
