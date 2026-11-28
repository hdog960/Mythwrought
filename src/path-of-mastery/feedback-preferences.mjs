// PM13 fixture-scoped settings, never XP or allocation authority.
export const FEEDBACK_KEY='preferences|feedback';
export const DEFAULT_FEEDBACK=Object.freeze({xp:true,levels:true,milestones:true});
const keys=Object.keys(DEFAULT_FEEDBACK),exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(n=>Object.hasOwn(x,n));
const scopeOk=x=>typeof x==='string'&&/^fixture:[a-zA-Z0-9:_./-]{1,80}$/.test(x);
const deny=reason=>Object.freeze({ok:false,reason});
export function decodeFeedbackPreferences(scope,raw){
 if(!scopeOk(scope))return null;
 if(raw===null)return Object.freeze({version:1,scope,revision:0,settings:DEFAULT_FEEDBACK});
 try{
  if(typeof raw!=='string'||raw.length>1024)return null;
  const s=JSON.parse(raw);
  if(!exact(s,['version','scope','revision','settings'])||s.version!==1||s.scope!==scope||!Number.isSafeInteger(s.revision)||s.revision<1||!exact(s.settings,keys)||!keys.every(k=>typeof s.settings[k]==='boolean'))return null;
  return Object.freeze({...s,settings:Object.freeze({...s.settings})});
 }catch{return null;}
}
export function createFeedbackPreferences({scope,storage,readContext}={}){
 if(!scopeOk(scope)||typeof storage?.read!=='function'||typeof storage?.compareExchange!=='function'||typeof readContext!=='function')throw Error('Invalid preferences host');
 let busy=false,closed=false;
 const allowed=()=>{const c=readContext();return !closed&&c?.scope===scope&&c.mode==='survival'&&c.writable===true;};
 async function read(){try{const s=decodeFeedbackPreferences(scope,await storage.read());return s?Object.freeze({ok:true,revision:s.revision,settings:s.settings}):deny('invalid-settings');}catch{return deny('unavailable');}}
 async function set(key,value,revision){
  if(busy)return deny('busy');busy=true;
  try{
   if(!allowed()||!keys.includes(key)||typeof value!=='boolean')return deny('context-or-setting');
   const raw=await storage.read(),s=decodeFeedbackPreferences(scope,raw);
   if(!s)return deny('invalid-settings');if(s.revision!==revision)return deny('stale');
   if(s.settings[key]===value)return Object.freeze({ok:true,revision:s.revision,settings:s.settings});
   if(!Number.isSafeInteger(s.revision+1)||!allowed())return deny('context-or-capacity');
   const next=JSON.stringify({...s,revision:s.revision+1,settings:{...s.settings,[key]:value}});
   let ok;try{ok=await storage.compareExchange(raw,next);}catch{try{ok=await storage.read()===next;}catch{return deny('unknown');}}
   if(ok!==true)return deny('conflict');
   const v=decodeFeedbackPreferences(scope,next);return Object.freeze({ok:true,revision:v.revision,settings:v.settings});
  }catch{return deny('unavailable');}finally{busy=false;}
 }
 return Object.freeze({read,set,close(){closed=true;}});
}
