// Isolated real IndexedDB adapter. Never open a production database or save key.
import {CANDIDATE_CURVE} from './experience.mjs';
import {SKILLS} from './registry.mjs';
import {validAllocationSnapshot} from './all-tree-respec.mjs';
import {boundedBackupRecords,FIXTURE_ARCHIVE_MARKER,FIXTURE_ARCHIVE_LIMITS} from './receipt-backup.mjs';
import {FEEDBACK_KEY,decodeFeedbackPreferences} from './feedback-preferences.mjs';
const allocationIds=SKILLS.map(s=>s.id);
const AWARD_CAP=CANDIDATE_CURVE.at(-1);
const awardAmount=x=>Number.isSafeInteger(x)&&x>=1&&x<=AWARD_CAP;
function verifiedAward(value,variable){
 if(!variable)return id(value)?{semantic:value}:null;
 if(!value||typeof value!=='object'||Object.keys(value).length!==2||!Object.hasOwn(value,'semantic')||!Object.hasOwn(value,'amount')||!id(value.semantic)||!awardAmount(value.amount))return null;
 return {semantic:value.semantic,amount:value.amount};
}
const id = x => typeof x === 'string' && /^[a-zA-Z0-9:_./-]{1,96}$/.test(x);
const sequence = x => Number.isSafeInteger(x) && x > 0;
const MAX_BYTES = 65536, MAX_EVENTS = 1000000;
const validBytes = x => typeof x === 'string' && x.length <= MAX_BYTES;
export function classifyFixtureClaim(existing,producer){
  if(existing===undefined)return null;
  if(!existing||!id(existing.producer)||!sequence(existing.sequence)||existing.sequence>MAX_EVENTS)throw Error('Corrupt shared claim');
  return existing.producer===producer?{ok:false,reason:'duplicate',sequence:existing.sequence}:{ok:false,reason:'claimed-by-other-source'};
}
export async function openFixtureStorage({indexedDB, scope, producer, verify, readContext, sharedClaims=false, variableAwards=false}={}) {
  if (typeof sharedClaims!=='boolean' || typeof variableAwards!=='boolean' || variableAwards&&!sharedClaims || !indexedDB || !id(scope) || !/^fixture:.+$/.test(scope) || !id(producer) ||
      typeof verify !== 'function' || typeof readContext !== 'function') throw Error('Invalid fixture host');
  const db = await new Promise((resolve,reject)=>{
    const req=indexedDB.open((sharedClaims?'mythwrought-pm4-shared-fixture:':'mythwrought-pm4-fixture:')+scope,1); let blocked=false;
    req.onupgradeneeded=()=>req.result.createObjectStore('records');
    req.onerror=()=>reject(req.error);req.onblocked=()=>{blocked=true;reject(Error('Blocked database'));};
    req.onsuccess=()=>{if(blocked)req.result.close();else resolve(req.result);};
  });
  db.onversionchange=()=>db.close();
  const context=()=>{const c=readContext();return c?.scope===scope&&c.mode==='survival'&&c.writable===true;};
  function transact(mode,work,archiveImport=false){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('records',mode), store=tx.objectStore('records');let value, failure;
      tx.oncomplete=()=>resolve(value);tx.onabort=()=>reject(failure??tx.error??Error('Aborted'));
      const abort=e=>{failure=e;try{tx.abort();}catch{reject(e);}};
      const get=(key,next)=>{const req=store.get(key);req.onsuccess=()=>{try{next(req.result);}catch(e){abort(e);}};};
      const put=(key,v)=>store.put(v,key);
      const done=v=>{value=v;};
      const scan=(limit,onRow,finish)=>{let count=0;const req=store.openCursor();req.onsuccess=()=>{try{const cursor=req.result;if(!cursor){finish();return;}if(++count>limit)throw Error('Archive capacity');onRow(cursor.key,cursor.value);cursor.continue();}catch(e){abort(e);}};};
      const count=next=>{const req=store.count();req.onsuccess=()=>{try{next(req.result);}catch(e){abort(e);}};};
      const execute=()=>work({get,put,done,scan,count});
      try{if(mode==='readwrite'&&!archiveImport)get(FIXTURE_ARCHIVE_MARKER,marker=>{if(marker!==undefined)throw Error('Read-only recovery archive');execute();});else execute();}catch(e){abort(e);}
    });
  }
  const prefix='producer|'+producer+'|';
  // Variable event format is permanently bound to a fresh producer ID, not a new database.
  const checkFormat=(get,next)=>get(prefix+'format',format=>{
    if(format!==undefined&&format!=='variable-v1')throw Error('Unknown producer format');
    if(!variableAwards&&format!==undefined)throw Error('Variable producer requires its policy');
    next(format);
  });
  return Object.freeze({
    close:()=>db.close(),
    read:()=>transact('readonly',({get,done})=>get('ledger',v=>{if(v!==undefined&&!validBytes(v))throw Error('Corrupt ledger');done(v??null);})),
    compareExchange(expected,next){
      if(!(expected===null||validBytes(expected))||!validBytes(next))return Promise.reject(Error('Invalid CAS bytes'));
      return transact('readwrite',({get,put,done})=>get('ledger',v=>{
        if(v!==undefined&&!validBytes(v))throw Error('Corrupt ledger');
        if((v??null)!==expected||!context()){done(false);return;}
        put('ledger',next);done(true);
      }));
    },
    feedbackPort(){return Object.freeze({
      read:()=>transact('readonly',({get,done})=>get(FEEDBACK_KEY,v=>{if(v!==undefined&&(typeof v!=='string'||!decodeFeedbackPreferences(scope,v)))throw Error('Invalid feedback preferences');done(v??null);})),
      compareExchange(expected,next){
        const old=decodeFeedbackPreferences(scope,expected),value=decodeFeedbackPreferences(scope,next);
        if(!old||!value||next===null||value.revision!==old.revision+1)return Promise.reject(Error('Invalid preference CAS'));
        return transact('readwrite',({get,put,done})=>get(FEEDBACK_KEY,v=>{if((v??null)!==expected||!context()){done(false);return;}put(FEEDBACK_KEY,next);done(true);}));
      }
    });},
    readHistoryRecords(){if(!sharedClaims)return Promise.reject(Error('Shared claims required'));
      return transact('readonly',({scan,done})=>{const records=[];let chars=2;
        scan(FIXTURE_ARCHIVE_LIMITS.records+1,(key,value)=>{if(key===FIXTURE_ARCHIVE_MARKER){if(value!==true)throw Error('Invalid archive marker');return;}if(typeof key!=='string')throw Error('Invalid record');const row=[key,value];chars+=JSON.stringify(row).length+1;if(chars>FIXTURE_ARCHIVE_LIMITS.chars||records.length>=FIXTURE_ARCHIVE_LIMITS.records)throw Error('History capacity');records.push(row);},()=>done(records));
      });
    },
    // Export the whole shared fixture store, never truncate a receipt history.
    readBackupRecords(){if(!sharedClaims)return Promise.reject(Error('Shared claims required'));
      return transact('readonly',({scan,done})=>{const records=[];let chars=2;
        scan(FIXTURE_ARCHIVE_LIMITS.records,(key,value)=>{if(typeof key!=='string'||key===FIXTURE_ARCHIVE_MARKER)throw Error('Archive or invalid record');const row=[key,value];chars+=JSON.stringify(row).length+1;if(chars>FIXTURE_ARCHIVE_LIMITS.chars)throw Error('Archive capacity');records.push(row);},()=>done(records));
      });
    },
    restoreReadOnlyArchive(records){if(!sharedClaims||!boundedBackupRecords(records))return Promise.reject(Error('Invalid archive'));
      // Snapshot trusted controller inputs before the transaction; guard persists across reopen.
      const rows=JSON.parse(JSON.stringify(records));
      return transact('readwrite',({count,put,done})=>count(n=>{
        const c=readContext();if(n!==0||c?.scope!==scope||c.mode!=='survival'||c.writable!==true||c.inCombat!==false||c.hostileEngagement!==false){done(false);return;}
        for(const [key,value] of rows)put(key,value);put(FIXTURE_ARCHIVE_MARKER,true);done(true);
      }),true);
    },
    archiveStatus(){return transact('readonly',({get,done})=>get(FIXTURE_ARCHIVE_MARKER,v=>done(v!==undefined?'read-only':'normal')));},
    // One object-store transaction captures or compares every allocation plus ledger.
    readAllocationSet(){return transact('readonly',({get,done})=>get('ledger',ledger=>{
      if(ledger!==undefined&&!validBytes(ledger))throw Error('Corrupt ledger');
      const allocations={};function read(i){if(i===allocationIds.length){done(Object.freeze({ledger:ledger??null,allocations:Object.freeze(allocations)}));return;}
        const id=allocationIds[i];get('specialization|'+id,v=>{if(v!==undefined&&!validBytes(v))throw Error('Corrupt specialization');allocations[id]=v??null;read(i+1);});}read(0);
    }));},
    compareExchangeAllocationSet(expected,next){
      if(!validAllocationSnapshot(expected)||!validAllocationSnapshot(next)||expected.ledger!==next.ledger||allocationIds.some(id=>next.allocations[id]===null&&expected.allocations[id]!==null))return Promise.reject(Error('Invalid batch CAS'));
      // Copy trusted inputs synchronously; caller cannot alter them during async reads.
      const old={...expected.allocations},replacement={...next.allocations},ledgerBytes=expected.ledger;
      return transact('readwrite',({get,put,done})=>get('ledger',ledger=>{
        if(ledger!==undefined&&!validBytes(ledger))throw Error('Corrupt ledger');
        if((ledger??null)!==ledgerBytes){done(false);return;}
        function check(i){if(i===allocationIds.length){
          const c=readContext();if(c?.scope!==scope||c.mode!=='survival'||c.writable!==true||c.inCombat!==false||c.hostileEngagement!==false){done(false);return;}
          for(const id of allocationIds)if(replacement[id]!==old[id])put('specialization|'+id,replacement[id]);done(true);return;
        }
        const id=allocationIds[i];get('specialization|'+id,v=>{if(v!==undefined&&!validBytes(v))throw Error('Corrupt specialization');if((v??null)!==old[id]){done(false);return;}check(i+1);});}
        check(0);
      }));
    },
    specializationPort(skill){
      if(typeof skill!=='string'||!/^pm:[a-z-]{1,64}$/.test(skill))throw Error('Invalid skill');
      const key='specialization|'+skill;
      return Object.freeze({read:()=>transact('readonly',({get,done})=>get(key,v=>{if(v!==undefined&&!validBytes(v))throw Error('Corrupt specialization');done(v??null);})),
        compareExchangeWithLedger(expected,next,expectedLedger){
          if(!(expected===null||validBytes(expected))||!validBytes(next)||!(expectedLedger===null||validBytes(expectedLedger)))return Promise.reject(Error('Invalid guarded CAS bytes'));
          return transact('readwrite',({get,put,done})=>get('ledger',ledger=>{
            if(ledger!==undefined&&!validBytes(ledger))throw Error('Corrupt ledger');
            if((ledger??null)!==expectedLedger){done(false);return;}
            get(key,v=>{if(v!==undefined&&!validBytes(v))throw Error('Corrupt specialization');
              const c=readContext();if((v??null)!==expected||c?.scope!==scope||c.mode!=='survival'||c.writable!==true||c.inCombat!==false||c.hostileEngagement!==false){done(false);return;}
              put(key,next);done(true);
            });
          }));
        },
        compareExchange(expected,next){
          if(!(expected===null||validBytes(expected))||!validBytes(next))return Promise.reject(Error('Invalid CAS bytes'));
          return transact('readwrite',({get,put,done})=>get(key,v=>{
            if(v!==undefined&&!validBytes(v))throw Error('Corrupt specialization');
            if((v??null)!==expected||!context()||readContext()?.inCombat!==false){done(false);return;}
            put(key,next);done(true);
          }));
        }});
    },
    // Owner verifier must return canonical semantic identity for a committed action.
    // Sequence allocation and semantic uniqueness are committed in ONE transaction.
    record(evidence){return transact('readwrite',({get,put,done})=>{
      if(!context()){done({ok:false,reason:'context'});return;}
      const award=verifiedAward(verify(evidence),variableAwards);if(!award){done({ok:false,reason:'unverified'});return;}
      const {semantic}=award;
      const admit=format=>get(prefix+'semantic|'+semantic,existing=>{
        if(existing!==undefined){if(!sequence(existing))throw Error('Corrupt semantic index');done({ok:false,reason:'duplicate',sequence:existing});return;}
        get(prefix+'cursor',cursor=>{
          const last=cursor??0;if(!Number.isSafeInteger(last)||last<0||last>MAX_EVENTS)throw Error('Corrupt producer cursor');
          if(last===MAX_EVENTS||!context()){done({ok:false,reason:'capacity-or-context'});return;}
          if(variableAwards&&format===undefined&&last!==0)throw Error('Existing fixed producer cannot change format');
          const seq=last+1;if(variableAwards&&format===undefined)put(prefix+'format','variable-v1');
          put(prefix+'cursor',seq);put(prefix+'semantic|'+semantic,seq);put(prefix+'event|'+seq,variableAwards?award:semantic);
          if(sharedClaims)put('claim|'+semantic,{producer,sequence:seq});
          done({ok:true,sequence:seq});
        });
      });
      checkFormat(get,format=>{if(sharedClaims)get('claim|'+semantic,existing=>{const result=classifyFixtureClaim(existing,producer);if(result)done(result);else admit(format);});else admit(format);});
    });},
    // Retained outbox; recovery can replay against ledger's durable cursor.
    event(seq){if(!sequence(seq)||seq>MAX_EVENTS)return Promise.reject(Error('Invalid sequence'));
      return transact('readonly',({get,done})=>checkFormat(get,format=>get(prefix+'event|'+seq,record=>{
        if(record===undefined){get(prefix+'cursor',cursor=>{if(cursor!==undefined&&(!Number.isSafeInteger(cursor)||cursor<0||cursor>MAX_EVENTS||seq<=cursor||variableAwards&&format===undefined&&cursor>0))throw Error('Missing committed event');done(null);});return;}
        if(variableAwards&&format!=='variable-v1')throw Error('Missing variable producer format');
        const award=verifiedAward(record,variableAwards);if(!award)throw Error('Corrupt event');
        const {semantic}=award;
        get(prefix+'semantic|'+semantic,reverse=>{if(reverse!==seq)throw Error('Corrupt reverse index');
          get(prefix+'cursor',cursor=>{if(!Number.isSafeInteger(cursor)||cursor<seq||cursor>MAX_EVENTS)throw Error('Corrupt producer cursor');const finish=()=>done(Object.freeze({producer,sequence:seq,...award}));if(sharedClaims)get('claim|'+semantic,claim=>{if(claim?.producer!==producer||claim.sequence!==seq)throw Error('Corrupt shared claim');finish();});else finish();});});
      })));},
  });
}
