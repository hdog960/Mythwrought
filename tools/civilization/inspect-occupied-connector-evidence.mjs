// Read-only evidence for one original added to an already occupied village through its own connector road.
// Every connector fact is recomputed from original bytes opened by digest. Nothing here edits, completes or
// re-signs a captured artifact, and nothing here is a receipt, policy, placement grant or catalog approval.
// See inspect-occupied-connector-evidence.md.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {isDeepStrictEqual as same} from 'node:util';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementReceiptReference} from '../../src/civilization/placement-stage.mjs';
import {harnessClosure} from './prefab-intrinsic-reuse.mjs';

export const occupiedConnectorSchema='mythwrought.prestige-occupied-connector-evidence.v1';
export const runnerAllowlistSchema='mythwrought.prestige-runner-allowlist.v1';
export const occupiedSupplementSchema='mythwrought.prestige-occupied-connector-supplement.v1';
const launcherPath='tests/civ-prestige-initial-road-browser.mjs';
const helperPath='tests/helpers/civ-prestige-cold-custody.mjs';
const codecPath='src/civilization/placement-stage.mjs',sealPath='nonblock-stage-assets.json';
const PAVER=71;
const json=JSON.stringify,sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(json(v));
const isPin=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const banks=image=>Object.fromEntries(Object.entries(image).map(([k,v])=>[k,hash(v)]));
const identity=({canonicalId,sourceVersion,origin,turns})=>({canonicalId,sourceVersion,origin,turns});
const grants=Object.freeze({receiptIssued:false,placementAuthority:false,catalogAuthority:false,ownerReviewRequired:true});

class Finding extends Error {constructor(state,reason){super(reason);this.state=state;}}
const need=(ok,reason)=>{if(!ok)throw new Finding('refused',reason);};
// A field or artifact the capture never recorded is named and held. It is never derived in its place.
const have=(value,name)=>{if(value===undefined||value===null)throw new Finding('hold','missing original evidence: '+name);return value;};
const exact=(value,keys,name)=>need(value&&typeof value==='object'&&same(Object.keys(value).sort(),[...keys].sort()),'invalid '+name+' layout');
const parse=(bytes,name)=>{try{return JSON.parse(bytes);}catch{throw new Finding('refused','unreadable '+name);}};
const pinned=(bytes,expected,name)=>{
  need(Buffer.isBuffer(bytes)&&isPin(expected)&&sha(bytes)===expected,'wrong independent pin for '+name);
  return parse(bytes,name);
};
const strings=function*(value){
  if(typeof value==='string')yield value;
  else if(value&&typeof value==='object')for(const child of Object.values(value))yield* strings(child);
};

/** Files of one immutable commit, read from the object store and never from the working tree. */
export function openBuild(root,commit){
  need(/^[a-f0-9]{40}$/.test(commit??''),'invalid build commit');
  const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:1<<28,stdio:['ignore','pipe','ignore']});
  try{git('cat-file','-e',commit+'^{commit}');}catch{throw new Finding('hold','missing original evidence: build commit '+commit);}
  const cache=new Map(),paths=new Map();
  for(const row of String(git('ls-tree','-r','-z',commit)).split('\0')){
    const m=/^\d+ blob ([a-f0-9]{40})\t(.+)$/.exec(row);if(m)paths.set(m[2],m[1]);
  }
  const read=path=>{
    if(!cache.has(path)){const id=paths.get(path);let bytes=null;if(id)try{bytes=git('cat-file','blob',id);}catch{}cache.set(path,bytes);}
    return cache.get(path);
  };
  // A path hint accelerates the exact same traversal; unknown paths still resolve normally.
  read.prime=hint=>{
    const pending=[...new Set(hint)].filter(p=>paths.has(p)&&!cache.has(p));if(!pending.length)return;
    const ids=pending.map(p=>paths.get(p)),out=execFileSync('git',['cat-file','--batch'],{cwd:root,input:ids.join('\n')+'\n',maxBuffer:1<<28,stdio:['pipe','pipe','ignore']});
    let offset=0;for(let i=0;i<ids.length;i++){
      const end=out.indexOf(10,offset),m=/^([a-f0-9]{40}) blob (\d+)$/.exec(out.subarray(offset,end).toString());
      need(end>=offset&&m&&m[1]===ids[i],'unexpected batch object');const size=Number(m[2]);offset=end+1;
      need(Number.isSafeInteger(size)&&size>=0&&out[offset+size]===10,'truncated batch object');cache.set(pending[i],out.subarray(offset,offset+size));offset+=size+1;
    }
    need(offset===out.length,'trailing batch object bytes');
  };
  read.objectId=path=>paths.get(path)??null;
  return read;
}
const closureOf=(root,entry,read)=>harnessClosure(root,entry,async file=>{
  const bytes=read(relative(resolve(root),file).split(sep).join('/'));
  if(!bytes)throw Error('missing');
  return bytes;
});

/** The stock before-image checks of prepublish-prestige.mjs, all evaluated so a refusal names its cause. */
export function stockBeforeGate(pair,baseline){
  const {scope,placement,paving,planBytes}=pair,plan=JSON.parse(planBytes);
  const a=openVillagePlacementStage(placement,scope).stage,b=openVillagePlacementStage(paving,scope).stage;
  const checks={
    consecutive:consecutiveVillageRoadStages(placement,paving,scope),
    noExtension:Boolean(a&&b&&!a.extension&&!b.extension&&b.road?.length),
    planScope:same(plan.scope,scope),planBefore:plan.beforeSha256===baseline,
    imageBefore:Boolean(a)&&hash(a.before)===baseline,chained:Boolean(a&&b)&&same(a.staged,b.before),
    soleCandidate:Boolean(a&&b)&&same(a.plots,[{...plan.original,...plan.pose}])&&same(b.plots,a.plots),
    wholeRoad:Boolean(b)&&same(b.road,plan.road?.cells),
  };
  const failed=Object.keys(checks).filter(k=>!checks[k]);
  return {accepts:failed.length===0,failed,plan,placed:a,paved:b};
}

function ownerRows(raw){
  const rows=new Map();
  const walk=value=>{
    if(Array.isArray(value)){
      if(value.length>3&&value.slice(0,3).every(Number.isSafeInteger))return void rows.set(value.slice(0,3).join(),json(value));
      value.forEach(walk);
    }else if(value&&typeof value==='object'){
      if(Array.isArray(value.at)&&value.at.length===3&&value.at.every(Number.isSafeInteger))return void rows.set(value.at.join(),json(value));
      Object.values(value).forEach(walk);
    }
  };
  if(typeof raw==='string')walk(JSON.parse(raw));
  return rows;
}
const column=key=>{const [x,,z]=key.split(',');return x+','+z;};

/** Earlier owners must survive byte for byte, and no new row may enter a column that an earlier owner holds. */
export function inspectRetainedOwners({before,staged}){
  need(same(Object.keys(before),Object.keys(staged)),'different owner banks');
  const held=new Set(),touched=new Set(),rows={};
  const read=Object.keys(before).filter(k=>k!=='profile').map(bank=>[bank,ownerRows(before[bank][0]),ownerRows(staged[bank][0])]);
  need(same(before.profile,staged.profile),'world profile changed');
  for(const [bank,was] of read)for(const key of was.keys())held.add(column(key));
  for(const [bank,was,now] of read){
    const lost=[...was].filter(([key,row])=>now.get(key)!==row).map(([key])=>key);
    need(!lost.length,'changed earlier '+bank+' owner at '+lost.slice(0,3).join(' '));
    const added=[...now.keys()].filter(key=>!was.has(key));
    need(added.length||before[bank][0]===staged[bank][0],'unexplained '+bank+' change');
    for(const key of added)touched.add(column(key));
    rows[bank]={kept:was.size,added:added.length};
  }
  const entered=[...touched].filter(c=>held.has(c));
  need(!entered.length,'new write inside '+entered.length+' earlier owner column(s): '+entered.slice(0,3).join(' '));
  return {rows,held,touched};
}

/** Rebuild an uncommitted runner from its sealed stock file and listed patches, then bind its whole import closure. */
export async function authenticateRunner({root,row,artifact,inspect}){
  exact(row,['runner','helper','stockRunner','patches','commit','seal','closureSha256','fields',...(Object.hasOwn(row,'closurePaths')?['closurePaths']:[])],'runner allowlist row');
  if(row.closurePaths)need(Array.isArray(row.closurePaths)&&row.closurePaths.length<=10000&&row.closurePaths.every(p=>typeof p==='string'&&/^[\w./-]+$/.test(p)&&!p.split('/').includes('..')),'invalid closure path hint');
  need([row.runner,row.helper,row.stockRunner,row.seal,row.closureSha256,...row.patches].every(isPin),'invalid runner allowlist pin');
  const read=openBuild(root,row.commit),seal=have(read(sealPath),'seal of build '+row.commit);
  need(sha(seal)===row.seal,'listed build does not hold the listed seal');
  const stock=have(read(launcherPath),'stock launcher');
  need(sha(stock)===row.stockRunner,'listed stock launcher is not in that build');
  const dir=mkdtempSync(join(tmpdir(),'occupied-runner-'));
  try{
    const names=new Set([launcherPath,helperPath]);
    const place=path=>{const to=join(dir,path);if(!existsSync(to)){mkdirSync(dirname(to),{recursive:true});writeFileSync(to,have(read(path),path));}};
    place(launcherPath);if(read(helperPath))place(helperPath);
    for(const pin of row.patches){
      const patch=artifact(pin,'runner patch '+pin);
      const pairs=[...String(patch).matchAll(/^--- ([^\t\r\n]+)\r?\n\+\+\+ ([^\t\r\n]+)/gm)];
      const clean=p=>p==='/dev/null'?null:p.replace(/^[ab]\//,'');
      need(pairs.length&&pairs.every(m=>{const a=clean(m[1]),b=clean(m[2]);return b&&(!a||a===b)&&/^(tests|tools)\/[\w./-]+$/.test(b)&&!b.split('/').includes('..');}),'runner patch reaches outside test tooling or deletes/renames a file');
      for(const m of pairs){const a=clean(m[1]),b=clean(m[2]);if(a)place(a);else {need(!read(b)&&!existsSync(join(dir,b)),'new runner file already exists in stock');mkdirSync(dirname(join(dir,b)),{recursive:true});}names.add(b);}
      try{execFileSync('git',['-c','core.autocrlf=false','apply','--whitespace=nowarn','-'],{cwd:dir,input:patch,stdio:['pipe','ignore','ignore'],
        env:{...process.env,GIT_CEILING_DIRECTORIES:dirname(dir)}});}catch{need(false,'runner patch does not apply to the sealed stock launcher');}
    }
    const built=path=>names.has(path)?readFileSync(join(dir,path)):read(path);
    need(sha(built(launcherPath))===row.runner,'listed patches do not reproduce the listed runner');
    need(built(launcherPath).equals(artifact(row.runner,'original runner')),'archived runner bytes differ');
    need(sha(built(helperPath))===row.helper,'reconstructed custody helper differs');
    if(row.closurePaths)read.prime(row.closurePaths);
    const closure=await closureOf(root,launcherPath,built),assets=JSON.parse(seal).assets;
    const unread=closure.filter(([,h])=>!h).map(([p])=>p);
    need(!unread.length,'unreadable runner import '+unread.join(', '));
    need(!closure.some(([p])=>p.startsWith('src/')&&!Object.hasOwn(assets,'./'+p)),'runner included unstamped runtime source');
    const edited=closure.filter(([p,h])=>Object.hasOwn(assets,'./'+p)&&assets['./'+p]!==h).map(([p])=>p);
    need(!edited.length,'runner used unsealed runtime source '+edited.join(', '));
    need(hash(closure)===row.closureSha256,'runner closure '+hash(closure)+' is not the reviewed '+row.closureSha256);
    const release=/const ASSET_RELEASE='([^']+)'/.exec(String(read('sw-m5.js')))?.[1];
    // The genuine helper measures the launcher stored beside it, so its own unmodified check applies to this exact runner.
    const custody=await import(pathToFileURL(join(dir,helperPath)).href);
    const value=await inspect({release,checkColdCustody:custody.checkColdCustody});
    return {value,closure};
  }finally{const target=resolve(dir),parent=resolve(tmpdir());need(dirname(target)===parent&&target.startsWith(parent+sep+'occupied-runner-'),'unexpected temporary runner directory');rmSync(target,{recursive:true,force:true});}
}

const pinNames=['envelope','pair','report','launch','extension','priorPlacement','priorPaving','contract'];
const stockReportFields=['scope','identity','plot','expected','pairPin','manifestPin','release','planSha256','beforeSha256','expectedBanks',
  'mounted','route','errors','before','saved','cold','inward','outward','front','inside','returnView','frontResidency','returnResidency',
  'ownerCoverage','settingsSave','originClosed','browserCustody','ok'];
const pointer=(value,path)=>path.split('/').slice(1).reduce((v,k)=>v?.[k.replaceAll('~1','/').replaceAll('~0','~')],value);
const quietly=run=>{try{return run()===true;}catch{return false;}};

export function inspectReport({r,audit,launch,artifact,runner,fields,facts,seal,release,checkColdCustody}){
  const {pins,scope,subject}=audit,{plan,extension,earlier,road,added,priorDigests,pairDigests}=facts;
  for(const key of stockReportFields)have(r[key],'report.'+key);
  const worldScope={site:scope.site,seed:scope.seed,generator:scope.generator};
  const candidate={canonicalId:subject.canonicalId,sourceVersion:subject.sourceVersion,...plan.pose};
  need(same(r.scope,worldScope)&&r.identity.biome===scope.biome&&r.identity.classification===scope.classification,'different report scope');
  need(same(r.plot,candidate),'different report building');
  need(r.pairPin===pins.pair&&r.manifestPin===seal&&r.release===release,'different report pair or build');
  need(r.planSha256===facts.planSha256&&r.beforeSha256===plan.beforeSha256,'different report plan or before-image');
  need([priorDigests,pairDigests].some(d=>same(r.expected,d)),'unknown report stage digests');
  const reference=villagePlacementReceiptReference(worldScope,pins.extension,'extension',extension.extension);
  if(fields.schema==='occupied-connector-captured-v1'){
    exact(fields,['schema'],'runner report fields');
    const c=have(r.connector,'report.connector');
    need(c.reference===reference&&same(c.roster,extension.plots)&&same(c.predecessor,priorDigests)&&same(c.native,pairDigests),'captured connector reference, roster or stages differ');
    need(same(c.before,banks(extension.before))&&same(c.after,banks(extension.staged)),'captured connector owners differ');
    need(c.roadRowsSha256===hash(facts.priorRoadRows)&&c.addedRowsSha256===hash(facts.addedRoadRows),'captured connector road rows differ');
    need(r.cold.extension?.reference===reference&&same(r.cold.extension.plots,extension.plots)&&same(r.cold.extension.base,earlier)&&same(r.cold.extension.indexed,priorDigests)&&r.cold.extension.ownerRows===true,'cold open does not reproduce original connector');
  }else{
    // Other reviewed runners may have their own explicit field layout.
    exact(fields,['extension','priorPlots','priorPaving','priorOwners'],'runner report fields');
    const reads={extension:v=>v===pins.extension||v===reference,priorPlots:v=>same(v.map(identity),earlier),
      priorPaving:v=>v===pins.priorPaving||same(v.map(c=>typeof c==='string'?c:(c.at??c).join()),road),
      priorOwners:v=>v===hash(extension.before)||same(v,banks(extension.before))};
    for(const [key,path] of Object.entries(fields)){
      need(typeof path==='string'&&path.startsWith('/'),'invalid runner field '+key);
      const value=have(pointer(r,path),'report'+path.replaceAll('/','.')+' ('+key+')');
      need(quietly(()=>reads[key](value)),'report '+key+' differs from the original bytes');
    }
  }
  need(same(r.before,r.saved)&&same(r.before,r.cold),'installed state changed across Save or cold open');
  const c=r.cold,after=banks(extension.staged);
  need(same(c.revisions,[1,2,3]),'installed save is not the revision-three extension');
  need(same(c.banks,after)&&same(r.expectedBanks,after),'installed owners differ from the extension');
  need([priorDigests,pairDigests].some(d=>same(c.expected,d))&&same(c.faults,[]),'unknown installed stages or upload faults');
  need([road,road.concat(added)].some(d=>same(c.roads,d)),'different installed road index');
  need([added.length,road.length+added.length].includes(c.blocks.length)&&c.blocks.every(id=>id===PAVER),'connector pavers not observed');
  need(r.ok===true&&r.settingsSave==='World edits verified and saved'&&r.originClosed==='ECONNREFUSED'&&same(r.errors,[]),'Save or offline recovery did not pass');
  const walk=r.mounted.walk;
  need(walk?.forward?.ok===true&&walk.reverse?.ok===true,'native entrance walk');
  const covers=([x,y,z])=>r.route.some(([a,h,b])=>Math.floor(a)===x&&Math.floor(b)===z&&Math.abs(h-y)<.18);
  need(plan.road.route.every(covers)&&plan.approaches.flat().every(covers)&&covers(walk.entrance.at),'route skips the connector or entrance');
  for(const [trip,points] of [[r.inward,r.route],[r.outward,r.route.toReversed()]]){
    need(same(trip.completed.map(s=>s.point),points)&&trip.completed.every(({point:[x,y,z],reached:p})=>p.onGround===true&&p.creative===false&&
      p.seed===scope.seed&&Math.abs(p.feet-y)<=.025&&Math.hypot(p.x-x,p.z-z)<=.18),'incomplete grounded walk');
  }
  for(const key of ['front','inside','returnView'])artifact(r[key],key+' picture');
  for(const view of [r.frontResidency,r.returnResidency])for(const [sample,min] of [[view.before,4],[view.after,1]])
    need(sample.ok===true&&sample.consecutive>=min&&sample.last.ready===true&&['missing','pending','faults'].every(k=>same(sample.last[k],[])),'exterior was not resident');
  const {keys,hits}=r.ownerCoverage;
  need(keys?.length>0&&hits.every(h=>h.count>=4)&&same(hits.map(h=>h.key).sort(),keys),'building sections not observed');
  need(launch.reportSha256===pins.report&&launch.launcherSha256===runner,'launch record names a different report or runner');
  try{checkColdCustody(r.browserCustody,launch);}catch(e){need(false,'stock cold custody: '+String(e.message).split('\n')[0]);}
  const [warm,cold]=launch.sessions,url=new URL('/?alpha-preview',warm.visits[0]).href;
  need(launch.sessions.length===2&&/^http:\/\/127\.0\.0\.1:\d+\/preboot$/.test(warm.visits[0])&&same(warm.visits,[warm.visits[0],url])&&same(cold.visits,[url])&&
    launch.launcherModifiedMs<=warm.createdMs&&warm.createdMs<=launch.frontMs&&launch.frontMs<launch.returnMs&&launch.returnMs<cold.createdMs&&
    warm.modifiedMs<cold.createdMs&&cold.createdMs<=launch.reportMs&&warm.sha256!==cold.sha256,'browser session chronology');
  return {stops:r.route.length,sessions:launch.sessions.map(s=>s.sha256)};
}

/** Stock checkStage for a village that already holds earlier fixtures: only the added rows are the candidate's. */
function inspectMounted(mounted,extension,origin,resolveDoor){
  const at=local=>local.map((n,i)=>n+origin[i]),cells=JSON.parse(extension.staged.pack2[0]??'{}').cells??[];
  for(const door of mounted.doors){
    const {state,blockId}=resolveDoor(door.asset,door.yaw,{open:door.initialOpen});
    for(const p of door.cells)need(same(cells.filter(c=>same(c.slice(0,3),at(p))),[[...at(p),blockId,state]]),'different installed door');
  }
  const entries=image=>new Map((JSON.parse(image.pack5[0]??'{}').entries??[]).map(c=>[c.slice(0,3).join(),c]));
  const was=entries(extension.before),now=[...entries(extension.staged)].filter(([k])=>!was.has(k));
  const fixtures=mounted.staticPlacements.filter(c=>c.asset.startsWith('pack5:'));
  need(now.length===fixtures.length,'different installed fixture count');
  const table=new Map(now);
  for(const c of fixtures)need(same(table.get(at(c.at).join()),[...at(c.at),c.asset,['north','east','south','west'].indexOf(c.orientation),c.variant]),'different installed fixture');
}

/**
 * auditBytes and allowlistBytes are pinned by digests the owner holds independently of the packet.
 * readArtifact(digest) returns original bytes or null. mounted is the stock reviewed overlay of the original.
 * States: consistent-for-owner-review, hold (names what is missing), refused (names what is wrong).
 */
export async function inspectOccupiedConnector({root=process.cwd(),auditBytes,expectedAuditSha256,allowlistBytes,expectedAllowlistSha256,readArtifact,mounted,readerCommit}){
  let progress={};
  try{
    const audit=pinned(auditBytes,expectedAuditSha256,'occupied connector record');
    exact(audit,['schema','made','subject','scope','pins'],'occupied connector record');
    need(audit.schema===occupiedConnectorSchema,'unknown occupied connector schema');
    exact(audit.made,['at','by','capture'],'maker');
    need(audit.made.capture===false&&Number.isFinite(Date.parse(audit.made.at))&&audit.made.by,'record must say when and by whom it was made, and that it is not a capture');
    const {pins,scope,subject}=audit;
    exact(subject,['canonicalId','sourceVersion','placementContractSha256'],'subject');
    exact(scope,['site','seed','generator','classification','biome'],'scope');
    exact(pins,['runner',...pinNames,...(Object.hasOwn(pins,'supplement')?['supplement']:[])],'pin');
    need(Object.values(pins).every(isPin)&&new Set(Object.values(pins)).size===Object.keys(pins).length,'invalid or repeated pin');
    const allowlist=pinned(allowlistBytes,expectedAllowlistSha256,'runner allowlist');
    need(allowlist.schema===runnerAllowlistSchema&&Array.isArray(allowlist.runners),'unknown runner allowlist schema');
    const rows=allowlist.runners.filter(row=>row.runner===pins.runner);
    need(rows.length===1,'runner is not on the reviewed allowlist');
    const [row]=rows,embedded=new Map();
    const artifact=(digest,name)=>{
      need(isPin(digest),'invalid artifact digest for '+name);
      const bytes=have(readArtifact(digest)??embedded.get(digest),name+' '+digest),raw=Buffer.from(bytes);
      need(sha(raw)===digest,'changed '+name);
      return raw;
    };
    // An exact record stored inside an authenticated original is still that record: its digest identifies it.
    const open=name=>{const body=parse(artifact(pins[name],name),name);
      for(const text of strings(body))if(text.length>64)embedded.set(sha(text),Buffer.from(text));return body;};
    const envelope=open('envelope'),pair=open('pair'),r=open('report'),launch=open('launch');
    const pairLayouts=[['scope','placement','paving','planBytes'],['scope','proposal','placement','paving','planBytes']];
    need(pairLayouts.some(keys=>same(Object.keys(pair).sort(),[...keys].sort())),'invalid original pair layout');
    const worldScope={site:scope.site,seed:scope.seed,generator:scope.generator};
    need(same(pair.scope,worldScope),'original pair is from another site');
    const record=name=>String(artifact(pins[name],name)),stage=(name,bytes)=>{
      const {stage:value}=openVillagePlacementStage(bytes,worldScope);need(value,'stock codec refused '+name);return value;};
    const priorPlacement=record('priorPlacement'),priorPaving=record('priorPaving');
    need(consecutiveVillageRoadStages(priorPlacement,priorPaving,worldScope),'earlier stages are not consecutive');
    const prior=stage('priorPaving',priorPaving),extension=stage('extension',record('extension'));
    need(extension.extension&&!extension.road&&!extension.service,'not a revision-three extension record');
    const candidateId=subject.canonicalId,earlier=extension.plots.filter(p=>p.canonicalId!==candidateId).map(identity);
    need(earlier.length>0,'village was not occupied: use the stock first-road path');
    need(same(earlier,prior.plots.map(identity)),'different earlier buildings');
    need(same(extension.before,prior.staged),'extension does not start from the earlier saved village');
    // The stock gate reads the building's own pair, so its baseline is the settled village just before this building.
    const baseline=hash(extension.before),gate=stockBeforeGate(pair,JSON.parse(pair.planBytes).beforeSha256);
    progress={stockBeforeGate:{accepts:gate.accepts,failed:gate.failed,baselineSha256:gate.plan.beforeSha256}};
    need(gate.accepts,'stock before-image gate refuses the original pair: '+gate.failed.join(', '));
    const {plan,placed,paved}=gate;
    need(same(plan.original,{canonicalId:candidateId,sourceVersion:subject.sourceVersion})&&plan.pose.turns===0,'plan is for another original or pose');
    if(plan.beforeSha256!==baseline)throw new Finding('hold','missing original evidence: the terrain change between the saved village '+baseline+' and the plan before-image '+plan.beforeSha256);
    need(same(extension.plots.at(-1),placed.plots[0])&&extension.plots.length===earlier.length+1,'extension does not add exactly this building');
    need(same(extension.staged,paved.staged),'extension does not end in the original pair\'s saved village');
    const contract=parse(artifact(pins.contract,'placement contract'),'placement contract');
    need(hash(contract)===subject.placementContractSha256&&contract.canonicalId===candidateId&&contract.sourceVersion===subject.sourceVersion,'different placement contract');
    const owners=inspectRetainedOwners(extension);
    const [x,,z]=plan.pose.origin,[width,,depth]=contract.dimensions,edge=contract.setbacks;
    const reviewed=new Set([...plan.road.cells.map(c=>c.at),...plan.road.route,...plan.approaches.flat()].map(at=>at[0]+','+at[2]));
    const stray=[...owners.touched].filter(c=>{const [cx,cz]=c.split(',').map(Number);
      return !reviewed.has(c)&&!(cx>=x-edge&&cx<x+width+edge&&cz>=z-edge&&cz<z+depth+edge);});
    need(!stray.length,'write outside the reviewed plot and road at '+stray.slice(0,3).join(' '));
    const road=prior.road.map(c=>c.at.join()),added=paved.road.map(c=>c.at.join());
    need(!added.some(at=>road.includes(at)),'connector repeats an earlier paver');
    const named=new Set();
    for(const text of strings(envelope)){named.add(text);if(text.length>64)named.add(sha(text));}
    const inEnvelope=digest=>named.has(digest);
    // The original envelope may precede the occupied revision. Authenticate its exact pair and separately pinned report.
    if(envelope.schema==='kestrel.saffronacre.detached-inputs.v1'){
      exact(envelope,['schema','pins','manifest','sourceVersion','localStops'],'legacy connector envelope');
      exact(envelope.pins,['pair','prior','receipt','source','intrinsic','parcel','preflight','readback'],'legacy connector pins');
      need(Object.values(envelope.pins).every(isPin)&&envelope.pins.pair===pins.pair&&envelope.manifest===row.seal&&envelope.sourceVersion===subject.sourceVersion,'legacy envelope different pair, build or source');
      need(r.connector?.pin===pins.envelope&&same(r.connector.pins,envelope.pins)&&r.pairPin===pins.pair&&r.manifestPin===row.seal,'legacy report not bound to original envelope');
      for(const [key,digest] of Object.entries(envelope.pins))artifact(digest,'original envelope '+key);
      const priorRecord=parse(artifact(envelope.pins.prior,'original predecessor pair'),'original predecessor pair');
      need(same(priorRecord.scope,worldScope)&&priorRecord.placement===priorPlacement&&priorRecord.paving===priorPaving,'legacy predecessor pair differs');
      need(r.connector.reference===villagePlacementReceiptReference(worldScope,pins.extension,'extension',extension.extension),'legacy report names a different extension');
    }else if(envelope.schema==='mythwrought.prestige-occupied-connector.v1'){
      const listed={...envelope,...envelope.pins};
      need(['pair','prior','terrain','rooms','result','request','native','intrinsic'].every(key=>Object.hasOwn(listed,key)),'unsupported occupied envelope layout');
      need([listed.pair,listed.pair?.sha256].includes(pins.pair),'occupied envelope names a different pair');
    }else need(false,'unsupported original envelope schema');
    if(mounted){
      const {resolvePack2BuilderAsset}=await import('../../src/builder-assets/pack2.mjs');
      inspectMounted(mounted,extension,plan.pose.origin,resolvePack2BuilderAsset);
    }
    const planSha256=sha(pair.planBytes),pairDigests=[sha(pair.placement),sha(pair.paving)];
    const facts={plan,planSha256,extension,earlier,road,added,priorRoadRows:prior.road,addedRoadRows:paved.road,pairDigests,priorDigests:[pins.priorPlacement,pins.priorPaving]};
    const {value:installed,closure}=await authenticateRunner({root,row,artifact,inspect:({release,checkColdCustody})=>
      inspectReport({r,audit,launch,artifact,runner:pins.runner,fields:row.fields,facts,seal:row.seal,release,checkColdCustody})});
    const head=readerCommit??execFileSync('git',['rev-parse','HEAD'],{cwd:root}).toString().trim(),now=openBuild(root,head),then=openBuild(root,row.commit);
    const changed=paths=>paths.filter(p=>!then.objectId(p)||then.objectId(p)!==now.objectId(p));
    then.prime(closure.map(([p])=>p));
    const codec=changed((await closureOf(root,codecPath,then)).map(([p])=>p));
    if(codec.length)throw new Finding('hold','stage codec changed since the capture: '+codec.join(', '));
    const compatibility={captured:{commit:row.commit,seal:row.seal},reader:{commit:head,seal:sha(now(sealPath))},codecUnchanged:true,
      runnerFilesChangedSince:changed(closure.map(([p])=>p).filter(p=>p!==launcherPath)),
      stockLauncherUnchangedSince:sha(now(launcherPath)??'')===row.stockRunner};
    const supplement={schema:occupiedSupplementSchema,capture:false,from:Object.fromEntries(['runner',...pinNames].map(k=>[k,pins[k]])),
      baselineSha256:baseline,planSha256,placementSha256:pairDigests[0],pavingSha256:pairDigests[1],revisions:[1,2,3],earlierBuildings:earlier,
      earlierPavers:{count:road.length,sha256:hash(prior.road)},connectorPavers:{count:added.length,sha256:hash(paved.road)},
      ownerRows:owners.rows,earlierOwnerColumns:owners.held.size,newColumns:owners.touched.size,stopsEachWay:installed.stops,
      banksBefore:banks(extension.before),banksAfter:banks(extension.staged)};
    const supplementSha256=hash(supplement);
    progress={...progress,compatibility,supplement,supplementSha256};
    const named2=['extension','priorPlacement','priorPaving'].filter(k=>!inEnvelope(pins[k]));
    const remaining=[...(mounted?[]:['candidate doors and fixtures: pass the stock reviewed overlay as mounted']),
      'setback-only reserved columns stay with the owner\'s native review','per-site handback from the captured build to the target build',
      'prefab receipt on current dependencies','second distinct site'];
    if(!Object.hasOwn(pins,'supplement'))throw new Finding('hold','derived supplement is not pinned yet: '+supplementSha256);
    need(pins.supplement===supplementSha256&&sha(artifact(pins.supplement,'supplement'))===supplementSha256,'supplement differs from the original bytes');
    return {state:'consistent-for-owner-review',...grants,...progress,sessions:installed.sessions,notNamedByOldEnvelope:named2,remaining};
  }catch(e){
    if(e instanceof Finding)return {state:e.state,reason:e.message,...grants,...progress};
    return {state:'refused',reason:'unreadable original evidence: '+String(e.message).split('\n')[0],...grants,...progress};
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [auditFile,auditPin,allowlistFile,allowlistPin,artifacts,...extra]=process.argv.slice(2);
  if(!artifacts||extra.length){console.error('RECORD.json RECORD_SHA256 RUNNERS.json RUNNERS_SHA256 ARTIFACT_DIR (files named by SHA-256)');process.exit(1);}
  const result=await inspectOccupiedConnector({auditBytes:readFileSync(auditFile),expectedAuditSha256:auditPin,allowlistBytes:readFileSync(allowlistFile),
    expectedAllowlistSha256:allowlistPin,readArtifact:h=>existsSync(join(artifacts,h))?readFileSync(join(artifacts,h)):null});
  console.log(JSON.stringify(result,null,2));
  process.exitCode={'consistent-for-owner-review':0,hold:2}[result.state]??3;
}
