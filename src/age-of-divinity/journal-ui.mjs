// Isolated journal; every action is a request to the canonical host, never a local award.
export function mountReligionJournal(container,{readJournal,onRequest,onClose,readActions=()=>[]}){
 if(!container||![readJournal,onRequest,onClose,readActions].every(f=>typeof f==='function'))throw Error('journal host required');
 const doc=container.ownerDocument,root=doc.createElement('section');root.className='divinity-journal';root.setAttribute('aria-label','Religion journal');
 const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const header=el('header',undefined,'divinity-heading'),close=el('button','Close');close.type='button';header.append(el('h2','The Age of Divinity'),close);
 const body=el('div',undefined,'divinity-scroll');root.append(header,body);container.append(root);
 let selected=null,pending=false,disposed=false,epoch=0,message='';
 close.onclick=()=>{if(!disposed)onClose()};
 const token=v=>typeof v==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 function capabilities(r){
  if(!r?.active)return [];
  try{const rows=readActions(r.id);if(!Array.isArray(rows)||rows.length>32)return [];const seen=new Set(),out=[];
   for(const a of rows){if(!a||a.covenant!==r.id||!token(a.id)||!token(a.revision)||a.available!==true||seen.has(a.id))return [];seen.add(a.id);
    if(a.kind==='offer'){
     if(!r.offering||!token(a.itemId)||typeof a.itemName!=='string'||!a.itemName.trim()||a.itemName.length>96||!Number.isSafeInteger(a.quantity)||a.quantity!==r.offering.quantity||!Number.isSafeInteger(a.ownedQuantity)||a.ownedQuantity<a.quantity||!Number.isSafeInteger(a.quality)||a.quality<2||a.quality>3)continue;
     out.push({kind:a.kind,id:a.id,covenant:a.covenant,revision:a.revision,itemId:a.itemId,itemName:a.itemName,quantity:a.quantity,ownedQuantity:a.ownedQuantity,quality:a.quality});
    }else if(a.kind==='prayer'&&r.prayer&&r.prayer.cooldownRemaining===0||a.kind==='reward'&&r.rewards.some(x=>x.id===a.id&&x.status==='eligible-pending-authority'))out.push({kind:a.kind,id:a.id,covenant:a.covenant,revision:a.revision});
   }return out;
  }catch{return []}
 }
 async function request(command,renderEpoch){
  if(pending||disposed||renderEpoch!==epoch)return;
  if(command.revision!==undefined){let current;try{current=readJournal().rows.find(r=>r.id===command.covenant)}catch{}if(!capabilities(current).some(a=>JSON.stringify(a)===JSON.stringify(command))){message='Action no longer available.';refresh();return}}
  pending=true;message='';refresh();try{const result=await onRequest(command);message=result?.ok===true?'Request accepted.':'Request denied. No change assumed.'}catch{message='Request unavailable. Try again.'}finally{pending=false;if(!disposed)refresh()}
 }
 function action(label,command){const b=el('button',label);b.type='button';b.disabled=pending;const stamp=epoch;b.onclick=()=>void request(command,stamp);return b}
 function refresh(){
  if(disposed)return;epoch++;body.replaceChildren();root.setAttribute('aria-busy',String(pending));const status=el('p',pending?'Request pending…':message);status.setAttribute('role','status');status.setAttribute('aria-live','polite');body.append(status);
  let j;try{j=readJournal();if(!j||!Array.isArray(j.rows)||j.rows.length>8)throw Error('invalid journal')}catch{body.append(el('p','Religion journal unavailable.'));return}
  body.append(el('p',j.unaffiliated?'Unaffiliated':'One active covenant'),el('p',j.undiscovered+' undiscovered faiths'),el('p',j.rollingDevotionRemaining+' devotion available in rolling window'));
  const nav=el('nav',undefined,'divinity-faiths');if(!j.rows.some(r=>r.id===selected))selected=j.rows.find(r=>r.active)?.id??j.rows[0]?.id??null;
  for(const r of j.rows){const b=el('button',r.name+(r.active?' • Active':''));b.type='button';b.setAttribute('aria-pressed',String(r.id===selected));b.onclick=()=>{if(!disposed){selected=r.id;refresh()}};nav.append(b)}
  body.append(nav);const r=j.rows.find(x=>x.id===selected);if(!r){body.append(el('p','Discover a sacred tradition through exploration.'));return}
  const detail=el('article',undefined,'divinity-detail');detail.append(el('h3',r.name),el('p',r.symbol),el('p',r.lore),el('p',r.tradition),el('p',r.rank+' • '+r.devotion+' devotion'),el('p','Sacred activities: '+r.activities.join(', ')));
  const progress=doc.createElement('progress');progress.max=1;progress.value=r.rankProgress;progress.setAttribute('aria-label','Progress to next rank');detail.append(progress,action(r.active?'Leave covenant':'Join covenant',{kind:r.switchAction,id:r.id}));
  if(r.blessings.length){detail.append(el('h4','Active blessings'));for(const b of r.blessings)detail.append(el('p',b.metric+' • '+(b.basisPoints/100)+'% proposed modifier'))}
  const caps=capabilities(r);
  if(r.prayer){detail.append(el('p',r.prayer.name+' • '+r.prayer.cooldownRemaining+'s cooldown'));for(const a of caps.filter(x=>x.kind==='prayer'))detail.append(action('Invoke '+r.prayer.name,a))}
  if(r.offering){detail.append(el('p','Offering: '+r.offering.quantity+' '+r.offering.category));for(const a of caps.filter(x=>x.kind==='offer'))detail.append(action('Offer '+a.quantity+' × '+a.itemName+' ('+a.itemId+', quality '+a.quality+', owned '+a.ownedQuantity+')',a))}
  detail.append(el('h4','Sacred trial'),el('p',r.trial.status==='unmapped'?'No verified trial available':r.trial.status+' '+r.trial.progress+'/'+r.trial.target),el('h4','Covenant rewards'));
  for(const reward of r.rewards){detail.append(el('p',reward.name+' • '+reward.rank+' • '+reward.status));const a=caps.find(x=>x.kind==='reward'&&x.id===reward.id);if(a)detail.append(action('Claim '+reward.name,a))}
  body.append(detail);
 }
 refresh();return {refresh,destroy(){disposed=true;root.remove()}};
}
