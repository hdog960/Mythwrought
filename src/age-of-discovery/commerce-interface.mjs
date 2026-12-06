// AD6/AD12 detached commerce UI; host owns quote identity, authorization and actual committed transaction. No default merchant/currency.
export function mountCommercePanel(root,{readOffers,requestQuote,submitTrade,readPending,recoverTrade,onClose}={}){
 if(!root?.ownerDocument||![readOffers,requestQuote,submitTrade,readPending,recoverTrade,onClose].every(f=>typeof f==="function"))throw Error("Missing commerce host");
 const doc=root.ownerDocument,section=doc.createElement("section");section.className="adventure-journal adventure-commerce";section.setAttribute("aria-label","Commerce");
 const title=doc.createElement("h2");title.textContent="Commerce";
 const close=doc.createElement("button");close.type="button";close.textContent="Close";
 const body=doc.createElement("div");body.className="adventure-journal-rows";
 const status=doc.createElement("p");status.setAttribute("aria-live","polite");
 let disposed=false,busy=false,epoch=0,selection=null,uncertain=null;
 const message=s=>{if(!disposed)status.textContent=s;};
 const pending=()=>{try{const p=readPending();return p?.ok===true&&Object.hasOwn(p,"attempt")?p:null;}catch{return null;}};
 const render=()=>{
 if(disposed||busy)return;
 epoch++;selection=null;body.replaceChildren();
 const p=pending();
 if(!p||p.attempt!==null||uncertain){message("Unresolved trade. Recover before trading.");return;}
 let offers;try{offers=readOffers();}catch{offers=null;}
 if(!offers?.ok||!Array.isArray(offers.rows)||offers.rows.length>64){message("Commerce unavailable.");return;}
 message(offers.rows.length?"Choose an offer.":"No available offers.");
 const generation=epoch;
 for(const offer of offers.rows){
 const item=doc.createElement("article"),name=doc.createElement("h3"),quote=doc.createElement("button");
 name.textContent=String(offer.label??"Offer");quote.type="button";quote.textContent="Review offer";
 quote.addEventListener("click",async()=>{
 const current=pending();if(disposed||busy||generation!==epoch||uncertain||!current||current.attempt!==null)return;
 selection=null;busy=true;quote.disabled=true;message("Checking offer…");
 let p;try{p=await requestQuote(offer.offerId);}catch{p=null;}
 if(disposed||generation!==epoch)return;
 busy=false;quote.disabled=false;
 const reviewed=pending();
 if(!reviewed||reviewed.attempt!==null){render();return;}
 if(!p?.ok||typeof p.quoteId!=="string"||!Number.isSafeInteger(p.totalUnits)||p.totalUnits<1||typeof p.currencyLabel!=="string"){message("Quote unavailable.");return;}
 selection={quoteId:p.quoteId,offerId:offer.offerId};message(String(p.totalUnits)+" "+p.currencyLabel+" — confirm to trade.");
 });
 item.append(name,quote);body.append(item);
 }
 };
 const confirm=doc.createElement("button");confirm.type="button";confirm.textContent="Confirm trade";
 confirm.addEventListener("click",async()=>{
 const current=pending();if(disposed||busy||!selection||uncertain||!current||current.attempt!==null)return;
 const chosen=selection;selection=null;busy=true;confirm.disabled=true;message("Checking trade…");
 try{const r=await submitTrade(chosen);if(!disposed){busy=false;if(r?.committed===true||r?.definitiveDenial===true){render();message(r.committed?"Trade confirmed.":"Trade denied.");}else{uncertain=chosen;render();}}}catch{if(!disposed){busy=false;uncertain=chosen;render();}}finally{if(!disposed){busy=false;confirm.disabled=false;}}
 });
 const recover=doc.createElement("button");recover.type="button";recover.textContent="Recover trade";
 recover.addEventListener("click",async()=>{if(disposed||busy)return;const p=pending();if(!p)return;const attempt=p.attempt??uncertain;if(!attempt)return;busy=true;try{const result=await recoverTrade(attempt);if(!disposed&&result?.verified===true&&["committed","denied"].includes(result.status)&&pending()?.attempt===null){uncertain=null;busy=false;render();message(result.status==="committed"?"Trade recovered.":"Trade denied.");}else if(!disposed)message("Trade remains unresolved.");}catch{message("Trade remains unresolved.");}finally{busy=false;}});
 close.addEventListener("click",()=>{if(!disposed)onClose();});
 section.append(title,close,body,status,confirm,recover);root.append(section);render();
 return {refresh:render,dispose:()=>{disposed=true;selection=null;epoch++;section.remove();}};
}
