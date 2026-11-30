import test from 'node:test';
import assert from 'node:assert/strict';
import {mountGuardedReligionJournal} from '../src/age-of-divinity/journal-ui.mjs';
async function qualify(mount,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 class Node{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent="";this.disabled=false}append(...x){this.children.push(...x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}remove(){this.removed=true}}
 const root=new Node("host");root.ownerDocument={createElement:t=>new Node(t)};
 const flat=n=>[n,...n.children.flatMap(flat)],button=t=>flat(root).find(x=>x.tag==="button"&&x.textContent===t),has=t=>flat(root).some(x=>x.textContent===t);
 const row={id:"faith",name:"Faith",active:true,symbol:"symbol",lore:"lore",tradition:"tradition",rank:"Champion",devotion:900,activities:[],rankProgress:0,switchAction:"leave",blessings:[],prayer:{name:"Ward",cooldownRemaining:0},trial:{status:"unmapped"},rewards:[]},j={rows:[row],unaffiliated:false,undiscovered:7,rollingDevotionRemaining:60};
 let blocked=false,calls=0,recoveries=0,terminal=false,closed=0;
 const guard={blocked:()=>blocked,submit:async()=>{calls++;blocked=true;return {ok:false,unknown:true}},recover:async()=>{recoveries++;if(terminal){blocked=false;return {ok:true,terminal:true}}return {unknown:true}}};
 const opts={readJournal:()=>j,readActions:()=>[{kind:"prayer",id:"prayer",covenant:"faith",revision:"v1",available:true}],onClose:()=>closed++,actionGuard:guard};
 let denied=false;try{mount(root,{...opts,actionGuard:null})}catch{denied=true}ck(denied,"guard mandatory");
 const view=mount(root,opts);ck(!button("Invoke Ward").disabled,"available");
 button("Invoke Ward").onclick();await Promise.resolve();await Promise.resolve();ck(calls===1&&has("Outcome uncertain. Recover the original action before continuing."),"unknown shown");ck(button("Invoke Ward").disabled&&button("Leave covenant").disabled,"all mutations locked");
 button("Invoke Ward").onclick();await Promise.resolve();ck(calls===1,"direct callback blocked");
 await button("Recover original action").onclick();ck(recoveries===1&&has("Outcome still uncertain.")&&button("Invoke Ward").disabled,"failed recovery stays locked");
 terminal=true;await button("Recover original action").onclick();ck(has("Original action committed.")&&!button("Invoke Ward").disabled,"terminal recovery unlocks");
 blocked=true;view.refresh();ck(button("Invoke Ward").disabled&&!!button("Recover original action"),"external pending detected");button("Close").onclick();ck(closed===1,"close remains available");view.destroy();ck(root.children[0].removed,"destroy");
 return n;
}
test('guarded religious journal unknown action',async()=>assert.equal(await qualify(mountGuardedReligionJournal,(v,m)=>assert.ok(v,m)),10));
