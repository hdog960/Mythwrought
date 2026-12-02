import {ancientCatalog} from './catalog.mjs';
import {knownLifecycle,blessingPolicy} from './blessing-policy.mjs';
// Read-only journal candidate. Owner must authenticate input snapshot and navigation callback. No hidden locations or remote settlement.
function makeJournal(catalog,known,policy){
 const defs=new Map(catalog.map(d=>[d.slug,d]));
 const label=s=>s.charAt(0).toUpperCase()+s.slice(1);
 function projection({worldKey,records,slots}){
  if(!policy.validate(slots)||slots.worldKey!==worldKey||!Array.isArray(records)||records.length>2048)throw Error("invalid journal context");
  const seen=new Set(),rows=[],byId=new Map();
  for(const r of records){const p=known.parseIdentity(r?.identity);if(!p||p.worldKey!==worldKey||!known.validRecord(r)||seen.has(r.identity))throw Error("invalid journal record");seen.add(r.identity);byId.set(r.identity,r);if(!r.discovered)continue;
   rows.push(Object.freeze({identity:r.identity,name:"Shrine of the "+label(p.slug),position:p.cell,status:known.status(r),waypointEligible:true}));
  }
  const active=slots.slots.map(slot=>{if(slot===null)return null;const p=known.parseIdentity(slot.shrineIdentity),d=defs.get(p.slug);const record=byId.get(slot.shrineIdentity);return Object.freeze({name:"Blessing of the "+label(p.slug),blessingId:d.blessingId,provisionalEffects:d.provisionalEffects,originStatus:record?.discovered?known.status(record):"unverified",effective:"owner-settlement-required"})});
  rows.sort((a,b)=>a.name.localeCompare(b.name)||a.identity.localeCompare(b.identity));
  return Object.freeze({rows:Object.freeze(rows),slots:Object.freeze(active),tuning:"provisional",remoteSelection:false});
 }
 return projection
}
export const projectJournal=makeJournal(ancientCatalog,knownLifecycle,blessingPolicy);
export function renderJournal(document,model,onWaypoint){
 if(!document||typeof document.createElement!=="function"||typeof onWaypoint!=="function")throw TypeError("journal ports");
 const make=(tag,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e};
 const root=make("section");root.setAttribute("aria-label","Ancient blessings journal");root.style.maxHeight="min(70vh, 360px)";root.style.overflowY="auto";root.style.touchAction="pan-y";root.append(make("h2","Ancient blessings"));
 const slots=make("div");slots.style.display="grid";slots.style.gridTemplateColumns="repeat(2,minmax(0,1fr))";
 model.slots.forEach((slot,i)=>{const p=make("article");p.append(make("h3","Slot "+(i+1)),make("p",slot?.name??"Empty"));if(slot){for(const [k,v] of Object.entries(slot.provisionalEffects))p.append(make("p",k.replace(/([A-Z])/g," $1")+": "+String(v)));p.append(make("p","Provisional effects · "+slot.originStatus))}slots.append(p)});root.append(slots,make("h3","Discovered shrines"));
 if(!model.rows.length)root.append(make("p","No shrines discovered."));
 for(const row of model.rows){const p=make("article");p.append(make("h4",row.name),make("p",row.status.replaceAll("-"," ")));const b=make("button","Set waypoint");b.type="button";b.style.minHeight="44px";b.addEventListener("click",()=>onWaypoint(Object.freeze({identity:row.identity,position:row.position})));p.append(b);root.append(p)}
 root.append(make("p","Return to an awakened shrine to change a blessing."));return root;
}
