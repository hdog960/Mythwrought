import subprocess, os, pathlib, sys, time, json, resource, hashlib
P=pathlib.Path
os.chdir('/workspace/placement')
out=P('/workspace/trials')/sys.argv[1]
out.mkdir()
arglist=['node','tools/civilization/audit-original-city-service-terrain.mjs','/workspace/builder',str(out/'native.json'),sys.argv[2],'mythwrought-world-ascension-v120',*sys.argv[3:]]
arglist[1:1]=['--max-semi-space-size=64','--require','/workspace/trials/timing.cjs']
if 'PROF' in os.environ: arglist[1:1]=['--require','/workspace/trials/profile.cjs']
if 'SAMPLE' in os.environ: arglist[1:1]=['--prof','--no-logfile-per-isolate','--logfile=/workspace/trials/'+sys.argv[1]+'.v8log','--prof-sampling-interval=2500']
def sha(file):return hashlib.sha256(P(file).read_bytes()).hexdigest()
pins={arg.split('=',1)[1]:sha(arg.split('=',1)[1]) for arg in arglist if arg.startswith(('--source-stage=','--hearth-workplaces=','--town-hearth-workplaces='))}
def modified():
 return {file:sha(file) for file in subprocess.check_output(['git','ls-files','-mo','--exclude-standard'],text=True).splitlines() if P(file).exists()}
files=modified()
before=time.monotonic()
with open(out/'log.txt','wb') as log:
 try:
  proc=subprocess.run(arglist,stdout=log,stderr=subprocess.STDOUT,timeout=89.25,env={**os.environ,'MW_INSTITUTION_ROAD_TRACE':'1'})
  status=proc.returncode
 except subprocess.TimeoutExpired: status=124
elapsed=round((time.monotonic()-before)*1000)
r=resource.getrusage(resource.RUSAGE_CHILDREN)
record=dict(budgetMs=90000,elapsedMs=elapsed,cpuMs=round(1000*(r.ru_utime+r.ru_stime)),exit=status,args=arglist,pins=pins,files=files,unchanged=files==modified(),outputs={f.name:sha(f) for f in out.iterdir()})
(out/'run.json').write_text(json.dumps(record,indent=2)+'\n')
print(out, status,elapsed, 'ms'); print((out/'log.txt').read_text()[-1400:])
