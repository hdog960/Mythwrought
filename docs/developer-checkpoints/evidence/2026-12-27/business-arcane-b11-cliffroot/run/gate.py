from config import *
tag=sys.argv[1]
out=W/tag
pr=j(out/'root-check.json')
dp=j(out/'deps.json')
idn=pr['source']
aliases=j(W/'aliases.json')
for k,k2 in aliases.items():
 assert k=='tests/'+k2[4:] and k2.startswith('src/') and (S/k).samefile(S/k2)
 assert dp['pins'][k]==sha(S/k)==cc['./'+k2]==sha(G/k2)
assert dp['ready'] and dp['manifestSha256']==sha(stage)
pre,done=[json.loads(line) for line in (R/(tag+'-preflight.log')).read_text().splitlines()if line.startswith('{') and ('"workerId"' in line or '"exitCode"' in line)]
assert done['exitCode']==0 and pre['ready'] and not pre['installed']
assert pre['healthCapability']==dict(state='requires-live-authority-observation',reason='signed-single-shop-needs-live-durable-owner-binding',measured=False)
assert pre['pairSha256']==idn['pairSha256'] and pre['manifestSha256']==sha(stage)==done['manifestSha256'] and done['runnerSha256']==dp['runnerSha256']==plan['runnerSha256']
assert pre['scope']['site']==pr['site'] and pre['plot']==dict(canonicalId=idn['canonicalId'],sourceVersion=idn['sourceVersion'],origin=pr['origin'],turns=0)
assert pre['ware']==idn['ware'] and pre['classification']==idn['classification']
v=j(out/'exterior-plan.json')
assert pre['warmExteriorPlanVerified'] and not v['uncovered'] and pre['warmExteriorViews']==len(v['views'])==2 and pre['warmExteriorOwners']==len(v['owners'])==(29 if tag=='c0'else 15)
assert v['pairSha256']==idn['pairSha256'] and v['nativeReportSha256']==idn['nativeSha256'] and v['manifestSha256']==sha(stage)
assert pre['workerId']==pr['site']+':'+('cliffroot' if tag=='c0'else 'mossvial')+':shopkeeper'
if tag=='mv5' and '--actual' in sys.argv:assert (W/'c0/actual/report.json').exists() and not list((W/'c0/actual/profile').glob('SingletonLock'))
put(out/'verified-preflight.json',dict(preflight=pre,dispatch=done,manifest=sha(stage),runner=plan['runnerSha256'],exteriorPlanSha256=sha(out/'exterior-plan.json'),extraTestPaths=sha(W/'aliases.json'),allExtraPathsIdenticalToSealedSources=True))
print(pre['healthCapability'],pre['workerId'])
