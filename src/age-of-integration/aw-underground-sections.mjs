// Read-only bounded section projection. No placement, material allocation, persistence or writes.
const size=8,key=p=>p.join(','),coord=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger)&&p.every(v=>Math.abs(v)<=1e7);
export function createUndergroundSections({sourceCommit,identity,readBase,readOverlay,changes,symbols,verifyOwner,maxSections=4}={}){
 if(!/^[a-f0-9]{40}$/.test(sourceCommit)||!identity||typeof identity.siteId!=='string'||!Number.isSafeInteger(identity.revision)||identity.revision<0||typeof readBase!=='function'||typeof readOverlay!=='function'||typeof verifyOwner!=='function'||!Array.isArray(changes)||changes.length>24000||!Array.isArray(symbols)||symbols.length>65535||!Number.isInteger(maxSections)||maxSections<1||maxSections>4)throw Error('section boundary');
 const ids=new Map(symbols.map((s,i)=>[s,i]));if(ids.size!==symbols.length||symbols[0]!=='aw:air')throw Error('symbols');const authority=Object.freeze({sourceCommit,identity:Object.freeze({...identity}),readOnly:true,writeAuthorized:false}),cache=new Map(),changed=new Map();
 const live=()=>{try{return verifyOwner(authority)===true;}catch{return false;}};let revoked=false,peak=0,loads=0,hits=0,evictions=0;
 const close=()=>{revoked=true;cache.clear();};const check=()=>{if(revoked||!live()){close();throw Error('authority revoked');}};
 check();for(const c of changes){const p=[c.x,c.y,c.z],k=key(p);if(!coord(p)||changed.has(k)||!ids.has(c.old)||!ids.has(c.material)||c.old===c.material||readBase(...p)!==c.old||readOverlay(...p)!==c.material)throw Error('change identity');changed.set(k,Object.freeze({...c}));}
 check();
 function section(p){check();if(!coord(p)||p.some(v=>v%size!==0))throw Error('section origin');const k=key(p);
  let a=cache.get(k);if(a){hits++;cache.delete(k);cache.set(k,a);}else{
   a=new Uint16Array(size**3);let n=0;for(let z=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){const q=[p[0]+x,p[1]+y,p[2]+z],s=changed.get(key(q))?.material??readBase(...q);if(!ids.has(s)||s!==readOverlay(...q)){close();throw Error('source mismatch');}a[n++]=ids.get(s);}
   check();if(cache.size===maxSections){cache.delete(cache.keys().next().value);evictions++;}cache.set(k,a);loads++;peak=Math.max(peak,cache.size);}
  check();return a.slice();
 }
 return Object.freeze({section,close,stats:()=>({resident:cache.size,peak,loads,hits,evictions,bytes:cache.size*size**3*2,revoked,writeAuthorized:false}),authority});
}
