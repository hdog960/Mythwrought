// One fresh visual visit only. The stock recorder names its first launch
// "warm". Never append a cold launch or attribute this profile to job A.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {lstat,readFile,readdir,realpath} from 'node:fs/promises';
import {basename,dirname,join,resolve} from 'node:path';
import {readSessions} from '../../tests/helpers/civ-prestige-cold-custody-observed.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const stock=name=>sha(readFileSync(new URL('../../tests/'+name,import.meta.url)));
const helper=stock('helpers/civ-prestige-cold-custody-observed.mjs');
const launcher=stock('civ-prestige-initial-road-browser.mjs');
const schema='mythwrought.forest-a-visual-visit.v1';
const same=assert.deepStrictEqual;
// Closed History and both Session pins in the two original A audits.
const originals=new Set([
  'a1f9b5665a7da424da31581b710ee5d51d92edcd7b6018b91c63f40c5ff2ed5c',
  'b26068d6466a3e3afdae6a2690b94fc8f71fbbd217c28badb8350147785e868e',
  '1da54bc66a047005c196106090670811b469b31a9bfe8a93506161afe3104922',
  'e7f5ecae127f32ce91f0e9789dba7131d51c93940283f7a653302b99a28f6baf',
  '6255b4f0fa0fe3f438d74c594b0179aa82f424379c90e2991acda7a412e3749b',
  '8244585ce0ea023822eeea130d98de77c0553b4e6cfa923146e59aa9eafc2564',
]);
function keys(o,names) {
  same(Object.keys(o).sort(),names.split(' ').sort(),'Unexpected visit fields');
}
function pin(s){
  assert.match(s,/^[0-9a-f]{64}$/);
  assert(!originals.has(s),'Original job custody cannot prove a fresh visit');
}
function launch(c,origin){
  keys(c,'schema origin profileAbsentMs launcherSha256 helperSha256 launches');
  assert.match(origin,/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/);
  assert.equal(new URL(origin).origin,origin);
  assert(Array.isArray(c.launches)&&c.launches.length===1,'Expected a single visual launch');
  same([c.schema,c.origin,c.helperSha256,c.launcherSha256],
    ['mythwrought.prestige-cold-custody.v1',origin,helper,launcher],'Different origin or recorder');
  const [row]=c.launches, urls=[origin+'/preboot',origin+'/?alpha-preview'];
  keys(row,'label startedMs closedMs requests responses visits navigationStarts sessions');
  assert.equal(row.label,'warm');
  for(const list of [row.navigationStarts,row.requests,row.responses,row.visits]){
    assert(Array.isArray(list));
    same(list.map(r=>r.url),urls,'Incidental or repeated navigation');
  }
  let prior=0;
  function advance(ms){
    assert(Number.isSafeInteger(ms)&&ms>0&&ms>=prior,'Invalid visual visit chronology');
    prior=ms;
  }
  advance(c.profileAbsentMs);
  advance(row.startedMs);
  const ids=new Set();
  for(const [i,url] of urls.entries()){
    const {requestId,ms}=row.requests[i],res=row.responses[i];
    assert(typeof requestId==='string'&&requestId.trim().length&&!ids.has(requestId),'Missing or repeated document ID');
    ids.add(requestId);
    same(row.requests[i],{requestId,method:'GET',url,ms});
    same(res,{requestId,url,status:200,serviceWorker:i===1,ms:res.ms},'Wrong response or service worker');
    for(const step of [row.navigationStarts[i],row.visits[i]])keys(step,'url ms');
    advance(row.navigationStarts[i].ms);advance(ms);advance(res.ms);advance(row.visits[i].ms);
  }
  advance(row.closedMs);
  assert(Array.isArray(row.sessions)&&row.sessions.length===1,'Expected one visual Session');
  const [session]=row.sessions;
  keys(session,'name bytes sha256 createdMs modifiedMs visits');
  assert.match(session.name,/^Session_\d+$/);
  pin(session.sha256);
  assert(Number.isSafeInteger(session.bytes)&&session.bytes>0);
  same(session.visits,urls,'Unexpected Session documents');
  const sessionUs=Number(BigInt(session.name.slice(8))-11644473600000000n);
  assert(Number.isSafeInteger(sessionUs)&&sessionUs>=c.profileAbsentMs*1000&&sessionUs<(row.closedMs+1)*1000,
    'Session outside new profile lifetime');
  for(const time of [session.createdMs,session.modifiedMs])
    assert(Number.isFinite(time)&&time>=c.profileAbsentMs&&time<row.closedMs+1,'Session outside new profile lifetime');
  return row;
}

export function verifyForestVisit(visit,origin){
  keys(visit,'schema visualOnly cold originalProfile origin profileId custody sessions documentHistory');
  same([visit.schema,visit.visualOnly,visit.cold,visit.originalProfile,visit.origin],
    [schema,true,false,false,origin],'Expected visual-only custody');
  assert.match(visit.profileId,/^mw-[a-zA-Z0-9]{6}$/);
  const row=launch(visit.custody,origin),history=visit.documentHistory;
  same(row.sessions,visit.sessions,'Changed closed Session');
  keys(history,'sha256 rows');
  pin(history.sha256);
  assert.notEqual(history.sha256,visit.sessions[0].sha256,'History and Session alias');
  assert(Array.isArray(history.rows)&&history.rows.length===2,'Expected exactly two History rows');
  let previous=0;
  for(const [i,{visitUs}] of history.rows.entries()){
    const {url,ms}=row.navigationStarts[i];
    same(history.rows[i],{id:i+1,url,visitUs,core:1},'Unexpected History navigation');
    // Chromium may persist a visit before the Node CDP callback arrives.
    const limit=row.navigationStarts[i+1]?.ms??row.closedMs;
    assert(Number.isSafeInteger(visitUs)&&visitUs>previous&&visitUs>=ms*1000&&visitUs<(limit+1)*1000,
      'Unobserved History visit');
    previous=visitUs;
  }
  return true;
}

async function closedFiles(root) {
  const folder=join(root,'Default'), sessions=join(folder,'Sessions'), file=join(folder,'History');
  for(const dir of [root,folder,sessions])assert((await lstat(dir)).isDirectory(),'Unexpected profile link');
  assert(!(await readdir(root)).some(n=>/^(Singleton.*|lockfile|DevToolsActivePort|Profile \d+)$/i.test(n)),
    'Chromium profile is active or shared');
  const names=(await readdir(sessions)).filter(n=>n.startsWith('Session_'));
  assert.equal(names.length,1,'Extra or absent Session');
  for(const p of [file,join(sessions,names[0])]){
    const st=await lstat(p);
    assert(st.isFile()&&st.nlink===1&&st.size>0,'Linked or missing closed file');
  }
  for(const suffix of ['-wal','-journal','-shm']){
    const st=await lstat(file+suffix).catch(e=>{if(e.code!=='ENOENT')throw e;});
    assert(!st||(st.isFile()&&st.nlink===1&&st.size===0),'Unsettled History');
  }
  return {sha256:sha(await readFile(file)),sessions:await readSessions(root)};
}

export async function forestVisit(profile,data){
  const custody=structuredClone(data),{origin}=custody;
  const row=launch(custody,origin);
  const root=resolve(profile),profileId=basename(dirname(root));
  assert.match(profileId,/^mw-[a-zA-Z0-9]{6}$/);
  assert.equal(basename(root),'p');
  assert.equal(await realpath(root),root,'Unexpected profile link');
  const before=await closedFiles(root);
  same(row.sessions,before.sessions,'Changed closed Session');
  const {DatabaseSync}=await import('node:sqlite');
  const db=new DatabaseSync(join(root,'Default','History'),{readOnly:true});
  let rows;
  try{
    // Same native History query as stock, with a third row sufficient to fail.
    rows=db.prepare(`SELECT v.id, u.url, v.visit_time-11644473600000000 AS visitUs,
      (v.transition & 255) AS core FROM visits v LEFT JOIN urls u ON u.id=v.url
      ORDER BY v.id LIMIT 3`).all().map(r=>({...r}));
  }finally{db.close();}
  same(await closedFiles(root),before,'Changed closed profile');
  same(data,custody,'Recorder changed during audit');
  const visit={schema,visualOnly:true,cold:false,originalProfile:false,origin,profileId,custody,
    sessions:before.sessions,documentHistory:{sha256:before.sha256,rows}};
  verifyForestVisit(visit,origin);
  return visit;
}
