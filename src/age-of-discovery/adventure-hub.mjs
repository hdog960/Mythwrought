// Detached Adventure tab hub; composes existing panels, no shared runtime changes. Host pending state must survive tab changes.
import {mountAdventureJournal} from './adventure-interface.mjs';
import {mountCommercePanel} from './commerce-interface.mjs';
import {mountAdventureOverview} from './adventure-overview.mjs';
import {mountQuestActions} from './quest-action-interface.mjs';
export function mountAdventureHub(root,{journal,commerce,overview,questActions,onClose,onRefresh}={}){
 if(!root?.ownerDocument||!journal||!commerce||typeof overview!=="function"||typeof onClose!=="function")throw Error("Missing hub host");
 const d=root.ownerDocument,hub=d.createElement("section"),nav=d.createElement("nav"),body=d.createElement("div"),buttons=new Map();
 hub.className="adventure-hub";nav.setAttribute("aria-label","Adventure sections");
 const sections=questActions?["journal","overview","commerce","quests"]:["journal","overview","commerce"];
 let disposed=false,active=null,panel=null;
 function dispose(){if(disposed)return;disposed=true;panel?.dispose();hub.remove();}
 const close=()=>{if(disposed)return;dispose();onClose();};
 const select=key=>{
 if(disposed||!sections.includes(key)||active===key)return;
 panel?.dispose();panel=null;body.replaceChildren();active=null;
 try{
 if(key==="journal")panel=mountAdventureJournal(body,{...journal,onClose:close});
 else if(key==="commerce")panel=mountCommercePanel(body,{...commerce,onClose:close});
 else if(key==="quests")panel=mountQuestActions(body,questActions);
 else panel=mountAdventureOverview(body,overview);
 active=key;
 }catch{body.replaceChildren();body.textContent="Section unavailable.";}
 for(const [k,b] of buttons)b.setAttribute("aria-pressed",String(k===active));
 };
 for(const key of sections){const button=d.createElement("button");button.type="button";button.textContent=key[0].toUpperCase()+key.slice(1);button.addEventListener("click",()=>select(key));nav.append(button);buttons.set(key,button);}
 if(typeof onRefresh==="function"){const reload=d.createElement("button");reload.type="button";reload.textContent="Refresh Adventure";reload.addEventListener("click",()=>{if(!disposed)onRefresh();});nav.append(reload);}
 const exit=d.createElement("button");exit.type="button";exit.textContent="Close adventure";exit.addEventListener("click",close);nav.append(exit);
 hub.append(nav,body);root.append(hub);select("journal");
 return {select,refresh:()=>{if(!disposed)panel?.refresh();},dispose};
}
