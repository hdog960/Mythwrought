// Adapter for the actual #550 liquid observation. Trusted host supplies actor/equipment and generation.
// Never supplies fabricated permission, inventory or a committed reward.
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((n,i)=>Number.isSafeInteger(n)&&n===b[i]);
export function createHarvestFishingObserver({observeWater,readActor}={}){
 if(typeof observeWater!=='function'||typeof readActor!=='function')throw TypeError('Owner ports required');
 return a=>{try{
  if(!a||a.kind!=='fishing'||!['world','profile','actor','attempt','source'].every(k=>id(a[k])))return null;
  const w=observeWater({world:a.world,profile:a.profile,cell:a.cell,source:a.source,expectedRevision:a.revision});
  if(!w||w.eligible!==true||w.world!==a.world||w.profile!==a.profile||w.source!==a.source||!same(w.cell,a.cell)||!id(w.generation)||!nat(w.revision)||w.natural!==true||w.placed!==false||w.water!==true||w.liquid!=='water'||w.resident!==true||w.allowed!==true||w.protected!==false||w.available!==true)return null;
  const p=readActor(a,w);
  if(!p||!['world','profile','actor','attempt','source','kind'].every(k=>p[k]===a[k])||!same(p.cell,a.cell)||p.generation!==w.generation||p.sourceRevision!==w.revision||p.authorized!==true||p.toolId!=='artifice:tool:reed-fishing-rod'||p.baitId!=='artifice:consumable:fiber-lure'||p.toolEligible!==true||p.baitEligible!==true||p.creative!==false||p.obstructed!==false||!Number.isFinite(p.distance)||p.distance<0||p.distance>6||!nat(p.biteDelayMs)||p.biteDelayMs<300||p.biteDelayMs>10000)return null;
  return Object.freeze({...w,actor:a.actor,attempt:a.attempt,kind:'fishing',creative:false,toolEligible:true,baitEligible:true,obstructed:false,distance:p.distance,biteDelayMs:p.biteDelayMs});
 }catch{return null;}};
}
