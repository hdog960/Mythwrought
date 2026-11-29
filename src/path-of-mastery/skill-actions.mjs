// UI actions delegate to protected specialization; no XP authority.
const fail=reason=>({ok:false,reason});
export function createFixtureSkillActions({scope,readContext,readView,engines,requirePresetConfirmation=false}={}){
  if(typeof scope!=='string'||!/^fixture:[a-zA-Z0-9:_./-]{1,80}$/.test(scope)||typeof readContext!=='function'||typeof readView!=='function'||!(engines instanceof Map)||typeof requirePresetConfirmation!=='boolean')throw Error('Invalid UI host');
  const owned=new Map(engines);let busy=false,closed=false;const previews=new WeakMap();let presetTicket=null,presetRequest=null;
  const allowed=()=>{const c=readContext();return !closed&&c?.scope===scope&&c.mode==='survival'&&c.writable===true&&c.inCombat===false&&c.hostileEngagement===false;};
  async function check(skill,revision){if(!allowed())return null;const v=await readView(skill);if(!allowed()||!v?.ok||!['empty','ready'].includes(v.kind)||v.skill?.id!==skill||v.allocation?.revision!==revision||!owned.has(skill))return null;return v;}
  async function change(skill,revision,op,arg,confirmed=false){if(busy)return fail('busy');busy=true;try{const v=await check(skill,revision);if(!v)return fail('stale-or-context');const e=owned.get(skill);if(!allowed())return fail('context');if(requirePresetConfirmation&&['savePreset','removePreset'].includes(op)){if(!Array.isArray(v.allocation.presets))return fail('invalid-presets');const exists=v.allocation.presets.includes(arg);if(op==='removePreset'&&!exists)return fail('missing-preset');if((op==='removePreset'||exists)&&!confirmed)return fail('confirmation-required');}return await (op==='respec'?e.respec(revision):e[op](arg,revision));}catch{return fail('unavailable');}finally{busy=false;}}
  return Object.freeze({async previewRespec(skill,revision){try{const v=await check(skill,revision);if(!v)return fail('stale-or-context');const p=Object.freeze({ok:true,skill,revision,refund:v.allocation.spent});previews.set(p,true);return p;}catch{return fail('unavailable');}},
    confirmRespec(p){if(!p||!previews.has(p))return Promise.resolve(fail('invalid-preview'));previews.delete(p);return change(p.skill,p.revision,'respec');},
    async previewPresetChange(skill,revision,op,name){
      presetTicket=null;const request={};presetRequest=request;try{
        if(!['overwrite','remove'].includes(op)||typeof name!=='string'||!name.length||name.length>40||name.trim()!==name)return fail('invalid-preset');
        const v=await check(skill,revision);if(presetRequest!==request||!v||!Array.isArray(v.allocation.presets)||!v.allocation.presets.includes(name))return fail('stale-or-missing');
        const p=Object.freeze({ok:true,skill,revision,op,name});presetTicket=p;return p;
      }catch{return fail('unavailable');}
    },
    cancelPresetChange(){presetRequest=null;presetTicket=null;},
    confirmPresetChange(p){const t=presetTicket;presetRequest=null;presetTicket=null;if(!t||t!==p)return Promise.resolve(fail('invalid-preview'));return change(t.skill,t.revision,t.op==='overwrite'?'savePreset':'removePreset',t.name,true);},
    purchase:(s,r,n)=>change(s,r,'purchase',n),savePreset:(s,r,n)=>change(s,r,'savePreset',n),applyPreset:(s,r,n)=>change(s,r,'applyPreset',n),removePreset:(s,r,n)=>change(s,r,'removePreset',n),close(){closed=true;presetRequest=null;presetTicket=null;}});
}
// Derived statistics only; not a durable historical activity log.
export function skillStatistics(state){if(!state?.ok||!Array.isArray(state.skills)||state.skills.length!==24)return null;return Object.freeze({totalLevel:state.skills.reduce((n,s)=>n+s.level,0),totalXp:state.skills.reduce((n,s)=>n+s.xp,0),maxed:state.skills.filter(s=>s.maxed).length});}
