from playwright.sync_api import sync_playwright
from pathlib import Path
import json
p=Path(__file__).resolve().parents[1]/'src'/'age-of-divinity'
source=(p/'journal-ui.mjs').read_text().replace('export function','function',1)
fixture='''
const host=document.querySelector('#host');
let row={id:'faith',name:'Eternal Flame',active:true,symbol:'Three sparks',lore:'Lore',tradition:'Tradition',rank:'Champion',devotion:900,activities:['smithing'],rankProgress:0,switchAction:'leave',blessings:[],prayer:{name:'Heat Ward',cooldownRemaining:0},offering:{quantity:2,category:'refined metal'},trial:{status:'unmapped'},rewards:[{id:'reward',name:'Ember Seal',rank:'Champion',status:'eligible-pending-authority'}]};
let j={rows:[row],unaffiliated:false,undiscovered:7,rollingDevotionRemaining:60};
let caps=[{kind:'prayer',id:'prayer',covenant:'faith',revision:'v1',available:true},{kind:'offer',id:'offer',covenant:'faith',revision:'v1',available:true,itemId:'fixture:metal',itemName:'Fixture Metal',quantity:2,ownedQuantity:4,quality:2},{kind:'reward',id:'reward',covenant:'faith',revision:'v1',available:true}];
let calls=[],resolve,reject,fail=false,closed=0;
let view=mountReligionJournal(host,{readJournal:()=>{if(fail)throw Error('read');return j},readActions:()=>caps,onClose:()=>closed++,onRequest:a=>{calls.push(a);return new Promise((r,e)=>{resolve=r;reject=e})}});
window.fx={get calls(){return calls},setCaps:x=>caps=x, get caps(){return caps},resolve:x=>resolve(x),reject:()=>reject(Error('fixture')),refresh:()=>view.refresh(),readFail:x=>fail=x,claim:()=>row.rewards[0].status='claimed',cooldown:()=>row.prayer.cooldownRemaining=45,destroy:()=>view.destroy(),get closed(){return closed}};
'''
count=0
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(667,375),(844,390),(956,440)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%}#host{height:100%;padding:4px;box-sizing:border-box}'+(p/'journal.css').read_text()+'</style><div id="host"></div>')
  page.evaluate(source+'\n'+fixture)
  def ck(v,msg):
   global count
   assert v,(w,h,msg)
   count+=1
  def button(name):return page.get_by_role('button',name=name,exact=True)
  ck(button('Invoke Heat Ward').count()==1,'prayer visible');ck(button('Offer 2 × Fixture Metal (fixture:metal, quality 2, owned 4)').count()==1,'offer visible');ck(button('Claim Ember Seal').count()==1,'reward visible')
  ck(page.locator('button').evaluate_all('(bs)=>bs.every(b=>b.getBoundingClientRect().height>=44&&b.getBoundingClientRect().width>=44)'),'touch size')
  ck(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'no horizontal overflow')
  ck(page.locator('.divinity-scroll').evaluate('(e)=>e.scrollHeight>e.clientHeight'),'scroll content')
  page.evaluate("window.stale=[...document.querySelectorAll('button')].find(x=>x.textContent==='Invoke Heat Ward');fx.setCaps(fx.caps.map(a=>({...a,revision:'v2'})))")
  page.evaluate('stale.click()');ck(page.evaluate('fx.calls.length')==0,'stale revision denied');ck(page.get_by_role('status').inner_text()=='Action no longer available.','stale status')
  button('Invoke Heat Ward').tap();ck(page.evaluate('fx.calls.length')==1,'prayer requested');ck(page.get_by_role('status').inner_text()=='Request pending…','pending');ck(button('Offer 2 × Fixture Metal (fixture:metal, quality 2, owned 4)').is_disabled(),'other action disabled')
  page.evaluate('stale.click()');ck(page.evaluate('fx.calls.length')==1,'stale element cannot duplicate')
  page.evaluate('fx.reject()');page.get_by_text('Request unavailable. Try again.',exact=True).wait_for();ck(button('Invoke Heat Ward').is_enabled(),'retry enabled')
  button('Invoke Heat Ward').tap();page.evaluate('fx.cooldown();fx.resolve({ok:true})');page.get_by_text('Request accepted.',exact=True).wait_for();ck(button('Invoke Heat Ward').count()==0,'cooldown hides prayer')
  button('Offer 2 × Fixture Metal (fixture:metal, quality 2, owned 4)').tap();page.evaluate('fx.resolve({ok:false})');page.get_by_text('Request denied. No change assumed.',exact=True).wait_for();ck(button('Offer 2 × Fixture Metal (fixture:metal, quality 2, owned 4)').is_enabled(),'denial recoverable')
  button('Claim Ember Seal').tap();page.evaluate('fx.claim();fx.resolve({ok:true})');page.get_by_text('Request accepted.',exact=True).wait_for();ck(button('Claim Ember Seal').count()==0,'claimed reward hidden')
  ck(page.evaluate('fx.calls.map(x=>x.kind).join(",")')=='prayer,prayer,offer,reward','exact commands')
  page.evaluate('fx.setCaps([]);fx.refresh()');ck(button('Offer 2 × Fixture Metal (fixture:metal, quality 2, owned 4)').count()==0,'unapproved hidden')
  page.evaluate('fx.readFail(true);fx.refresh()');ck(page.get_by_text('Religion journal unavailable.').is_visible(),'read fallback')
  page.evaluate('fx.readFail(false);fx.refresh()');button('Close').tap();ck(page.evaluate('fx.closed')==1,'close')
  button('Leave covenant').tap();page.evaluate('fx.destroy();fx.resolve({ok:true})');ck(page.locator('.divinity-journal').count()==0,'destroy pending');ck(not errs,'no page errors')
  print(w,h,'PASS')
  page.close()
 b.close()
print('assertions',count)
