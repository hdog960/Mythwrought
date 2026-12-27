from pathlib import Path as P
from sys import argv
from zipfile import ZipFile,ZIP_DEFLATED
from hashlib import sha256
import json
site,visual=argv[1:3]
assert site in ['A','B']
A=site=='A'
kind='visual' if A else 'actual'
v=P(visual)
raw={}
def add(path,name=None):
 p=P(path)
 key=name or str(p)
 assert key not in raw and p.is_file() and not key.startswith('/') and '..' not in P(key).parts
 raw[key]=p.read_bytes()
def h(b):return sha256(b).hexdigest()
def j(f):return json.loads(P(f).read_bytes())
def allfiles(d,k):
 for f in sorted(P(d).glob('*')):
  if f.is_file() and f.suffix in ['.png','.json','.gz','.mjs','.log','.txt']:add(f,k+'/'+f.name)
bind='st1269-'+site+'-bind.json'
owners='st1269-owner-'+site+'.json'
o=j(owners);b=j(bind);t=j(v/'retained.json');r=j(v/'review.json')
assert not t.get('failure') and t['originalAfter']==t['profileBefore'] and t['before']==t['after'] and not t['workdayWrites']
assert r['proof']['ok'] and not r['proof']['uncovered'] and len(r['proof']['covered'])==56 and r['site']==site and o['exactSelfOnly']
assert h((v/'retained.json').read_bytes())==r['retainedSha256'] and h((v/'visual-only.json').read_bytes())==r['rawCaptureSha256']
allfiles(v,'visual')
allfiles('st1269-root','st1269-root')
for file in [bind,owners,'st1269-'+site+'-plan.json','st1269-shell/nonblock-stage-assets.json','st1269-stage.sh','st1269-shell/sw-m5.js','st1269-pack.py']+['st1269-'+f+'.mjs' for f in ['bind','owner','stage','visual','verify','review']]:add(file)
allfiles('st1269-private','st1269-private')
allfiles('st1269-private/services','st1269-private/services')
folder=P('fb1262-stoneharrow-3')
for file in ['role','contract','original-source']+([] if A else ['pair','native','access','camera','summary','timing','request']):add(folder/(file+'.json'))
assert h(raw[str(folder/'original-source.json')])==b['identity']['plot']['sourceVersion']
if A:
 allfiles('st1269-a-input','st1269-a-input')
 for k in ['A','base','preboot']:add('st1269-'+k+'.mjs')
 add(P(P('st1269-A-boot.log').read_text().splitlines()[0])/'preboot.json','visual/preboot.json')
 add('st1269-A-fourth.log','visual/capture.log')
 live='st1269-a-input'
else:
 live=argv[3]
 allfiles(live,'actual')
 for k in ['B','B-copy','B-ledger']:add('st1269-'+k+'.mjs')
 add('st1269-readtable.py')
 add('st1269-B-auth.log','visual/profile-auth.log')
 assert h(raw['st1269-B-copy.mjs'])==t['runnerSha256'] and h(raw['st1269-readtable.py'])==t['tableReader'] and t['retiredBankWrites']==t['retiredScheduleWrites']==[] and t['retiredWorkdaySha256']==t['initialScheduleSha256']
 assert h(raw['st1269-B.mjs'])==j(live+'/report.json')['runnerSha256']
 add(live+'.log','actual/launch.log')
 add('st1269-B-copy.log','visual/capture.log')
assert h(P(live+'/report.json').read_bytes())==t['originalReportSha256']
f=j(live+'/report.json')
assert not f.get('failure') and f['pairSha256']==r['pairSha256']
for key in ['ledger','workday']:
 assert P(live+'/'+key+'.json').read_bytes()==P(live+'/cold-'+key+'.json').read_bytes()
if not A:assert f['installedFunctional'] and f['saved']=='World edits verified and saved' and f['cold']['exactLedger'] and f['cold']['exactInitialWorkday'] and f['cold']['worker']['restored'] and len(f['trades'])==3 and len(f['refills'])==1
summary=dict(schema='mythwrought.lane08.stoneharrow.q1269.independent.raw.v1',site=site,kind=kind,scope=b['scope'],head=b['head'],queueRevision=1269,ownerSnapshotOnly=True,ownerRecheckSha256=b['ownerReviewSha256'],fullColumns=o['distinctColumns'],pavers=o['pavers'],extraPavers=o['extraPavers'],exactSelfOnly=o['exactSelfOnly'],identity=b['identity'],contract=b['contractSha256'],canonicalManifest=b['canonicalManifestSha256'],privateManifest=b['manifestSha256'],existing=642,pending=1,sourceCells=14508,exterior='Four individually reviewed stock segments',exteriorReviewSha256=h(raw['visual/review.json']),coverage=len(r['proof']['covered']),uncovered=r['proof']['uncovered'],frames=[s['stableFrames'] for s in r['segments']],singleFrameWholeShell=False,profileBefore=t['profileBefore'],profileAfter=t['originalAfter'],copiedProfileVisualOnly=True,unchangedBanksLedgerWorkday=True,visualWorkdayWrites=t['workdayWrites'],settingsSaveWorkdaySha256=f['workdaySha256'],closedWorkdaySha256=t['initialScheduleSha256'],closedWait=t['afterColdWait'],atSaveWait=t['atSaveWait'],functionalEvidence='Retained history only' if A else 'New installed B workday, trade, refill, Settings Save and stopped-origin cold',functionalReportSha256=t['originalReportSha256'],paidLedgerSha256=f['paidLedgerSha256'],newRoleSession=not A,priorAReplay=False,independentReviewRequired=True,poolCredit=False,catalogCredit=False)
if not A:
 check=j(live+'/ledger-check.json')
 assert check['report']==t['originalReportSha256'] and check['receipts']==14 and len(check['negativeRejected'])==5
 assert all(d['tracked'] and d['sha256']==h(raw['actual/'+d['file']]) for d in f['views']) and len(f['views'])==4
 assert len(f['warmOwners']['fixtures'])==9 and f['warmOwners']==f['cold']['owners']
 summary.update(ledgerCheckSha256=h(raw['actual/ledger-check.json']),ledgerReceipts=check['receipts'],negativeCases=check['negativeRejected'],warmWorker=f['barnWorkday']['id'],coldWorker=f['cold']['worker']['id'],warmRuntimeActor=f['barnWorkday']['actor']['id'],coldRuntimeActor=f['cold']['worker']['actor']['id'],service=f['job'],warmCycles=f['refills'][0]['worker']['completedCycles'],coldCycles=f['cold']['worker']['completedCycles'],origin=f['cold']['originState'],coldReadyMs=f['coldReadyMs'],save=f['saved'],settingsBankCount=len(f['warmOwners']['banks']),fixtures=len(f['warmOwners']['fixtures']),actorViews=[dict(file=w['file'],tracked=w['tracked'],sha256=w['sha256']) for w in f['views']],deliveries=check['deliveries'],transactions=[dict(side=w['side'],units=w['units']) for w in f['trades']],finalAccount=f['account'],inventory=check['inventory'],healthReadings=sorted(set(k['mob']['health'] for k in f['healthChecks'])),healthFrameSamples={k:max(x['continuity']['samples'] for x in f['healthChecks'] if x['phase']==k) for k in ['warm','cold']})
raw['receipt.json']=(json.dumps(summary,indent=2)+'\n').encode()
raw['SHA256SUMS']=''.join(h(b)+'  '+k+'\n' for k,b in sorted(raw.items())).encode()
path=P('Lane08-1269-Stoneharrow-'+site+'-'+kind+'.zip')
with ZipFile(path,'x',ZIP_DEFLATED,compresslevel=7) as z:
 for k,v in sorted(raw.items()):z.writestr(k,v)
with ZipFile(path) as z:
 assert z.testzip()==None
 for k,v in raw.items():assert z.read(k)==v
print(path.resolve(),len(raw),path.stat().st_size,h(path.read_bytes()))
