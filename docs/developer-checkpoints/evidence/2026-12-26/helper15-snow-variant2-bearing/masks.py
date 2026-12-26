import os, json, collections,hashlib
from pathlib import Path
dir=Path(os.environ['TMPDIR'])
def rect(cells):
  sets={}
  for x,y,z in sorted(cells,key=lambda p:(p[2],p[0])):
    runs=sets.setdefault(z,[])
    if runs and runs[-1][1]==x-1:runs[-1][1]=x
    else:runs.append([x,x])
  out=[]
  for z,runs in sets.items():
    for x,u in runs:
      prev=next((a for a in out if a[:2]==[x,u] and a[3]==z-1),None)
      if prev:prev[3]=z
      else:out.append([x,u,z,z])
  return out
for n in ['small','medium','large']:
  p=dir/'frozen'/('r3_watchtower_snow_'+n+'_2.json')
  b=json.loads(p.read_bytes())
  cells={(x,y,z):(a,m['role']) for m in b['modules'] for x,y,z,a,*_ in m['cells']}
  def role(name):return [c for c,v in cells.items() if v==('pack5:081',name)]
  floors,tops,insets=map(role,['floor','roof','regional-inset'])
  below=lambda c:cells.get((c[0],c[1]-1,c[2]),('empty',''))
  roots=[(x,y,z) for x,y,z in tops if (x,1,z) in floors and all(cells.get((x,t,z),('',))[0]=='pack1:002' for t in range(2,y))]
  print(n,b['envelope'],b['openings'],len(cells),collections.Counter(a for a,m in cells.values()))
  for arr in [floors,tops,insets,roots]:
    print(len(arr),set(p[1] for p in arr),collections.Counter(below(p) for p in arr),rect(arr) if arr!=insets else insets)
  print('minX,Y,Z',list(map(min,zip(*(floors+tops+insets)))))
