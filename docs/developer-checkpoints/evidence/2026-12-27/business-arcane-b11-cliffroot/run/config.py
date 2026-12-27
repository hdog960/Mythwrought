import sys,os,json,hashlib,zipfile,subprocess,shutil,glob,difflib
from pathlib import Path as P
W,G,S,B,R,C,M=[P(os.environ[k])for k in 'WGSBRCM']
E=G/os.environ['E'];h=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:h(p.read_bytes())
j=lambda p:json.loads(p.read_bytes())
def put(p,v):
 b=(json.dumps(v,indent=2,ensure_ascii=False)+'\n').encode()
 if p.exists():assert p.read_bytes()==b,p
 else:p.write_bytes(b)
def hashj(obj):return h(json.dumps(obj,separators=(',',':'),ensure_ascii=False).encode())
head='08739d6ec1d9ead37d50b036cc9b91e846759106'
git=lambda *a:subprocess.check_output(['git','-C',G,*a])
assert git('rev-parse','HEAD').decode().strip()==head and not git('branch','--show-current').strip() and not git('status','--porcelain')
review=j(E/'review-1224.json');proposal=j(E/'root-cas-proposal-1224.json')
assert review['patchSha256']==sha(M/'combined/Lane02-11-both.patch')=='011b17e1015f3fbe85323b844b08446dc7fb72008275b03e7e5f087f10cc70e0'
assert proposal['verifiedReviewSha256']==sha(E/'review-1224.json') and review['revision']==proposal['revision']==1224
assert all(sha(E/f)==sha(P('/workspace',f))for f in ['Lane02-11-Cliffroot.zip','Lane02-11-Mossvial.zip'])
f=P(glob.glob('/workspace/attachments/*/Lane02-1230-reservations.zip')[0])
assert sha(f)=='a4729366bd4eac9c4bdea2d1ff6b947de4a62481499be41f2113941ce636a8f3'
z=zipfile.ZipFile(f);assert z.testzip() is None and len(z.namelist())==3
b=z.read('root-reservations-1230.json');bh=h(b);res=json.loads(b)
assert bh=='207598bf14f00519f36484c9dbee443235c4aad17c0c2c75df415d9b6fe9cafc' and res['head']==head and res['reviewedRevision']==res['revision']==1230 and len(res['rows'])==2
assert res['queueSha256']=='a74740e4ae1ab99de6c26cbaf359f8876e4876f5534b9cad17b8cf4dc90a4b08'
specs=[('c0',C,'cliffroot','r2:potion-shop:mountain:large:03','217545a59876174db8457f396eabb3abf33320ecda4dbb15a91308b5d78cb5f0',[-4980,1083],[-3824201,7,832233],'1e3c3e3e12effaea954265ee54c2b8b35712039edc789bba081a257743d61e8f',75,'ee56dbe641993ec7256b79880028079e41ff064f60c6f27fa8cec813cd8848c3','68af7a7a7d7ec08dcc797480eeb054bf6e983f092842c4f2766febf10078cddc','8a4cbf836dac2f93631e809367e50cea978be9aaadfb7ea767ef89dedb8e4c04'),('mv5',M,'mossvial','r2:potion-shop:enchanted-forest:medium:02','b0b3e4435503baa6ad4e100da30dcaa6f7dba0dccae2939fcb152eb80b9c0b6e',[8750,607],[6720333,9,466646],'434c96470fe247a071ed4c082c4d302c5334a451e095846993526427a2d78fc5',547,'7a813cb1a80460ac1ce5cdb85e5b08cdde789f152be43eb0dcc9fb907c23bbad','efd2566edd8bf3d532b06f36e2bd623fe85734cf763ae30d0556a93fc7dd610d','ddf4bdce94a1d71bfb471ea08d1145993821fb0f3599e685985197e269e437a3')]
D=j(W/'overlay/decision.json')
assert D['candidateVersions']==2 and D['priorProductionVersions']==631 and D['status']=='pending-canonical-review'
assert D['builderHead']=='adcdef7351e4c18a0129c50624cad4f7889e828b'
for i,(tag,Pkt,key,id,v,region,origin,pair,count,geom,owner,selfh)in enumerate(specs):
 folder=Pkt/'sites'/tag;src=Pkt/'sources'/key;out=W/tag;out.mkdir(exist_ok=True)
 row=j(folder/'reservation.json');rv=review['results'][i];claim=res['rows'][i]
 a=z.read(key+'-root-self-1230.json');assert h(a)==selfh
 d=json.loads(a);assert d['reservationSha256']==hashj(claim)
 g=d['geometry'];o=d['review'];assert g==rv['geometry']
 assert (id,v,region,origin,pair,owner,geom)==tuple(claim[k]for k in ['candidate','version','region','origin','pairSha256','ownerReviewSha256','reviewedGeometrySha256'])
 prior=P('/workspace/Lane02-11-'+key.title()+'-q1225-preflight.zip')
 assert sha(prior)==['f634dcbd822053e1cc86a4d0296f019b31c6aac50606c7ffd91e283cdea2b6a9','b6129a27e3f0e9f33c21e202fda0f9dd97f6492cc908675368c4badddce641da'][i]
 assert claim==json.loads(zipfile.ZipFile(prior).read('root/root-reservations-1225.json'))['rows'][i]
 assert claim['stage']=='reserved'and claim['reservationRevision']==1225 and claim['seed']==937901 and claim['turns']==0
 assert all(claim[k]==proposal['rows'][i][k] for k in ['candidate','version','seed','site','region','origin','turns','dimensions','road','nativeRoad','pairSha256','placementSha256','pavingSha256','reviewedGeometrySha256'])
 assert o['queueRevision']==1230 and o['snapshotSha256']=='f9de80e96ab16b6c7f93e91f1f5236faf5e5962bb0c60a1be65110c42ed41ad2' and o['archiveSha256']=='126adbe0030da204fd591cb3f84b1c845e0201b89cf46349ade8273ac2ea84c0'
 assert o['state']=='owner-overlap'and not any(o[k]for k in ['advanced','unresolved','existing','hints','grantsPlacementAuthority'])
 ref=dict(owner=id,version=v,origin=origin,turns=0);x,_,zz=origin;w,_,l=g['dimensions']
 inside=next(p for p in g['road'] if x<=p[0]<x+w and zz<=p[2]<zz+l)
 assert o['conflicts']==[{**ref,'reason':'plot-road','at':inside},{**ref,'reason':'plot-plot'}]
 terrain=j(M/('combined/cliffroot'if not i else 'sites/mv5')/'terrain-owner-check.json')
 cand=terrain['candidate'];native=j(folder/'native-report.json');accepted=native['results'][0]['accepted']
 added=[]
 for xyz in accepted['shiftPlan']['aside']:
  if not any(p[::2]==xyz[::2] for p in cand['road']):cand['road'].append(xyz);added.append(xyz)
 assert added==rv['asideAdded'] and cand==g and g['road']==claim['road']and len({tuple(p[::2])for p in g['road']})==count==len(g['road'])
 assert row['road']==claim['nativeRoad']==rv['nativeRoad']==terrain['signedPavedRoadAndRetainedEndpoints']and len(row['road'])==5
 ident=json.dumps([id,v,937901,origin],separators=(',',':'))
 assert hashj([ident,g['site'],g['dimensions'],0,g['road'],g['placementSha256'],g['pavingSha256']])==geom==o['geometrySha256']
 assert sha(folder/'native-pair.json')==pair==rv['pairSha256'] and sha(folder/'native-report.json')==rv['reportSha256']==row['reportSha256']
 pp=j(folder/'native-pair.json')
 for k in ['placement','paving']:assert h(pp[k].encode())==g[k+'Sha256']==claim[k+'Sha256']
 assert row['site']==g['site']==claim['site']=='civ:surface-v1:937901:'+':'.join(map(str,region))
 e=D['entries'][i];contract=sha(src/'contract.json')
 assert sha(src/'original-source.json')==v==e['sourceVersion'] and e['canonicalId']==id and e['native']=='sha256:'+rv['reportSha256']+'#'+id and e['placementContractSha256']==contract==rv['contractSha256']
 identity=dict(canonicalId=id,sourceVersion=v,contractSha256=contract,classification=row['classification'],occupation='shopkeeper',ware='artifice:material:frontier-meadow-dawn-dew',pairSha256=pair,nativeSha256=rv['reportSha256'])
 assert identity==j(Pkt/('preflight/'+tag+'-identity.json'))
 put(out/'exact-identity.json',identity)
 put(out/'root-check.json',dict(head=head,order=i+1,revision=1230,reservationRevision=1225,rowSha256=hashj(claim),queueSha256=res['queueSha256'],claimsSha256=o['snapshotSha256'],ownerArchiveSha256=o['archiveSha256'],zipSha256=sha(f),reservationSha256=bh,reviewSha256=proposal['verifiedReviewSha256'],ownerReviewSha256=owner,selfSha256=selfh,geometrySha256=geom,columns=count,asideAdded=added,signedRoad=claim['nativeRoad'],exactSelfConflicts=o['conflicts'],foreignConflicts=0,source=identity,site=g['site'],origin=origin))
base=G/'nonblock-stage-assets.json';stage=S/'nonblock-stage-assets.json';reb=W/'resealed-base.json'
aa,bb,cc=[j(p)['assets']for p in [base,reb,stage]]
assert j(base)['version']==j(stage)['version']=='20261224-v1562680'and len(aa)==len(bb)==2086 and len(cc)==2088
for folder,items in [(G,aa),(S,cc)]:
 for k,v in items.items():assert sha(folder/('index.html'if k=='./'else k[2:]))==v,k
assert {k for k in aa.keys()|bb.keys() if aa.get(k)!=bb.get(k)}==set() and sha(base)==sha(reb)
changes={k for k in cc.keys()|bb.keys()if cc.get(k)!=bb.get(k)}
assert changes=={'./sw-m5.js'}|{'./assets/civilization/ordinary-desert-production/'+f for f in ['catalog-pins.mjs','catalog.json.gz','production-approvals.json.gz']+['services/'+e['sourceVersion']+'.json.gz'for e in D['entries']]}
delta=list(difflib.ndiff((G/'index.html').read_text().splitlines(),(S/'index.html').read_text().splitlines()))
diff=[s for s in delta if not s.startswith('  ')];assert not diff
runner='tests/civ-reviewed-general-store-browser.mjs'
stock={}
for k in [runner,'src/main.mjs','src/civilization/ordinary-single-shop-health.mjs','src/age-of-integration/world-health-owner.mjs','tools/civilization/shop-warm-exterior-plan.mjs','tools/civilization/prestige-installed-dispatch.mjs','tools/civilization/workday-observer.mjs','tools/civilization/single-shop-health-capability.mjs','src/civilization/settlement-materializer.mjs','src/civilization/original-arcane-retail.mjs']:
 assert git('show','HEAD:'+k)==(S/k).read_bytes()==(G/k).read_bytes()
 stock[k]=sha(S/k)
assert sha(stage)=='2231b8c2db56b68001916d21866b030d96159c275ec8cc783fd9c2f249b325e6'
put(W/'base-check.json',dict(head=head,release=j(base)['version'],catalog=631,baseCount=len(aa),baseCacheSha256=sha(base),resealedPrivateBaseSha256=sha(reb),stagedCount=len(cc),stagedCacheSha256=sha(stage),allOriginalAndStagedAssetHashesVerified=True,stock=stock,derivedHTMLCorrection=diff,changedKeys={k:dict(base=aa.get(k),stage=cc.get(k))for k in sorted(changes|{'./','./index.html'})}))
plan=dict(stage=str(S),runner=runner,runnerSha256=sha(S/runner),manifestSha256=sha(stage),modules='/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules',chromium='/usr/bin/chromium',playwright='1.62.1')
put(W/'dispatch.json',plan)
print(sha(stage))
