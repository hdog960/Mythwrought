// WH8 detached, noninteractive status view for existing owner-provided settings container.
export function createWildlifeFeedback({parent,document,scope,readPresentation}={}){
 const id=v=>typeof v==="string"&&v.length>0&&v.length<=128&&v.trim()===v;
 const keys=["worldId","profileId","generationId","playerId"];
 if(!parent||typeof parent.append!=="function"||typeof document?.createElement!=="function"||!scope||!keys.every(k=>id(scope[k]))||typeof readPresentation!=="function")throw new TypeError("Invalid wildlife presentation host");
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 const root=document.createElement("section");root.className="looksetting wildlife-feedback";
 root.setAttribute("aria-label","Wildlife feedback preview");
 root.style.maxWidth="100%";root.style.minWidth="0";root.style.overflowWrap="anywhere";root.style.pointerEvents="none";
 const heading=document.createElement("h2");heading.className="audit-title";heading.textContent="WILDLIFE · PREVIEW";
 const notice=document.createElement("p");notice.className="controlhint";notice.setAttribute("role","status");notice.setAttribute("aria-live","polite");notice.setAttribute("aria-atomic","true");
 const states=Object.freeze({
  idle:"Wildlife actions unavailable until the gameplay host is connected.",
  hunting:"Hunting attempt under review.",
  tracking:"Local trail clue under review.",
  stealth:"Concealment observation under review.",
  bait:"Bait site under review; nothing placed.",
  trap:"Trap site under review; nothing placed.",
  denied:"Wildlife action unavailable.",
  review:"Candidate result only; no gameplay reward."
 });
 let disposed=false,lastTick=-1,lastText=null;
 function write(t){if(t!==lastText){notice.textContent=t;lastText=t;}}
 write(states.idle);root.append(heading,notice);parent.append(root);
 return Object.freeze({
  refresh(tick){
   if(disposed)return false;
   if(!Number.isSafeInteger(tick)||tick<0||tick<lastTick){write(states.denied);return false}
   lastTick=tick;
   let o;try{o=readPresentation(tick)}catch{write(states.denied);return false}
   if(!o||o.version!==1||!keys.every(k=>o[k]===s[k])||o.tick!==tick||o.active!==true||o.creative!==false||o.reviewOnly!==true||!Object.hasOwn(states,o.state)){write(states.denied);return false}
   // No creature identity, position, arbitrary text, XP, durable claim or
   // gameplay controls enter this view. Only fixed local review labels.
   write(states[o.state]);return true;
  },
  dispose(){if(!disposed){disposed=true;root.remove();} }
 });
}
