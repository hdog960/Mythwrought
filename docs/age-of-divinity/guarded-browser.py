from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parents[2]/'src'/'age-of-divinity'
source=(p/'journal-ui.mjs').read_text().replace('export function','function')
fixture='''
let row={id:'faith',name:'Eternal Flame',active:true,symbol:'Ember',lore:'Lore',tradition:'Tradition',rank:'Champion',devotion:900,activities:['smithing'],rankProgress:0,switchAction:'leave',blessings:[],prayer:{name:'Ward',cooldownRemaining:0},offering:{quantity:2,category:'metal'},trial:{status:'unmapped'},rewards:[{id:'reward',name:'Seal',rank:'Champion',status:'eligible-pending-authority'}]};
let blocked=false,calls=0,recoveries=0,closed=0,terminal=false;
const guard={blocked:()=>blocked,submit:async()=>{calls++;blocked=true;return {ok:false,unknown:true}},recover:async()=>{recoveries++;if(terminal){blocked=false;return {ok:true,terminal:true}}return {unknown:true}}};
const options={readJournal:()=>({rows:[row],unaffiliated:false,undiscovered:7,rollingDevotionRemaining:60}),readActions:()=>[{kind:'prayer',id:'prayer',covenant:'faith',revision:'v1',available:true},{kind:'offer',id:'offer',covenant:'faith',revision:'v1',available:true,itemId:'fixture:metal',itemName:'Metal',quantity:2,ownedQuantity:4,quality:2},{kind:'reward',id:'reward',covenant:'faith',revision:'v1',available:true}],onClose:()=>closed++,actionGuard:guard};
let view=mountGuardedReligionJournal(document.querySelector('#host'),options);
window.fx={get calls(){return calls},get recoveries(){return recoveries},get closed(){return closed},allow:()=>terminal=true,remount:()=>{view.destroy();view=mountGuardedReligionJournal(document.querySelector('#host'),options)}};
'''
count=0
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(667,375),(844,390),(956,440)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%}#host{height:100%;padding:4px;box-sizing:border-box}'+(p/'journal.css').read_text()+'</style><div id="host"></div>')
  page.evaluate(source+'\n'+fixture)
  def ck(v,m):
   global count
   assert v,(w,h,m)
   count+=1
  def btn(n):return page.get_by_role('button',name=n,exact=True)
  offer='Offer 2 × Metal (fixture:metal, quality 2, owned 4)'
  ck(btn(offer).is_enabled(),'available offer');ck(btn('Invoke Ward').is_enabled(),'available prayer');ck(btn('Claim Seal').is_enabled(),'available reward')
  btn(offer).tap();page.get_by_text('Outcome uncertain. Recover the original action before continuing.',exact=True).wait_for();ck(page.evaluate('fx.calls')==1,'single submission')
  ck(all(btn(n).is_disabled() for n in [offer,'Invoke Ward','Claim Seal','Leave covenant']),'all actions locked')
  page.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Invoke Ward').onclick()");ck(page.evaluate('fx.calls')==1,'direct callback denied')
  ck(btn('Recover original action').evaluate('(b)=>b.getBoundingClientRect().height>=44'),'recovery touch target')
  btn('Recover original action').tap();page.get_by_text('Outcome still uncertain.',exact=True).wait_for();ck(page.evaluate('fx.recoveries')==1 and btn(offer).is_disabled(),'unresolved stays locked')
  page.evaluate('fx.remount()');ck(btn(offer).is_disabled() and btn('Recover original action').is_enabled(),'remount remains locked')
  page.evaluate('fx.allow()');btn('Recover original action').tap();page.get_by_text('Original action committed.',exact=True).wait_for();ck(page.evaluate('fx.recoveries')==2 and btn(offer).is_enabled(),'terminal unlock')
  ck(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'no horizontal overflow')
  btn('Close').tap();ck(page.evaluate('fx.closed')==1,'close available');ck(not errors,'no page errors')
  print(w,h,'PASS');page.close()
 b.close()
print('assertions',count)
