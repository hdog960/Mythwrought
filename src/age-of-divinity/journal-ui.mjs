// Isolated landscape-friendly journal; no host mounting or mutation.
// All action requests must be authorized and settled by the caller.
export function mountReligionJournal(container,{readJournal,onRequest,onClose}){
 if(!container||typeof readJournal!=="function"||typeof onRequest!=="function"||typeof onClose!=="function")throw Error("journal host required");
 const doc=container.ownerDocument,root=doc.createElement("section");
 root.className="divinity-journal";root.setAttribute("aria-label","Religion journal");
 const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const header=el("header",undefined,"divinity-heading"),title=el("h2","The Age of Divinity"),close=el("button","Close");close.type="button";close.onclick=onClose;header.append(title,close);
 const body=el("div",undefined,"divinity-scroll");root.append(header,body);container.append(root);
 let selected=null,pending=false;
 async function request(kind,id){if(pending)return;pending=true;refresh();try{await onRequest({kind,id})}finally{pending=false;refresh()}}
 function action(label,kind,id){const b=el("button",label);b.type="button";b.disabled=pending;b.onclick=()=>void request(kind,id).catch(()=>{});return b}
 function refresh(){
  const j=readJournal();body.replaceChildren();body.append(el("p",j.unaffiliated?"Unaffiliated":"One active covenant"),el("p",j.undiscovered+" undiscovered faiths"),el("p",j.rollingDevotionRemaining+" devotion available in rolling window"));
  const nav=el("nav",undefined,"divinity-faiths");
  if(!j.rows.some(r=>r.id===selected))selected=j.rows.find(r=>r.active)?.id??j.rows[0]?.id??null;
  for(const r of j.rows){const b=el("button",r.name+(r.active?" • Active":""));b.type="button";b.setAttribute("aria-pressed",String(r.id===selected));b.onclick=()=>{selected=r.id;refresh()};nav.append(b)}
  body.append(nav);const r=j.rows.find(x=>x.id===selected);if(!r){body.append(el("p","Discover a sacred tradition through exploration."));return}
  const detail=el("article",undefined,"divinity-detail");detail.append(el("h3",r.name),el("p",r.symbol),el("p",r.lore),el("p",r.tradition),el("p",r.rank+" • "+r.devotion+" devotion"),el("p","Sacred activities: "+r.activities.join(", ")));
  const progress=doc.createElement("progress");progress.max=1;progress.value=r.rankProgress;progress.setAttribute("aria-label","Progress to next rank");detail.append(progress,action(r.active?"Leave covenant":"Join covenant",r.switchAction,r.id));
  if(r.blessings.length){detail.append(el("h4","Active blessings"));for(const b of r.blessings)detail.append(el("p",b.metric+" • "+(b.basisPoints/100)+"% proposed modifier"))}
  if(r.prayer)detail.append(el("p",r.prayer.name+" • "+r.prayer.cooldownRemaining+"s cooldown; requires authorized ability context"));
  if(r.offering)detail.append(el("p","Offering: "+r.offering.quantity+" "+r.offering.category+" • site and item verification required"));
  detail.append(el("h4","Sacred trial"),el("p",r.trial.status==="unmapped"?"No verified trial available":r.trial.status+" "+r.trial.progress+"/"+r.trial.target),el("h4","Covenant rewards"));
  for(const reward of r.rewards)detail.append(el("p",reward.name+" • "+reward.rank+" • "+reward.status));
  body.append(detail);
 }
 refresh();return {refresh,destroy(){root.remove()}};
}
