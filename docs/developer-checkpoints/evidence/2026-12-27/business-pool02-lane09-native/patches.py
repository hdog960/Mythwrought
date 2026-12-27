"""Read local #614 Git objects. Rebuild the two alternative deltas separately in scratch areas."""
import re,subprocess,tempfile,hashlib,json
from pathlib import Path
here=Path(__file__).resolve().parent
base='0d877b0578aabd1c469ed6a2ca013a1f2f1ad944'
def run(*args):return subprocess.check_output(args)
def sha(b):return hashlib.sha256(b).hexdigest()
def audit(relative,expected,single):
 p=here/relative
 assert sha(p.read_bytes())==expected
 with tempfile.TemporaryDirectory() as temp:
  w=Path(temp)
  items=re.findall(r'^diff --git a/([^ ]+) b/[^\n]+\nindex ([0-9a-f]+)\.\.([0-9a-f]+) ',p.read_text(),re.M)
  assert len(items)==3
  for file,old,new in items:
   t=w/file;t.parent.mkdir(parents=True,exist_ok=True)
   t.write_bytes(run('git','show',base+':'+file))
   assert run('git','hash-object',str(t)).decode().strip()==old
  for arg in [['--check'],[]]:subprocess.run(['git','apply',*arg,str(p)],check=True,cwd=w)
  for file,old,new in items:
   assert run('git','hash-object',str(w/file)).decode().strip()==new
   if single:assert (w/file).read_bytes()==Path(file).read_bytes()
  code=(w/'src/civilization/original-arcane-retail.mjs').read_bytes()
  assert (b'key: "moonbough"' in code)==(not single)
  block=code.split(b'key: "granitevial",')[1].split(b'\n  }),')[0]
  digest=sha((w/'tools/civilization/audit-original-city-service-terrain.mjs').read_bytes())
  if not single:
   for log in (here/'sites').glob('*/native-run.json'):
    assert json.loads(log.read_bytes())['auditSha256']==digest
  print(relative,'audit',digest,'Granitevial',sha(block))
  return block
assert audit('screen/native-audit.patch.txt','8d850de425cb8ead9cd251b49d143e346fd73d125b5857eac407b74973497dae',False)==audit('Lane02-09.patch','afdbc9d46248d921d6f2eeb89bd540e1506989501c47e25491176281d6c2f347',True)
