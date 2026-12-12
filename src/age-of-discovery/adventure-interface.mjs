// AD4/AD11/AD12 isolated DOM panel and read-only future provider port. No generated citizen, merchant, quest grant, shared host or persistence.
export function readCivilizationOffers(host,scope,providerId){
 const fail=reason=>({ok:false,reason});
 try{
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const keys=["worldId","profileId","generation","actorId"],same=(a,b)=>a&&b&&keys.every(k=>tok(a[k])&&a[k]===b[k]);
 if(!tok(providerId)||!same(scope,scope))return fail("invalid-provider");
 const stableScope=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 const snapshot=p=>{
 if(!p||!same(stableScope,p.scope)||p.providerId!==providerId||p.active!==true||p.resident!==true||p.inReach!==true||p.mode!=="survival"||!tok(p.sourceRevision)||!["citizen","notice-board","merchant","market","authorized-world-access"].includes(p.kind)||!Array.isArray(p.offers)||p.offers.length>64)return null;
 const seen=new Set(),offers=[];
 for(const o of p.offers){if(!o||!tok(o.offerId)||seen.has(o.offerId)||!["quest","trade"].includes(o.kind)||!tok(o.ref))return null;seen.add(o.offerId);offers.push(Object.freeze({offerId:o.offerId,kind:o.kind,ref:o.ref}));}
 return Object.freeze({providerId,scope:stableScope,sourceRevision:p.sourceRevision,kind:p.kind,active:true,resident:true,inReach:true,mode:"survival",offers:Object.freeze(offers)});
 };
 const a=host.readProvider(providerId,stableScope),p=snapshot(a);
 if(!p||host.verifyProvider(a,stableScope)!==true||JSON.stringify(snapshot(a))!==JSON.stringify(p))return fail("provider-unavailable");
 for(let i=0;i<p.offers.length;i++)if(host.verifyOffer(a.offers[i],a)!==true||JSON.stringify(snapshot(a))!==JSON.stringify(p))return fail("invalid-offer");
 const b=host.readProvider(providerId,stableScope);
 if(JSON.stringify(snapshot(b))!==JSON.stringify(p)||host.verifyProvider(b,stableScope)!==true||JSON.stringify(snapshot(b))!==JSON.stringify(p)||!same(scope,stableScope))return fail("provider-changed");
 return {ok:true,providerId,sourceRevision:p.sourceRevision,offers:p.offers.map(o=>({...o}))};
 }catch{return fail("unavailable");}
}
export function mountAdventureJournal(root,{readJournal,readLore,readAchievements,onTrack,onClose}={}){
 if(!root||!root.ownerDocument||typeof readJournal!=="function"||typeof onTrack!=="function"||typeof onClose!=="function")throw Error("Missing journal host");
 const doc=root.ownerDocument,section=doc.createElement("section");
 section.className="adventure-journal";section.setAttribute("aria-label","Adventure journal");
 const heading=doc.createElement("h2");heading.textContent="Adventure Journal";
 const close=doc.createElement("button");close.type="button";close.textContent="Close";close.addEventListener("click",()=>onClose());
 const nav=doc.createElement("nav");nav.setAttribute("aria-label","Quest filter");
 const body=doc.createElement("div");body.className="adventure-journal-rows";body.setAttribute("aria-live","polite");
 const lore=doc.createElement("div");lore.hidden=true;
 const achievements=doc.createElement("section");achievements.className="adventure-journal-lore";
 achievements.setAttribute("aria-label","Frontier achievements");
 const buttons=new Map();let filter="all",disposed=false;
 function refreshNotes(region,heading,entries){
   region.replaceChildren();
   region.hidden=!entries?.length;
   if(region.hidden)return;
   region.setAttribute("aria-label",heading);
   const title=doc.createElement("h2");title.textContent=heading;region.append(title);
   for(const {name,text,description} of entries){
     const item=doc.createElement("article"), heading=doc.createElement("h3"), paragraph=doc.createElement("p");
     heading.textContent=name;paragraph.textContent=text??description;item.append(heading,paragraph);region.append(item);
   }
 }
 const refresh=()=>{
 if(disposed)return;
 body.replaceChildren();
 const readBooks=readLore?.(),books=(Array.isArray(readBooks)?readBooks:[readBooks]).filter(book=>book?.entries?.length);
 lore.replaceChildren();
 lore.hidden=!books.length;
 for(const book of books){
   const section=doc.createElement("section");section.className="adventure-journal-lore";
   refreshNotes(section,book.name,book.entries);lore.append(section);
 }
 refreshNotes(achievements,"Frontier achievements",readAchievements?.());
 for(const [id,b] of buttons)b.setAttribute("aria-pressed",String(id===filter));
 let result;try{result=readJournal(filter);}catch{result=null;}
 if(!result?.ok||!Array.isArray(result.rows)||result.rows.length>256){body.textContent="Journal unavailable.";return;}
 if(!result.rows.length){body.textContent="No quests to display.";return;}
 for(const r of result.rows){
 const item=doc.createElement("article"),title=doc.createElement("h3"),status=doc.createElement("p");
 title.textContent=String(r.title??"Quest");status.textContent=String(r.status??"");
 item.append(title,status);
 if(r.attempt>1){const attempt=doc.createElement("p");attempt.textContent="Attempt "+r.attempt;item.append(attempt);}
 if(r.description){const description=doc.createElement("p");description.textContent=String(r.description);item.append(description);}
 const objectives=doc.createElement("ul");
 for(const o of (Array.isArray(r.objectives)?r.objectives.slice(0,256):[])){
 const li=doc.createElement("li");li.textContent=String(o.description??"Objective")+" — "+String(o.progress)+"/"+String(o.target)+(o.optional?" (optional)":"");objectives.append(li);
 }
 item.append(objectives);
 const reward=doc.createElement("p");reward.textContent=String(r.rewardPreview??"Reward unavailable.");item.append(reward);
 if(r.status==="active"||r.status==="ready"){
 const track=doc.createElement("button");track.type="button";track.textContent="Track quest";
 track.addEventListener("click",()=>{if(!disposed)onTrack({questId:r.questId,attempt:r.attempt});});item.append(track);
 }
 body.append(item);
 }
 };
 for(const id of ["all","active","ready","completed","abandoned"]){
 const b=doc.createElement("button");b.type="button";b.textContent=id[0].toUpperCase()+id.slice(1);b.addEventListener("click",()=>{filter=id;refresh();});buttons.set(id,b);nav.append(b);
 }
 section.append(heading,close,nav,body,lore,achievements);root.append(section);refresh();
 return {refresh,dispose:()=>{disposed=true;section.remove();}};
}
