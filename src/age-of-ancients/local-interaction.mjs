import {ancientCatalog} from './catalog.mjs';
import {knownLifecycle,blessingPolicy} from './blessing-policy.mjs';
// Local opt-in intent UI. The owning host must authenticate visit, scope and submitIntent; no state writes or GI2 mount here.
function makeLocalInteraction(catalog,known,policy){
 const defs=new Map(catalog.map(d=>[d.slug,d]));
 function create({readContext,verifyVisit,submitIntent}){
  if(![readContext,verifyVisit,submitIntent].every(f=>typeof f==="function"))throw TypeError("missing owner ports");
  let opened=null,choice=null,closed=false,busy=false;
  function capture(identity){try{const c=readContext(identity),p=known.parseIdentity(identity);if(!p||!c||!known.validRecord(c.record)||c.record.identity!==identity||!c.record.discovered||!policy.validate(c.slots)||c.slots.worldKey!==p.worldKey||typeof c.actorId!=="string"||!c.actorId||typeof c.sourceRevision!=="string"||!c.sourceRevision||typeof c.generation!=="string"||!c.generation||verifyVisit(c)!==true)return null;return c}catch{return null}}
  const stamp=c=>JSON.stringify([c.actorId,c.sourceRevision,c.generation,c.record.identity,c.record.revision,c.record.discovered,c.record.connected,c.record.powered,c.record.destroyed,c.slots.revision,c.slots.slots]);
  const view=()=>{if(closed||!opened)return null;const current=capture(opened.identity);if(!current||stamp(current)!==opened.stamp){closed=true;choice=null;return null}const p=known.parseIdentity(opened.identity),d=defs.get(p.slug),status=known.status(current.record),duplicate=current.slots.slots.some(s=>s?.blessingId===d.blessingId);return Object.freeze({identity:opened.identity,name:"Shrine of the "+p.slug,status,provisionalEffects:d.provisionalEffects,slots:Object.freeze(current.slots.slots.map(s=>s?Object.freeze({name:"Blessing of the "+known.parseIdentity(s.shrineIdentity).slug}):null)),canSelect:status==="awakened"&&!duplicate&&!busy,choice,busy})};
  function open(identity){if(closed||opened||busy)return null;const c=capture(identity);if(!c)return null;opened={identity,stamp:stamp(c)};return view()}
  function choose(slot){const v=view();if(!v?.canSelect||![0,1].includes(slot))return null;choice=slot;return view()}
  function cancel(){if(busy)return false;choice=null;closed=true;return true}
  async function confirm(){const v=view();if(!v?.canSelect||choice===null)return {ok:false,reason:"ineligible"};const c=capture(opened.identity);if(!c||stamp(c)!==opened.stamp||known.status(c.record)!=="awakened"){closed=true;return {ok:false,reason:"stale"}};busy=true;const intent=Object.freeze({route:"ancients:select",actorId:c.actorId,generation:c.generation,sourceRevision:c.sourceRevision,shrineIdentity:c.record.identity,expectedShrineRevision:c.record.revision,expectedSlotRevision:c.slots.revision,slot:choice});try{return await submitIntent(intent)}catch{return Object.freeze({ok:false,reason:"owner-result-unknown"})}finally{busy=false;closed=true;choice=null}}
  return Object.freeze({open,view,choose,cancel,confirm});
 }return create
}
export const createLocalInteraction=makeLocalInteraction(ancientCatalog,knownLifecycle,blessingPolicy);
export function renderLocalInteraction(document,controller,identity,onResult){
 const root=document.createElement("section");root.setAttribute("role","dialog");root.setAttribute("aria-label","Ancient shrine interaction");root.style.maxHeight="min(70vh,360px)";root.style.overflowY="auto";
 function draw(v){root.replaceChildren();const add=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;root.append(e);return e};if(!v){add("p","Shrine interaction closed.");return}
 add("h2",v.name);add("p",v.status.replaceAll("-"," "));for(const [k,val] of Object.entries(v.provisionalEffects))add("p",k+": "+String(val));add("p","Provisional effects");
 const button=(txt,fn)=>{const e=add("button",txt);e.type="button";e.style.minHeight="44px";e.addEventListener("click",fn);return e};
 if(v.canSelect){v.slots.forEach((s,i)=>button("Slot "+(i+1)+": "+(s?.name??"Empty"),()=>draw(controller.choose(i))));if(v.choice!==null){add("p","Confirm "+(v.slots[v.choice]?"replacement":"selection")+" in slot "+(v.choice+1));button("Confirm",async()=>{const p=controller.confirm();draw(controller.view());try{onResult(await p)}finally{draw(controller.view())}})}}
 if(!v.busy)button("Cancel",()=>{controller.cancel();draw(null)});
 }draw(controller.open(identity));return root
}
