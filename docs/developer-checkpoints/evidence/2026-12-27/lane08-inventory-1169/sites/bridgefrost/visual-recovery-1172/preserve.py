from pathlib import Path as P
import hashlib,json,sys,shutil,zipfile,os
here=P(__file__).resolve().parent
root=here.parent
play=root/'inv1163-play-bridgefrost-2'
original=play/'profile'
stage=root/'inv1163-stage-bridge'
e=here/'evidence'
d=e/'original'
sha=lambda b:hashlib.sha256(b).hexdigest()
h=lambda p:sha(p.read_bytes())
dump=lambda d:(json.dumps(d,indent=2)+'\n').encode()
def tree(base):
 files=sorted(p for p in base.rglob('*'))
 assert all(not p.is_symlink() and (p.is_file() or p.is_dir()) for p in files)
 assert not list(base.glob('Singleton*'))
 lst=[[p.relative_to(base).as_posix(),p.stat().st_size,h(p)] for p in files if p.is_file()]
 return dict(sha256=sha(dump(lst)),files=len(lst),bytes=sum(t[1]for t in lst))
zipfilePath=root/'Lane08-1163-Inventory.zip'
assert h(zipfilePath)=='cc13b9af7bc1f7dac2fa69e3bb807ec2a0dc66b44f1e4b6f13e69363d813fdb9'
with zipfile.ZipFile(zipfilePath) as z:
 files={name.split('/',2)[2]:z.read(name)for name in z.namelist() if name.startswith('sites/bridgefrost/') and not name.endswith('/')}
 assert all((root/'inv-proof/sites/bridgefrost'/n).read_bytes()==b for n,b in files.items())
 assert all((play/n).read_bytes()==b for n,b in files.items() if (play/n).is_file())
 assert files['local-verification.json']==(here/'held-verification.json').read_bytes()
r=json.loads(files['report.json']);a=json.loads(files['visit-audit.json'])
assert sha(files['report.json'])=='f66c4c34b919168447b4aa2c596fd9fa03966b332ae41a0830bee55e03c94d72'
assert h(stage/'nonblock-stage-assets.json')==r['manifestSha256'] and h(stage/'inv1163-continue.mjs')==r['runnerSha256']
assert r['cold']['originState']=='ECONNREFUSED'
names=['Default/History',*['Default/Sessions/'+s['name']for s in a['sessions']],'Default/Local Storage/leveldb/000004.log','Default/IndexedDB/http_127.0.0.1_39697.indexeddb.leveldb/000003.log']
assert [h(original/k)for k in names[:3]]==[a['documentHistory']['sha256']]+[s['sha256']for s in a['sessions']]
assert files['cold-ledger.json'] in (original/names[-1]).read_bytes()
assert files['cold-workday.json'] in (original/names[-2]).read_bytes()
treepin=tree(original)
if sys.argv[1]=='first':
 d.mkdir()
 for n in ['report.json','receipt.json','local-verification.json','visit-audit.json','ledger.json','workday.json','cold-ledger.json','cold-workday.json','private-manifest.json','role-source.json','contract.json']:
  (d/n).write_bytes(files[n])
 for k in names:
  dst=d/'profile'/k;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(original/k,dst)
 pins={n:sha(b)for n,b in files.items()}
 proof=dict(archiveSha256=h(zipfilePath),archiveRows=pins,closedProfile=treepin,rawFiles={n:h(original/n) for n in names})
 (e/'preserved.json').write_bytes(dump(proof))
else:assert treepin==json.loads((e/'preserved.json').read_text())['closedProfile']
if sys.argv[1]=='final':
 (e/'unchanged.json').write_bytes(dump(dict(profileAfter=treepin,archiveSha256=h(zipfilePath),reportSha256=h(play/'report.json'),evidenceFilesChecked=len(files),matches=True)))
else:
 dst=here/sys.argv[1]/'profile'
 dst.parent.mkdir()
 shutil.copytree(original,dst,copy_function=shutil.copy2)
 clone=tree(dst)
 assert clone==treepin and all(not os.path.samefile(f,dst/f.relative_to(original)) for f in original.rglob('*') if f.is_file())
 (dst.parent/'clone.json').write_bytes(dump(dict(original=treepin,beforeLaunch=clone,independentFiles=True)))
print(treepin)
