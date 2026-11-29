// AD6/AD12 detached commerce UI; host owns quote identity, authorization and actual committed transaction. No default merchant/currency.
export function mountCommercePanel(root,{readOffers,requestQuote,submitTrade,onClose}={}){
 if(!root?.ownerDocument||![readOffers,requestQuote,submitTrade,onClose].every(f=>typeof f==="function"))throw Error("Missing commerce host");
 const doc=root.ownerDocument,section=doc.createElement("section");section.className="adventure-journal adventure-commerce";section.setAttribute("aria-label","Commerce");
 const title=doc.createElement("h2");title.textContent="Commerce";
 const close=doc.createElement("button");close.type="button";close.textContent="Close";
 const body=doc.createElement("div");body.className="adventure-journal-rows";
 const status=doc.createElement("p");status.setAttribute("aria-live","polite");
 let disposed=false,busy=false,epoch=0,selection=null;
 const message=s=>{if(!disposed)status.textContent=s;};
 const render=()=>{
 if(disposed||busy)return;
 epoch++;selection=null;body.replaceChildren();
 let offers;try{offers=readOffers();}catch{offers=null;}
 if(!offers?.ok||!Array.isArray(offers.rows)||offers.rows.length>64){message("Commerce unavailable.");return;}
 message(offers.rows.length?"Choose an offer.":"No available offers.");
 const generation=epoch;
 for(const offer of offers.rows){
 const item=doc.createElement("article"),name=doc.createElement("h3"),quote=doc.createElement("button");
 name.textContent=String(offer.label??"Offer");quote.type="button";quote.textContent="Review offer";
 quote.addEventListener("click",()=>{
 if(disposed||busy||generation!==epoch)return;
 let p;try{p=requestQuote(offer.offerId);}catch{p=null;}
 if(!p?.ok||typeof p.quoteId!=="string"||!Number.isSafeInteger(p.totalUnits)||p.totalUnits<1||typeof p.currencyLabel!=="string"){selection=null;message("Quote unavailable.");return;}
 selection={quoteId:p.quoteId,offerId:offer.offerId};message(String(p.totalUnits)+" "+p.currencyLabel+" — confirm to trade.");
 });
 item.append(name,quote);body.append(item);
 }
 };
 const confirm=doc.createElement("button");confirm.type="button";confirm.textContent="Confirm trade";
 confirm.addEventListener("click",async()=>{
 if(disposed||busy||!selection)return;
 const chosen=selection;selection=null;busy=true;confirm.disabled=true;message("Checking trade…");
 try{const r=await submitTrade(chosen);if(!disposed){busy=false;render();message(r?.committed===true?"Trade confirmed.":"Trade not confirmed.");}}catch{if(!disposed){busy=false;render();message("Trade status unknown. Check transaction history before retrying.");}}finally{if(!disposed){busy=false;confirm.disabled=false;}}
 });
 close.addEventListener("click",()=>{if(!disposed)onClose();});
 section.append(title,close,body,status,confirm);root.append(section);render();
 return {refresh:render,dispose:()=>{disposed=true;selection=null;epoch++;section.remove();}};
}
