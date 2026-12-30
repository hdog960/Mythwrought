import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const root='docs/developer-checkpoints/evidence/', limit=32*1024*1024;
const safe=p=>typeof p==='string'&&p.startsWith(root)&&!/[\0\r\n\\\uFFFD]/.test(p)&&
  !p.split('/').some(s=>!s||s==='..'||s==='.');
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=p=>typeof p==='string'&&/^[a-f0-9]{64}$/.test(p);
const duet=r=>r.schema==='mythwrought.duet.job-ready-handoff.v1';
export const trackedReceiptPair=Symbol('tracked receipt native pair sha256');

// The batch and single readers must use exactly the same companion choices.
function companions(r){
  let report=r.reportSha256??r.jobReportSha256,pair=r.nativePairSha256??r.pairSha256,manifest=r.manifestSha256;
  if(r.schema==='mythwrought.registered-school-one-site-job-proof.v1'){
    const s=r.sites?.[0];
    report=s?.evidence?.gameplay?.artifactSha256;
    pair=s?.evidence?.bearing?.artifactSha256;
    manifest=s?.scope?.runtimeDependenciesSha256;
  }
  const groups=[
    [report,['actual-job-report.json','actual-report.json','stock-report.json','report.json','site-1/actual-job-report.json']],
    [pair,['native-pair.json','pair.json','site-1/native-pair.json']],
    [manifest,['private-manifest.json','nonblock-stage-assets.json','site-1/private-manifest.json',...(r.schema==='mythwrought.dot-verified-job-ready.v1'?['manifest.json']:[])]]
  ];
  if(r.schema==='mythwrought.material-workshop-supplemented-one-site.v1')groups.push([r.coldSupplementSha256,['cold-supplement-report.json']]);
  if(r.visualUnionProofSha256)groups.push([r.visualUnionProofSha256,['visual-union-proof.json']]);
  if(r.secondReportSha256)groups.push([r.secondReportSha256,['owner-packet/artifacts/'+(pin(r.secondReportSha256)?r.secondReportSha256:''),'site-2/actual-job-report.json']]);
  if(r.secondPairSha256)groups.push([r.secondPairSha256,['owner-packet/artifacts/'+(pin(r.secondPairSha256)?r.secondPairSha256:''),'site-2/native-pair.json']]);
  return groups;
}
function matches(groups,digest){
  return groups.every(([expected,names])=>pin(expected)&&names.some(name=>digest(name)===expected));
}
export function verifyCompanionPins(r,read){
  return matches(companions(r),name=>{
    try{const b=read(name);if(Buffer.isBuffer(b))return sha(b);}catch{}
  });
}

// Only full object IDs from the committed tree go to cat-file. Bound both the
// number of requests and binary output bytes, including Git framing.
function readBlobs(ids,consume){
  const list=[...ids];
  for(let i=0;i<list.length;i+=512){
    const chunk=list.slice(i,i+512);
    const batch=(mode,oids)=>execFileSync('git',['--no-replace-objects','cat-file',mode],{
      input:oids.join('\n')+'\n',maxBuffer:limit+65536,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}
    });
    const headers=batch('--batch-check',chunk).toString('ascii').trimEnd().split('\n');
    if(headers.length!==chunk.length)throw Error('Incomplete tracked blob index');
    let pending=[],bytes=0;
    function flush(){
      if(!pending.length)return;
      const data=batch('--batch',pending.map(row=>row.oid));
      let pos=0;
      for(const {oid,header,size} of pending){
        const end=data.indexOf(10,pos);
        if(end<0||data.toString('ascii',pos,end)!==header)throw Error('Unexpected tracked blob');
        const b=data.subarray(end+1,end+1+size);
        pos=end+1+size;
        if(data[pos++]!==10||createHash('sha1').update('blob '+size+'\0').update(b).digest('hex')!==oid)
          throw Error('Invalid tracked blob bytes');
        consume(oid,b);
      }
      if(pos!==data.length)throw Error('Trailing tracked blob bytes');
      pending=[];bytes=0;
    }
    for(const [j,header] of headers.entries()){
      const oid=chunk[j];
      if(header===oid+' missing')continue;
      const size=Number(header.split(' ')[2]);
      if(!Number.isSafeInteger(size)||size<0||header!==oid+' blob '+size)throw Error('Invalid tracked blob header');
      if(size>limit)continue;
      if(bytes+size>limit)flush();
      pending.push({oid,header,size});bytes+=size;
    }
    flush();
  }
}

export function readTrackedPoolReceipts(head,paths){
  const receipts=new Map(),wanted=[...new Set(paths)].filter(safe);
  if(!wanted.length||typeof head!=='string'||!/^[a-f0-9]{40}$/.test(head))return receipts;
  const dir=p=>p.slice(0,p.lastIndexOf('/')+1);
  const tree=execFileSync('git',['--no-replace-objects','--literal-pathspecs','ls-tree','-rz','--full-tree',head,'--',
    wanted.length===1?dir(wanted[0]):root],{maxBuffer:limit,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
  const index=new Map();
  for(const line of tree.toString('utf8').split('\0')){
    const m=/^100[0-9]{3} blob ([a-f0-9]{40})\t(.+)$/s.exec(line);
    if(m&&safe(m[2]))index.set(m[2],m[1]);
  }
  const raw=new Map(),checks=[],needed=new Set();
  readBlobs(new Set(wanted.map(p=>index.get(p)).filter(Boolean)),(oid,b)=>{
    try{raw.set(oid,JSON.parse(b));}catch{} // One malformed receipt cannot authorize any candidate.
  });
  for(const path of wanted){
    const r=raw.get(index.get(path));
    if(!r||typeof r!=='object')continue;
    const groups=duet(r)?[
      [r.evidence?.report,['report.json']],[r.evidence?.manifest,['nonblock-stage-assets.json']],[r.evidence?.native,['native.json']]
    ]:companions(r);
    if(!groups.every(([expected])=>pin(expected)))continue;
    const id=name=>index.get(dir(path)+name);
    for(const [,names] of groups)for(const name of names)if(id(name))needed.add(id(name));
    if(duet(r)&&id('pair.json'))needed.add(id('pair.json'));
    checks.push({path,r,groups,id});
  }
  const hashes=new Map();
  readBlobs(needed,(oid,b)=>hashes.set(oid,sha(b)));
  for(const {path,r,groups,id} of checks){
    const digest=name=>hashes.get(id(name));
    if(!matches(groups,digest))continue;
    if(duet(r)&&!digest('pair.json'))continue;
    receipts.set(path,duet(r)?{...r,[trackedReceiptPair]:digest('pair.json')}:r);
  }
  return receipts;
}

export function readTrackedPoolReceipt(head,path){
  try{return readTrackedPoolReceipts(head,[path]).get(path)??null;}catch{return null;}
}

