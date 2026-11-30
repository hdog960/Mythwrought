// Detached quest action UI; owner must reserve exact request durably before submit and verify terminal recovery. No live authority.
export function mountQuestActions(root,{readOffers,readPending,submit,recover}={}){
 if(!root?.ownerDocument||![readOffers,readPending,submit,recover].every(f=>typeof f==="function"))throw Error("Missing quest action owner");
 const d=root.ownerDocument,panel=d.createElement("section"),body=d.createElement("div"),status=d.createElement("p"),confirm=d.createElement("button"),recoverButton=d.createElement("button");
 panel.className="adventure-journal";panel.setAttribute("aria-label","Quest actions");
 body.className="adventure-journal-rows";status.setAttribute("aria-live","polite");
 confirm.type=recoverButton.type="button";confirm.textContent="Confirm quest action";recoverButton.textContent="Recover quest action";
 let disposed=false,busy=false,uncertain=null,selected=null,epoch=0;
 const pending=()=>{try{const p=readPending();return p?.ok===true&&Object.hasOwn(p,"attempt")?p:null;}catch{return null;}};
 const tell=s=>{if(!disposed)status.textContent=s;};
 const refresh=()=>{
 if(disposed||busy)return;epoch++;selected=null;body.replaceChildren();
 const p=pending();if(!p||p.attempt!==null||uncertain){tell("Unresolved quest action. Recover before continuing.");return;}
 let offers;try{offers=readOffers();}catch{}
 if(!offers?.ok||!Array.isArray(offers.rows)||offers.rows.length>64){tell("Quest actions unavailable.");return;}
 const generation=epoch;const ids=new Set(),tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 for(const o of offers.rows){
 if(!o||!tok(o.actionId)||ids.has(o.actionId)||!tok(o.revision)||!["accept","complete","abandon"].includes(o.kind)||typeof o.label!=="string"||o.label.length>128){body.replaceChildren();tell("Quest actions unavailable.");return;}
 ids.add(o.actionId);
 const action=Object.freeze({actionId:o.actionId,revision:o.revision,kind:o.kind}),button=d.createElement("button");button.type="button";button.textContent=o.label;
 button.addEventListener("click",()=>{const p=pending();if(disposed||busy||generation!==epoch||uncertain||!p||p.attempt!==null)return;selected=action;tell("Review: "+button.textContent+". Confirm to continue.");});body.append(button);
 }
 tell(offers.rows.length?"Choose a quest action.":"No available quest actions.");
 };
 confirm.addEventListener("click",async()=>{
 const p=pending();if(disposed||busy||!selected||uncertain||!p||p.attempt!==null)return;
 const action=selected;selected=null;busy=true;try{
 const result=await submit(action);
 if(!disposed){busy=false;if(result?.verified===true&&["committed","denied"].includes(result.status)&&pending()?.attempt===null){refresh();tell(result.status==="committed"?"Quest action confirmed.":"Quest action denied.");}else{uncertain=action;refresh();}}
 }catch{if(!disposed){busy=false;uncertain=action;refresh();}}finally{busy=false;}
 });
 recoverButton.addEventListener("click",async()=>{
 if(disposed||busy)return;const p=pending(),attempt=p?.attempt??uncertain;if(!p||!attempt)return;busy=true;
 try{const result=await recover(attempt);if(!disposed&&result?.verified===true&&["committed","denied"].includes(result.status)&&pending()?.attempt===null){uncertain=null;busy=false;refresh();tell("Quest action resolved.");}else tell("Quest action remains unresolved.");}catch{tell("Quest action remains unresolved.");}finally{busy=false;}
 });
 panel.append(body,status,confirm,recoverButton);root.append(panel);refresh();
 return {refresh,dispose:()=>{disposed=true;selected=null;epoch++;panel.remove();}};
}
