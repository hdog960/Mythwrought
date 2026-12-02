// Frame-scoped read-only composition of existing section GPU leases.
// No material registration, canonical mutation, persistence or authority grant.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const coord=q=>Array.isArray(q)&&q.length===3&&q.every(n=>Number.isSafeInteger(n)&&n%8===0&&Math.abs(n)<=9999992);
const camera=v=>v&&Array.isArray(v.origin)&&v.origin.length===3&&v.origin.every(Number.isFinite)&&[0,1,2].includes(v.axis)&&[-1,1].includes(v.direction)&&v.width===8&&Number.isFinite(v.span)&&v.span>0&&Number.isFinite(v.range)&&v.range>0;
const freezeView=v=>Object.freeze({origin:Object.freeze(v.origin.slice()),axis:v.axis,direction:v.direction,width:v.width,span:v.span,range:v.range});
const identityOk=x=>x&&typeof x.sourceCommit==='string'&&/^[0-9a-f]{40}$/.test(x.sourceCommit)&&typeof x.siteId==='string'&&x.siteId.length>0&&Number.isSafeInteger(x.revision)&&x.revision>=0&&Number.isSafeInteger(x.seed)&&x.readOnly===true&&x.writeAuthorized===false;
export function createUndergroundGpuFrame({lease,expected,readFrame,verifyCurrent}={}){
 if(!lease||!['render','close','stats'].every(k=>typeof lease[k]==='function')||!identityOk(expected)||typeof readFrame!=='function'||typeof verifyCurrent!=='function')throw Error('frame boundary');
 const identity=Object.freeze({sourceCommit:expected.sourceCommit,siteId:expected.siteId,revision:expected.revision,seed:expected.seed,readOnly:true,writeAuthorized:false});
 let closed=false,busy=false,released=null,frames=0;
 function close(){if(!closed){closed=true;released=Promise.resolve().then(()=>lease.close());}return released??Promise.resolve();}
 function check(stamp){if(closed||lease.stats().closed||!same(readFrame(),stamp)||verifyCurrent(identity,stamp)!==true)throw Error('frame authority revoked');}
 async function render(sections){
  if(closed)throw Error('frame closed');if(busy)throw Error('frame busy');
  if(!Array.isArray(sections)||sections.length<1||sections.length>4||!sections.every(s=>s&&coord(s.origin)&&Array.isArray(s.views)&&s.views.length>=1&&s.views.length<=12&&s.views.every(camera))||new Set(sections.map(s=>s.origin.join(','))).size!==sections.length)throw Error('frame section boundary');
  const req=sections.map(s=>Object.freeze({origin:Object.freeze(s.origin.slice()),views:Object.freeze(s.views.map(freezeView))}));busy=true;
  try{
   const raw=readFrame();if(!raw||!Number.isSafeInteger(raw.frameRevision)||raw.frameRevision<0||!same(raw.identity,identity))throw Error('frame authority revoked');
   const stamp=Object.freeze({identity,frameRevision:raw.frameRevision});check(stamp);
   const results=[];let bytes=0;
   for(const s of req){check(stamp);const result=await lease.render(s.origin,s.views);check(stamp);
    if(!same(result.origin,s.origin)||result.writeAuthorized!==false||!Array.isArray(result.pixels)||result.pixels.length!==s.views.length||!result.pixels.every(p=>Array.isArray(p)&&p.length===256))throw Error('frame readback boundary');
    bytes+=result.pixels.length*256;if(bytes>12288)throw Error('frame payload cap');results.push(result);
   }
   check(stamp);frames++;return Object.freeze({frameRevision:stamp.frameRevision,sections:Object.freeze(results),payloadBytes:bytes,writeAuthorized:false});
  }catch(e){await close();throw e;}finally{busy=false;}
 }
 return Object.freeze({render,close,stats:()=>Object.freeze({closed,busy,frames,writeAuthorized:false})});
}
